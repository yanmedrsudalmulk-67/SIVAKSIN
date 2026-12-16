import { randomBytes, timingSafeEqual } from 'node:crypto';
const sessions = new Map();
const publicUser = ({ password, ...user }) => user;
import { getDb, saveDb, saveUploadedFile } from './dbHandler.js';
import { getTunnelStatus, startTunnel, stopTunnel } from './tunnelManager.js';
import { syncFromApiik, getSyncStatus, startAutoSync, pushDailyReportToApiik, pushDailyReportsBatchToApiik, mapVaccineToApiik, extractOnlineId, normalizeReportNumbers } from './apiikService.js';
import { syncBookingToSimrs, deleteBookingFromSimrs, testSimrsConnection, updateSimrsDoctor, DEFAULT_SIMRS_CONFIG } from './simrsService.js';
import { extractIdentityDocument } from './identityOcrService.js';

let backgroundStarted = false;
/** Mulai layanan sinkronisasi latar belakang APIIK hanya saat server HTTP berjalan. */
export function initBackgroundServices() {
  if (backgroundStarted) return;
  backgroundStarted = true;
  startAutoSync(10);
}

export async function handleLocalApi(req, res, next) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // Hanya proses jika path diawali dengan /api
  if (!pathname.startsWith('/api')) {
    return next();
  }

  const sessionToken = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('sivaksin_session='))?.slice(17);
  const session = sessions.get(sessionToken);
  const actor = session && session.expires > Date.now() ? getDb().users.find(u => u.id === session.id) : null;
  const isAdmin = actor?.role === 'admin';
  // Response helper
  const sendJson = (statusCode, data) => {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.end(JSON.stringify(data));
  };

  if (req.method === 'OPTIONS') {
    return sendJson(200, { ok: true });
  }

  // Body parser helper
  const readBody = (callback) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 15 * 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        const json = body ? JSON.parse(body) : {};
        callback(null, json);
      } catch (err) {
        callback(err, null);
      }
    });
  };

  if (pathname === '/api/users/logout' && req.method === 'POST') {
    sessions.delete(sessionToken);
    res.setHeader('Set-Cookie', 'sivaksin_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    return sendJson(200, { success: true });
  }
  if (pathname === '/api/admin/verify-pin' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body || typeof body.password !== 'string') {
        return sendJson(400, { ok: false, error: 'Masukkan password admin.' });
      }
      const expected = String(process.env.ADMIN_ACCESS_PIN || '100505').trim();
      const provided = body.password.trim();
      const a = Buffer.from(provided, 'utf8');
      const b = Buffer.from(expected, 'utf8');
      const matched = a.length === b.length && timingSafeEqual(a, b);
      if (!matched) {
        return sendJson(401, { ok: false, error: 'Password admin salah. Silakan coba lagi.' });
      }
      return sendJson(200, { ok: true });
    });
    return;
  }
  if (pathname === '/api/admin/users' && req.method === 'GET') {
    if (!isAdmin) return sendJson(403, { error: 'Silakan masuk dengan akun admin.' });
    return sendJson(200, getDb().users.map(publicUser));
  }
  const certificateMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/certificate$/);
  if (certificateMatch && req.method === 'POST') {
    if (!isAdmin) return sendJson(403, { error: 'Hanya admin yang dapat mengunggah sertifikat.' });
    readBody((err, body) => {
      if (err || !/^data:application\/pdf;base64,/.test(body.fileData || '')) return sendJson(400, { error: 'Pilih file PDF sertifikat.' });
      const bytes = Buffer.from(body.fileData.split(',')[1], 'base64');
      if (bytes.length > 10 * 1024 * 1024 || bytes.subarray(0, 5).toString() !== '%PDF-') return sendJson(400, { error: 'PDF tidak valid atau melebihi 10 MB.' });
      const db = getDb();
      const booking = db.bookings.find(b => b.id === decodeURIComponent(certificateMatch[1]));
      if (!booking) return sendJson(404, { error: 'Pendaftaran tidak ditemukan.' });
      const upload = saveUploadedFile(body.fileData, 'certificate.pdf', 'eicv');
      if (!upload.success) return sendJson(500, { error: upload.error || 'Gagal menyimpan PDF.' });
      booking.patient = { ...booking.patient, e_icv_url: upload.url, e_icv_file_name: body.fileName || 'Sertifikat E-ICV.pdf', e_icv_status: 'diterbitkan', e_icv_issued_at: new Date().toISOString(), e_icv_uploaded_by: actor.id };
      booking.status = 'selesai';
      db.notifications ||= [];
      db.notifications.unshift({ id: 'cert_' + Date.now(), userId: booking.user_id || booking.patient.nik || booking.patient.email, bookingId: booking.id, type: 'general', title: 'Sertifikat E-ICV tersedia', message: 'Admin telah mengunggah sertifikat Anda. Silakan buka menu E-ICV.', actionUrl: '/certificate', createdAt: new Date().toISOString(), read: false });
      if (!saveDb(db)) return sendJson(500, { error: 'Gagal menyimpan sertifikat ke database.' });
      return sendJson(200, { success: true, booking });
    });
    return;
  }
  // 1. Health check & Status
  if (pathname === '/api/status' || pathname === '/api/health') {
    const activePort = Number(process.env.PORT) || 4001;
    const hasGeminiKey = Boolean((process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim());
    return sendJson(200, {
      status: 'online',
      storage: 'local_computer',
      port: activePort,
      ocrConfigured: hasGeminiKey,
      app: 'SIVAKSIN - RSUD AL-MULK',
      timestamp: new Date().toISOString()
    });
  }

  // 1.1 Cloudflare Tunnel Status & Control
  if (pathname === '/api/tunnel' && req.method === 'GET') {
    return sendJson(200, getTunnelStatus());
  }

  if (pathname === '/api/tunnel/start' && req.method === 'POST') {
    const activePort = Number(process.env.PORT) || 4001;
    startTunnel(activePort).then((result) => {
      return sendJson(result.success ? 200 : 500, result);
    });
    return;
  }

  if (pathname === '/api/tunnel/stop' && req.method === 'POST') {
    const result = stopTunnel();
    return sendJson(200, result);
  }

  // 1.2 APIIK BKK Bandung Live Sync
  if (pathname === '/api/apiik/status' && req.method === 'GET') {
    return sendJson(200, getSyncStatus());
  }

  if (pathname === '/api/apiik/sync' && req.method === 'POST') {
    readBody(async (err, body) => {
      const fullSync = Boolean(body && body.fullSync);
      const result = await syncFromApiik(fullSync);
      return sendJson(result.ok ? 200 : 500, result);
    });
    return;
  }

  // 1.3 OCR Identitas Pasien (KTP & Paspor) berbasis Gemini multimodal server-side
  if (pathname === '/api/ocr/identity' && req.method === 'POST') {
    readBody(async (err, body) => {
      if (err || !body || typeof body !== 'object') {
        return sendJson(400, { ok: false, error: 'Payload permintaan OCR tidak valid.' });
      }
      const result = await extractIdentityDocument({
        docType: body.docType,
        fileData: body.fileData,
      });
      return sendJson(result.status || (result.ok ? 200 : 500), result);
    });
    return;
  }

  // 2. Full Database Sync
  if (pathname === '/api/db' && req.method === 'GET') {
    if (!isAdmin) return sendJson(403, { error: 'Akses admin diperlukan.' });
    const db = getDb();
    return sendJson(200, { ...db, users: db.users.map(publicUser) });
  }

  if (pathname === '/api/db' && req.method === 'POST') return sendJson(403, { error: 'Gunakan endpoint khusus untuk mengubah data.' });

  // 3. Vaccines
  if (pathname === '/api/vaccines' && req.method === 'GET') {
    const db = getDb();
    return sendJson(200, db.vaccines || []);
  }

  if (pathname === '/api/vaccines' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body.name) return sendJson(400, { error: 'Nama vaksin harus diisi' });
      const db = getDb();
      const newVaccine = {
        id: body.id || `v_${Date.now()}`,
        name: body.name,
        price: Number(body.price) || 0,
        stock: Number(body.stock) || 0,
        description: body.description || '',
        benefits: Array.isArray(body.benefits) ? body.benefits : ['Sertifikat Internasional (ICV)'],
        category: body.category || 'Wajib',
        protectionDuration: body.protectionDuration || '2 Tahun'
      };
      db.vaccines = db.vaccines.filter(v => v.id !== newVaccine.id);
      db.vaccines.push(newVaccine);
      saveDb(db);
      return sendJson(201, { success: true, vaccine: newVaccine });
    });
    return;
  }

  const vaccineMatch = pathname.match(/^\/api\/vaccines\/([^/]+)$/);
  if (vaccineMatch && (req.method === 'PUT' || req.method === 'PATCH')) {
    const id = vaccineMatch[1];
    readBody((err, body) => {
      if (err) return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      const idx = db.vaccines.findIndex(v => v.id === id);
      if (idx === -1) return sendJson(404, { error: 'Vaksin tidak ditemukan' });
      db.vaccines[idx] = { ...db.vaccines[idx], ...body };
      saveDb(db);
      return sendJson(200, { success: true, vaccine: db.vaccines[idx] });
    });
    return;
  }

  if (vaccineMatch && req.method === 'DELETE') {
    const id = vaccineMatch[1];
    const db = getDb();
    db.vaccines = db.vaccines.filter(v => v.id !== id);
    saveDb(db);
    return sendJson(200, { success: true });
  }

  // 4. Bookings
  if (pathname === '/api/bookings' && req.method === 'GET') {
    const db = getDb();
    // Return all bookings for register table, or filter by specific user if requested
    const all = url.searchParams.get('all') === 'true' || url.searchParams.get('all') === '1' || isAdmin || !actor;
    if (all) {
      return sendJson(200, db.bookings || []);
    }
    return sendJson(200, (db.bookings || []).filter(b => b.user_id === actor.id || (!b.user_id && ((actor.nik && b.patient?.nik === actor.nik) || (actor.email && b.patient?.email?.toLowerCase() === actor.email.toLowerCase())))));
  }

  if (pathname === '/api/bookings' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body.patient) return sendJson(400, { error: 'Data booking tidak valid' });
      for (const key of Object.keys(body.patient)) if (key.startsWith('e_icv_')) delete body.patient[key];
      const db = getDb();
      if (body.id && db.bookings.some(b => b.id === body.id)) return sendJson(409, { error: 'Nomor pendaftaran sudah digunakan.' });

      // Validasi ketersediaan stok E-ICV dan vaksin secara realtime
      const eicvStock = Number(db.app_settings?.eicv_stock ?? 0);
      if (eicvStock <= 0) {
        return sendJson(409, {
          error: 'Stok sedang kosong: Stok Buku E-ICV habis. Pendaftaran sementara tidak dapat dilakukan.'
        });
      }

      const requestedVaccineIds = Array.isArray(body.vaccineIds) && body.vaccineIds.length > 0
        ? body.vaccineIds
        : [body.vaccineId || 'v1'];

      const emptyVaccines = [];
      for (const vId of requestedVaccineIds) {
        const vac = (db.vaccines || []).find(v => v.id === vId);
        if (vac && (Number(vac.stock) || 0) <= 0) {
          emptyVaccines.push(vac.name);
        }
      }
      if (emptyVaccines.length > 0) {
        return sendJson(409, {
          error: `Stok sedang kosong: ${emptyVaccines.join(', ')} habis. Pendaftaran sementara tidak dapat dilakukan.`
        });
      }
      
      const newBooking = {
        id: body.id || `BK-${Date.now().toString().slice(-6)}`,
        vaccineId: body.vaccineId || (body.vaccineIds?.[0]) || 'v1',
        vaccineIds: body.vaccineIds || [body.vaccineId || 'v1'],
        date: body.date || new Date().toISOString().split('T')[0],
        time: body.time || '09:00 WIB',
        status: body.status || 'menunggu',
        doctor_code: body.doctor_code || body.kd_dokter || 'D00057',
        doctor_name: body.doctor_name || (body.doctor_code === 'D00179' ? 'dr. Chrysman Andreria Hatulely' : 'dr. M. Arifin Ramadhani'),
        vaccinator_name: body.vaccinator_name || 'Adi Tresa Purnama, A.M.Kep',
        admin_officer_name: body.admin_officer_name || 'Ina Nuraeni, S.AP',
        patient: {
          ...body.patient,
          nationality: body.patient.nationality || 'INDONESIA'
        },
        user_id: (actor && actor.id) || body.user_id || 'public_booking',
        created_at: new Date().toISOString()
      };
      
      db.bookings = db.bookings || [];
      db.bookings = db.bookings.filter(b => b.id !== newBooking.id);
      db.bookings.unshift(newBooking);

      // Auto update daily report for today if exists
      const todayStr = newBooking.date;
      db.daily_usage_reports = db.daily_usage_reports || [];
      
      saveDb(db);

      // Integrasi otomatis ke SIMRS Khanza (Poli U0029 & dr. M. Arifin Ramadhani D00057)
      syncBookingToSimrs(newBooking).then(simrsRes => {
        if (simrsRes && simrsRes.success) {
          const currentDb = getDb();
          const target = (currentDb.bookings || []).find(b => b.id === newBooking.id);
          if (target) {
            target.simrs_synced = true;
            target.simrs_no_rawat = simrsRes.no_rawat;
            target.simrs_no_reg = simrsRes.no_reg;
            target.simrs_no_rkm_medis = simrsRes.no_rkm_medis;
            target.simrs_synced_at = new Date().toISOString();
            target.simrs_message = simrsRes.message;
            saveDb(currentDb);
            console.log(`[SIMRS Auto-Sync] Berhasil: ${newBooking.patient?.fullName || newBooking.patient?.name} -> No.Rawat: ${simrsRes.no_rawat}`);
          }
        }
      }).catch(simrsErr => {
        console.warn('[SIMRS Auto-Sync Note]:', simrsErr.message);
      });

      return sendJson(201, { success: true, booking: newBooking });
    });
    return;
  }

  const bookingMatch = pathname.match(/^\/api\/bookings\/([^/]+)$/);
  if (bookingMatch && (req.method === 'PUT' || req.method === 'PATCH')) {
    const id = bookingMatch[1];
    readBody((err, body) => {
      if (err) return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      delete body.id;
      if (body.patient) for (const key of Object.keys(body.patient)) if (key.startsWith('e_icv_')) delete body.patient[key];
      const idx = (db.bookings || []).findIndex(b => b.id === id);
      if (idx === -1) return sendJson(404, { error: 'Booking tidak ditemukan' });
      
      const prevStatus = db.bookings[idx].status;
      db.bookings[idx] = {
        ...db.bookings[idx],
        ...body,
        patient: body.patient ? { ...db.bookings[idx].patient, ...body.patient } : db.bookings[idx].patient
      };

      // Jika status berubah menjadi selesai, catat mutasi stok keluar jika belum tercatat
      if (body.status === 'selesai' && prevStatus !== 'selesai') {
        const vIds = db.bookings[idx].vaccineIds || [db.bookings[idx].vaccineId];
        db.stock_mutations = db.stock_mutations || [];
        vIds.forEach(vId => {
          const v = (db.vaccines || []).find(vac => vac.id === vId);
          if (v) {
            v.stock = Math.max(0, (v.stock || 0) - 1);
            db.stock_mutations.unshift({
              id: `mut_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              date: new Date().toISOString().split('T')[0],
              type: 'keluar',
              vaccine_id: v.id,
              vaccine_name: v.name,
              batch_no: '-',
              qty: 1,
              source_or_purpose: `Pelayanan Vaksinasi Peserta: ${db.bookings[idx].patient?.name || 'Peserta'}`,
              notes: `Registrasi ID: ${id}`,
              officer: actor?.name || 'Tim Vaksinator RSUD Al-Mulk',
              created_at: new Date().toISOString()
            });
          }
        });
      }

      saveDb(db);

      // Jika ada perubahan dokter pemeriksa dan pasien sudah terdaftar di SIMRS, update juga di SIMRS Khanza
      const updatedBooking = db.bookings[idx];
      if (body.doctor_code && (updatedBooking.simrs_synced || updatedBooking.simrs_no_rawat)) {
        updateSimrsDoctor(updatedBooking.simrs_no_rawat, body.doctor_code).catch(e => {
          console.warn('[SIMRS Doctor Update Note]:', e.message);
        });
      }

      return sendJson(200, { success: true, booking: db.bookings[idx] });
    });
    return;
  }

  // Tunda Vaksinasi: Batalkan antrean di SIMRS & ubah status ke 'ditunda'
  const postponeMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/postpone$/);
  if (postponeMatch && req.method === 'POST') {
    const id = decodeURIComponent(postponeMatch[1]);
    readBody(async (err, body) => {
      const db = getDb();
      const idx = (db.bookings || []).findIndex(b => b.id === id);
      if (idx === -1) {
        return sendJson(404, { success: false, error: 'Pendaftaran tidak ditemukan.' });
      }

      const booking = db.bookings[idx];
      let simrsResult = null;

      // Hapus data pendaftaran di SIMRS jika sudah terdaftar
      if (booking.simrs_synced || booking.simrs_no_rawat) {
        try {
          simrsResult = await deleteBookingFromSimrs(booking);
        } catch (simrsErr) {
          console.warn('[SIMRS Postpone Warning]:', simrsErr.message);
        }
      }

      booking.status = 'ditunda';
      booking.simrs_synced = false;
      booking.simrs_no_rawat = null;
      booking.simrs_no_reg = null;
      booking.postponed_at = new Date().toISOString();
      booking.postponed_reason = (body && body.reason) ? body.reason : 'Kondisi kesehatan/penyakit belum memungkinkan vaksin';
      booking.simrs_message = 'Pendaftaran ditunda (antrean SIMRS telah dibatalkan). Klik "Daftar Ulang ke SIMRS" jika pasien sudah siap divaksin.';

      saveDb(db);

      return sendJson(200, {
        success: true,
        message: 'Vaksinasi berhasil ditunda dan data pendaftaran di SIMRS telah dibatalkan.',
        booking,
        simrsResult
      });
    });
    return;
  }

  if (bookingMatch && req.method === 'DELETE') {
    const id = decodeURIComponent(bookingMatch[1]);
    const db = getDb();
    const targetBooking = (db.bookings || []).find(b => b.id === id);

    let simrsResult = null;
    let simrsDeleted = false;
    const hasSimrsLink = Boolean(
      targetBooking && (
        targetBooking.simrs_synced ||
        targetBooking.simrs_no_rawat ||
        targetBooking.simrs_no_rkm_medis ||
        targetBooking.patient?.simrs_no_rkm_medis ||
        targetBooking.patient?.no_rkm_medis
      )
    );

    // Otomatis hapus juga dari SIMRS jika sudah pernah terdaftar
    if (hasSimrsLink) {
      try {
        simrsResult = await deleteBookingFromSimrs(targetBooking);
        simrsDeleted = Boolean(simrsResult && simrsResult.success);
      } catch (errSimrs) {
        console.warn('[SIMRS auto-delete note]:', errSimrs.message);
        simrsResult = { success: false, error: errSimrs.message };
      }
    }

    db.bookings = (db.bookings || []).filter(b => b.id !== id);
    saveDb(db);
    return sendJson(200, {
      success: true,
      hasSimrsLink,
      simrsDeleted,
      simrsResult,
      message: hasSimrsLink
        ? simrsDeleted
          ? 'Data peserta berhasil dihapus di SIVAKSIN & SIMRS Khanza.'
          : `Data peserta dihapus di SIVAKSIN, namun gagal menghapus di SIMRS: ${simrsResult?.error || 'cek koneksi SIMRS'}.`
        : 'Data peserta berhasil dihapus.'
    });
  }

  // 4.1 Daily Usage Reports (Laporan Harian Penggunaan ICV & Vaksin)
  if (pathname === '/api/daily-reports' && req.method === 'GET') {
    const db = getDb();
    let reports = db.daily_usage_reports || [];
    const fromDate = url.searchParams.get('from');
    const toDate = url.searchParams.get('to');
    const vaccineId = url.searchParams.get('vaccine');

    if (fromDate) {
      reports = reports.filter(r => r.date >= fromDate);
    }
    if (toDate) {
      reports = reports.filter(r => r.date <= toDate);
    }
    if (vaccineId && vaccineId !== 'all') {
      reports = reports.filter(r => r.vaccine_id === vaccineId);
    }

    return sendJson(200, reports);
  }

  if (pathname === '/api/daily-reports' && req.method === 'POST') {
    readBody(async (err, body) => {
      if (err || !body || typeof body !== 'object') return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      db.daily_usage_reports = db.daily_usage_reports || [];

      const nowIso = new Date();
      const formatNowLocal = () => {
        const y = nowIso.getFullYear();
        const m = String(nowIso.getMonth() + 1).padStart(2, '0');
        const d = String(nowIso.getDate()).padStart(2, '0');
        const hh = String(nowIso.getHours()).padStart(2, '0');
        const mm = String(nowIso.getMinutes()).padStart(2, '0');
        const ss = String(nowIso.getSeconds()).padStart(2, '0');
        return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
      };

      const applyLocalStocksFromReports = (targetDb) => {
        targetDb.daily_usage_reports.sort((a, b) => {
          if (b.date !== a.date) return (b.date || '').localeCompare(a.date || '');
          return (b.updated_at || '').localeCompare(a.updated_at || '');
        });
        const latestM = targetDb.daily_usage_reports.find(r => r.vaccine_id === 'v1');
        const latestP = targetDb.daily_usage_reports.find(r => r.vaccine_id === 'v2');
        const latestF = targetDb.daily_usage_reports.find(r => r.vaccine_id === 'v3');
        if (latestM && targetDb.vaccines) {
          const v1 = targetDb.vaccines.find(v => v.id === 'v1');
          if (v1 && latestM.vaccine_remaining !== undefined) v1.stock = latestM.vaccine_remaining;
        }
        if (latestP && targetDb.vaccines) {
          const v2 = targetDb.vaccines.find(v => v.id === 'v2');
          if (v2 && latestP.vaccine_remaining !== undefined) v2.stock = latestP.vaccine_remaining;
        }
        if (latestF && targetDb.vaccines) {
          const v3 = targetDb.vaccines.find(v => v.id === 'v3');
          if (v3 && latestF.vaccine_remaining !== undefined) v3.stock = latestF.vaccine_remaining;
        }
        targetDb.app_settings = targetDb.app_settings || {};
        if (targetDb.daily_usage_reports[0]?.icv_remaining !== undefined) {
          targetDb.app_settings.eicv_stock = targetDb.daily_usage_reports[0].icv_remaining;
        }
      };

      // Multi-vaccine batch submission (matching Web APIIK BKK multi-select create form)
      if (Array.isArray(body.items)) {
        if (body.items.length === 0) {
          return sendJson(400, { success: false, validationError: true, error: 'Pilih minimal satu jenis vaksin.' });
        }

        const reportDate = String(body.date || formatNowLocal().slice(0, 10)).slice(0, 10);
        const clinicName = body.clinic || 'RSUD AL-MULK';
        const syncToApiik = body.sync_to_apiik !== false;

        // Build normalized candidate reports (deduped by APIIK vaccine ID)
        const candidateMap = new Map();
        body.items.forEach((rawItem, idx) => {
          const vacMeta = mapVaccineToApiik(rawItem.vaccine_id, rawItem.vaccine_name);
          const nums = normalizeReportNumbers(rawItem);
          const incomingOnlineId = extractOnlineId(rawItem);
          const existingIndex = db.daily_usage_reports.findIndex(r =>
            (rawItem.id && r.id === rawItem.id) ||
            (incomingOnlineId && extractOnlineId(r) === incomingOnlineId) ||
            (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
          );
          const existingRow = existingIndex !== -1 ? db.daily_usage_reports[existingIndex] : null;
          const resolvedOnlineId = incomingOnlineId || (existingRow ? extractOnlineId(existingRow) : null);

          const candidate = {
            ...(existingRow || {}),
            id: resolvedOnlineId ? `rep_${resolvedOnlineId}` : (existingRow?.id || rawItem.id || `rep_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 5)}`),
            ...(resolvedOnlineId ? { online_id: resolvedOnlineId } : {}),
            date: reportDate,
            updated_at: formatNowLocal(),
            clinic: rawItem.clinic || clinicName || existingRow?.clinic || 'RSUD AL-MULK',
            vaccine_id: vacMeta.localId,
            vaccine_name: vacMeta.canonicalName,
            icv_issued: nums.icv_issued,
            vaccine_used: nums.vaccine_used,
            icv_remaining: nums.icv_remaining,
            vaccine_remaining: nums.vaccine_remaining,
            notes: nums.notes,
          };
          candidateMap.set(vacMeta.apiikId, { candidate, vacMeta, resolvedOnlineId });
        });

        const entries = [...candidateMap.values()];
        const candidates = entries.map(e => e.candidate);

        if (syncToApiik) {
          const pushRes = await pushDailyReportsBatchToApiik(candidates);
          if (!pushRes.ok && pushRes.validationError) {
            return sendJson(pushRes.status || 422, {
              success: false,
              apiikSynced: false,
              validationError: true,
              error: pushRes.error,
              errors: pushRes.errors || {},
            });
          }

          if (pushRes.ok) {
            const freshDb = getDb();
            freshDb.daily_usage_reports = freshDb.daily_usage_reports || [];
            const savedReports = [];

            for (const { candidate, vacMeta, resolvedOnlineId } of entries) {
              let savedIdx = freshDb.daily_usage_reports.findIndex(r =>
                (resolvedOnlineId && extractOnlineId(r) === String(resolvedOnlineId)) ||
                (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
              );

              const syncedFields = {
                ...candidate,
                apiik_synced: true,
                apiik_synced_at: new Date().toISOString(),
                apiik_sync_error: null,
              };

              if (savedIdx !== -1) {
                const targetRow = freshDb.daily_usage_reports[savedIdx];
                const authOnlineId = extractOnlineId(targetRow) || resolvedOnlineId;
                if (authOnlineId && candidate.id !== `rep_${authOnlineId}`) {
                  freshDb.daily_usage_reports = freshDb.daily_usage_reports.filter(r => r.id !== candidate.id);
                  savedIdx = freshDb.daily_usage_reports.findIndex(r => extractOnlineId(r) === String(authOnlineId));
                }
                if (savedIdx !== -1) {
                  const row = freshDb.daily_usage_reports[savedIdx];
                  freshDb.daily_usage_reports[savedIdx] = {
                    ...row,
                    ...syncedFields,
                    ...(authOnlineId ? { id: `rep_${authOnlineId}`, online_id: String(authOnlineId) } : {}),
                    ...(row.raw_date ? { raw_date: row.raw_date } : {}),
                    updated_at: row.updated_at && row.updated_at >= syncedFields.updated_at ? row.updated_at : syncedFields.updated_at,
                  };
                  savedReports.push(freshDb.daily_usage_reports[savedIdx]);
                }
              } else {
                freshDb.daily_usage_reports.unshift(syncedFields);
                savedReports.push(syncedFields);
              }
            }

            applyLocalStocksFromReports(freshDb);
            saveDb(freshDb);

            const summaryParts = [];
            if (pushRes.createdCount > 0) summaryParts.push(`${pushRes.createdCount} laporan baru dibuat`);
            if (pushRes.updatedCount > 0) summaryParts.push(`${pushRes.updatedCount} laporan diperbarui`);
            const apiikMessage = `${summaryParts.join(' & ') || `${entries.length} laporan diproses`} dan tersinkronisasi 2 arah ke Web APIIK BKK Bandung!`;

            return sendJson(pushRes.createdCount > 0 ? 201 : 200, {
              success: true,
              report: savedReports[0],
              reports: savedReports,
              apiikSynced: true,
              apiikAction: pushRes.action === 'updated' ? 'updated' : 'created',
              apiikMessage,
              dailyReports: freshDb.daily_usage_reports,
              vaccines: freshDb.vaccines,
              eicvStock: freshDb.app_settings?.eicv_stock,
            });
          }

          // Network/server outage fallback: save all items locally so user data is preserved
          const savedFallbacks = [];
          for (const { candidate, vacMeta } of entries) {
            const localFallback = {
              ...candidate,
              apiik_synced: false,
              apiik_sync_error: pushRes.error || 'Gagal terhubung ke portal APIIK BKK Bandung.',
            };
            const idx = db.daily_usage_reports.findIndex(r =>
              r.id === candidate.id ||
              (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
            );
            if (idx !== -1) db.daily_usage_reports[idx] = localFallback;
            else db.daily_usage_reports.unshift(localFallback);
            savedFallbacks.push(localFallback);
          }
          applyLocalStocksFromReports(db);
          saveDb(db);

          return sendJson(200, {
            success: true,
            report: savedFallbacks[0],
            reports: savedFallbacks,
            apiikSynced: false,
            apiikError: pushRes.error || 'Gagal terhubung ke portal APIIK BKK Bandung.',
            apiikMessage: `${savedFallbacks.length} laporan tersimpan di SIVAKSIN lokal, namun gagal kirim ke APIIK BKK (${pushRes.error || 'cek koneksi'}). Klik "Kirim APIIK" pada baris tabel untuk mencoba lagi.`,
            dailyReports: db.daily_usage_reports,
            vaccines: db.vaccines,
            eicvStock: db.app_settings?.eicv_stock,
          });
        }

        // Local-only batch save
        const savedLocalOnly = [];
        for (const { candidate, vacMeta } of entries) {
          const localOnlyReport = {
            ...candidate,
            apiik_synced: false,
            apiik_sync_error: null,
          };
          const idx = db.daily_usage_reports.findIndex(r =>
            r.id === candidate.id ||
            (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
          );
          if (idx !== -1) db.daily_usage_reports[idx] = localOnlyReport;
          else db.daily_usage_reports.unshift(localOnlyReport);
          savedLocalOnly.push(localOnlyReport);
        }
        applyLocalStocksFromReports(db);
        saveDb(db);

        return sendJson(201, {
          success: true,
          report: savedLocalOnly[0],
          reports: savedLocalOnly,
          apiikSynced: false,
          apiikMessage: `${savedLocalOnly.length} laporan disimpan secara lokal di SIVAKSIN (belum dikirim ke APIIK BKK).`,
          dailyReports: db.daily_usage_reports,
          vaccines: db.vaccines,
          eicvStock: db.app_settings?.eicv_stock,
        });
      }

      const vacMeta = mapVaccineToApiik(body.vaccine_id, body.vaccine_name);
      const nums = normalizeReportNumbers(body);
      const reportDate = String(body.date || formatNowLocal().slice(0, 10)).slice(0, 10);

      // Find existing row by id, online_id, or (same date + same APIIK vaccine)
      const incomingOnlineId = extractOnlineId(body);
      const existingIndex = db.daily_usage_reports.findIndex(r =>
        (body.id && r.id === body.id) ||
        (incomingOnlineId && extractOnlineId(r) === incomingOnlineId) ||
        (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
      );
      const existingRow = existingIndex !== -1 ? db.daily_usage_reports[existingIndex] : null;
      const resolvedOnlineId = incomingOnlineId || (existingRow ? extractOnlineId(existingRow) : null);

      const candidateReport = {
        ...(existingRow || {}),
        id: resolvedOnlineId ? `rep_${resolvedOnlineId}` : (existingRow?.id || body.id || `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`),
        ...(resolvedOnlineId ? { online_id: resolvedOnlineId } : {}),
        date: reportDate,
        updated_at: formatNowLocal(),
        clinic: body.clinic || existingRow?.clinic || 'RSUD AL-MULK',
        vaccine_id: vacMeta.localId,
        vaccine_name: vacMeta.canonicalName,
        icv_issued: nums.icv_issued,
        vaccine_used: nums.vaccine_used,
        icv_remaining: nums.icv_remaining,
        vaccine_remaining: nums.vaccine_remaining,
        notes: nums.notes,
      };

      const syncToApiik = body.sync_to_apiik !== false;

      if (syncToApiik) {
        const pushRes = await pushDailyReportToApiik(candidateReport);

        // If APIIK rejected due to validation rule (e.g. date restriction or required note), return 422 so user fixes in modal
        if (!pushRes.ok && pushRes.validationError) {
          return sendJson(pushRes.status || 422, {
            success: false,
            apiikSynced: false,
            validationError: true,
            error: pushRes.error,
            errors: pushRes.errors || {}
          });
        }

        if (pushRes.ok) {
          // Re-read DB refreshed by post-push syncFromApiik(false)
          const freshDb = getDb();
          freshDb.daily_usage_reports = freshDb.daily_usage_reports || [];
          const finalOnlineId = pushRes.online_id || resolvedOnlineId;

          let savedIdx = freshDb.daily_usage_reports.findIndex(r =>
            (finalOnlineId && extractOnlineId(r) === String(finalOnlineId)) ||
            (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
          );

          const syncedFields = {
            ...candidateReport,
            ...(finalOnlineId ? { id: `rep_${finalOnlineId}`, online_id: String(finalOnlineId) } : {}),
            apiik_synced: true,
            apiik_synced_at: new Date().toISOString(),
            apiik_sync_error: null,
          };

          if (savedIdx !== -1) {
            const freshRow = freshDb.daily_usage_reports[savedIdx];
            const authoritativeOnlineId = extractOnlineId(freshRow) || finalOnlineId;
            // Remove temporary non-APIIK row if APIIK assigned a real online_id
            if (authoritativeOnlineId && candidateReport.id !== `rep_${authoritativeOnlineId}`) {
              freshDb.daily_usage_reports = freshDb.daily_usage_reports.filter(r => r.id !== candidateReport.id);
              savedIdx = freshDb.daily_usage_reports.findIndex(r => extractOnlineId(r) === String(authoritativeOnlineId));
            }
            if (savedIdx !== -1) {
              const targetRow = freshDb.daily_usage_reports[savedIdx];
              freshDb.daily_usage_reports[savedIdx] = {
                ...targetRow,
                ...syncedFields,
                ...(authoritativeOnlineId ? { id: `rep_${authoritativeOnlineId}`, online_id: String(authoritativeOnlineId) } : {}),
                ...(targetRow.raw_date ? { raw_date: targetRow.raw_date } : {}),
                updated_at: targetRow.updated_at && targetRow.updated_at >= syncedFields.updated_at
                  ? targetRow.updated_at
                  : syncedFields.updated_at,
              };
            }
          } else {
            freshDb.daily_usage_reports.unshift(syncedFields);
            savedIdx = 0;
          }

          applyLocalStocksFromReports(freshDb);
          saveDb(freshDb);

          const finalReport = freshDb.daily_usage_reports.find(r =>
            (finalOnlineId && extractOnlineId(r) === String(finalOnlineId)) ||
            (r.date === reportDate && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
          ) || syncedFields;
          const displayOnlineId = extractOnlineId(finalReport) || finalOnlineId;

          return sendJson(pushRes.action === 'created' ? 201 : 200, {
            success: true,
            report: finalReport,
            apiikSynced: true,
            apiikAction: pushRes.action,
            apiikMessage: pushRes.action === 'created'
              ? `Laporan baru berhasil dibuat & tersinkronisasi 2 arah ke Web APIIK BKK Bandung${displayOnlineId ? ` (ID #${displayOnlineId})` : ''}!`
              : `Perubahan berhasil disimpan & tersinkronisasi ke Web APIIK BKK${displayOnlineId ? ` (ID #${displayOnlineId})` : ''}!`,
            dailyReports: freshDb.daily_usage_reports,
            vaccines: freshDb.vaccines,
            eicvStock: freshDb.app_settings?.eicv_stock,
          });
        }

        // Network/server outage fallback: keep user data safe locally with retry badge
        const localFallback = {
          ...candidateReport,
          apiik_synced: false,
          apiik_sync_error: pushRes.error || 'Gagal terhubung ke portal APIIK BKK Bandung.',
        };
        if (existingIndex !== -1) {
          db.daily_usage_reports[existingIndex] = localFallback;
        } else {
          db.daily_usage_reports.unshift(localFallback);
        }
        applyLocalStocksFromReports(db);
        saveDb(db);

        return sendJson(200, {
          success: true,
          report: localFallback,
          apiikSynced: false,
          apiikError: localFallback.apiik_sync_error,
          apiikMessage: `Tersimpan di SIVAKSIN lokal, namun gagal kirim ke APIIK BKK (${localFallback.apiik_sync_error}). Klik "Kirim APIIK" pada baris tabel untuk mencoba lagi.`,
          dailyReports: db.daily_usage_reports,
          vaccines: db.vaccines,
          eicvStock: db.app_settings?.eicv_stock,
        });
      }

      // Local-only save (when user explicitly disables 2-way APIIK toggle)
      const localOnlyReport = {
        ...candidateReport,
        apiik_synced: false,
        apiik_sync_error: null,
      };
      if (existingIndex !== -1) {
        db.daily_usage_reports[existingIndex] = localOnlyReport;
      } else {
        db.daily_usage_reports.unshift(localOnlyReport);
      }
      applyLocalStocksFromReports(db);
      saveDb(db);

      return sendJson(201, {
        success: true,
        report: localOnlyReport,
        apiikSynced: false,
        apiikMessage: 'Laporan disimpan secara lokal di SIVAKSIN (belum dikirim ke APIIK BKK).',
        dailyReports: db.daily_usage_reports,
        vaccines: db.vaccines,
        eicvStock: db.app_settings?.eicv_stock,
      });
    });
    return;
  }

  // Push / Retry single local daily report to APIIK BKK Bandung
  const pushApiikReportMatch = pathname.match(/^\/api\/daily-reports\/([^/]+)\/push-apiik$/);
  if (pushApiikReportMatch && req.method === 'POST') {
    const reportId = decodeURIComponent(pushApiikReportMatch[1]);
    const db = getDb();
    db.daily_usage_reports = db.daily_usage_reports || [];
    const targetIdx = db.daily_usage_reports.findIndex(r => r.id === reportId || (r.online_id && String(r.online_id) === reportId));
    if (targetIdx === -1) {
      return sendJson(404, { success: false, error: 'Laporan harian tidak ditemukan di database lokal.' });
    }

    const target = db.daily_usage_reports[targetIdx];
    pushDailyReportToApiik(target).then((pushRes) => {
      if (!pushRes.ok) {
        const curDb = getDb();
        const curIdx = (curDb.daily_usage_reports || []).findIndex(r => r.id === target.id);
        if (curIdx !== -1) {
          curDb.daily_usage_reports[curIdx].apiik_synced = false;
          curDb.daily_usage_reports[curIdx].apiik_sync_error = pushRes.error || 'Gagal kirim ke APIIK BKK';
          saveDb(curDb);
        }
        return sendJson(pushRes.status || 502, {
          success: false,
          apiikSynced: false,
          validationError: Boolean(pushRes.validationError),
          error: pushRes.error || 'Gagal mengirim laporan ke APIIK BKK Bandung.',
        });
      }

      const freshDb = getDb();
      freshDb.daily_usage_reports = freshDb.daily_usage_reports || [];
      const finalOnlineId = pushRes.online_id || extractOnlineId(target);
      const vacMeta = mapVaccineToApiik(target.vaccine_id, target.vaccine_name);

      // Remove old temporary non-numeric local ID if APIIK assigned a new online_id row
      if (finalOnlineId && target.id !== `rep_${finalOnlineId}`) {
        freshDb.daily_usage_reports = freshDb.daily_usage_reports.filter(r => r.id !== target.id);
      }

      const freshIdx = freshDb.daily_usage_reports.findIndex(r =>
        (finalOnlineId && extractOnlineId(r) === String(finalOnlineId)) ||
        (r.date === target.date && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
      );

      const merged = {
        ...target,
        ...(finalOnlineId ? { id: `rep_${finalOnlineId}`, online_id: String(finalOnlineId) } : {}),
        vaccine_id: vacMeta.localId,
        vaccine_name: vacMeta.canonicalName,
        apiik_synced: true,
        apiik_synced_at: new Date().toISOString(),
        apiik_sync_error: null,
      };

      if (freshIdx !== -1) {
        freshDb.daily_usage_reports[freshIdx] = {
          ...freshDb.daily_usage_reports[freshIdx],
          ...merged,
        };
      } else {
        freshDb.daily_usage_reports.unshift(merged);
      }

      freshDb.daily_usage_reports.sort((a, b) => {
        if (b.date !== a.date) return (b.date || '').localeCompare(a.date || '');
        return (b.updated_at || '').localeCompare(a.updated_at || '');
      });
      saveDb(freshDb);

      const finalReport = freshDb.daily_usage_reports.find(r =>
        (finalOnlineId && extractOnlineId(r) === String(finalOnlineId)) ||
        (r.date === target.date && mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vacMeta.apiikId)
      ) || merged;

      return sendJson(200, {
        success: true,
        report: finalReport,
        apiikSynced: true,
        apiikAction: pushRes.action,
        apiikMessage: pushRes.action === 'created'
          ? 'Berhasil dikirim & dibuat di Web APIIK BKK Bandung!'
          : `Berhasil diperbarui di Web APIIK BKK Bandung (ID #${finalOnlineId})!`,
        dailyReports: freshDb.daily_usage_reports,
        vaccines: freshDb.vaccines,
        eicvStock: freshDb.app_settings?.eicv_stock,
      });
    }).catch((pushErr) => {
      return sendJson(502, { success: false, apiikSynced: false, error: pushErr.message || 'Gagal menghubungi APIIK BKK.' });
    });
    return;
  }

  // 4.2 Stock Mutations (Riwayat Penambahan & Pengeluaran Stok Vaksin)
  if (pathname === '/api/stock-mutations' && req.method === 'GET') {
    const db = getDb();
    let mutations = db.stock_mutations || [];
    const fromDate = url.searchParams.get('from');
    const toDate = url.searchParams.get('to');
    const type = url.searchParams.get('type');

    if (fromDate) mutations = mutations.filter(m => m.date >= fromDate);
    if (toDate) mutations = mutations.filter(m => m.date <= toDate);
    if (type && type !== 'all') mutations = mutations.filter(m => m.type === type);

    return sendJson(200, mutations);
  }

  if (pathname === '/api/stock-mutations' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body.vaccine_id || !body.type) {
        return sendJson(400, { error: 'Data mutasi stok tidak lengkap' });
      }
      const db = getDb();
      db.stock_mutations = db.stock_mutations || [];
      db.vaccines = db.vaccines || [];

      const qty = Math.abs(Number(body.qty) || 0);
      const targetVac = db.vaccines.find(v => v.id === body.vaccine_id);
      if (!targetVac) return sendJson(404, { error: 'Vaksin tidak ditemukan' });

      const prevStock = Number(body.initial_stock ?? targetVac.stock ?? 0);

      // Update stok vaksin
      if (body.type === 'masuk') {
        targetVac.stock = (targetVac.stock || 0) + qty;
      } else if (body.type === 'keluar') {
        targetVac.stock = Math.max(0, prevStock - qty);
      } else if (body.type === 'penyesuaian') {
        targetVac.stock = qty;
      }

      // Update stok E-ICV jika disertakan
      if (body.icv_qty !== undefined && db.app_settings) {
        const icvQty = Number(body.icv_qty) || 0;
        if (body.type === 'masuk') {
          db.app_settings.eicv_stock = (db.app_settings.eicv_stock || 0) + icvQty;
        } else if (body.type === 'keluar') {
          db.app_settings.eicv_stock = Math.max(0, (db.app_settings.eicv_stock || 0) - icvQty);
        } else if (body.type === 'penyesuaian') {
          db.app_settings.eicv_stock = icvQty;
        }
      }

      const defaultBrandName =
        targetVac.id === 'v1' ? 'Menivax' :
        targetVac.id === 'v2' ? 'IPV' :
        targetVac.id === 'v3' ? 'Flubio 0,5 ml' : targetVac.name;

      const newMutation = {
        id: `mut_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        date: body.date || new Date().toISOString().split('T')[0],
        type: body.type, // 'masuk' | 'keluar' | 'penyesuaian'
        vaccine_id: targetVac.id,
        vaccine_name: body.vaccine_name || defaultBrandName,
        initial_stock: body.initial_stock !== undefined ? Number(body.initial_stock) : prevStock,
        qty: qty,
        batch_no: body.batch_no || '-',
        exp_date: body.exp_date || (targetVac.id === 'v3' ? 'Mar 2027' : 'Apr 2029'),
        final_stock: body.final_stock !== undefined ? Number(body.final_stock) : targetVac.stock,
        source_or_purpose: body.source_or_purpose || (body.type === 'masuk' ? 'Penerimaan Stok Baru' : 'Pelayanan Vaksinasi'),
        notes: body.notes || '',
        officer: body.officer || actor?.name || 'Petugas RSUD Al-Mulk',
        created_at: new Date().toISOString()
      };

      db.stock_mutations.unshift(newMutation);
      saveDb(db);
      return sendJson(201, { success: true, mutation: newMutation, updated_stock: targetVac.stock });
    });
    return;
  }

  // 5. Users & Auth
  if (pathname === '/api/users' && req.method === 'GET') {
    const db = getDb();
    return sendJson(200, isAdmin ? (db.users || []).map(publicUser) : actor ? [publicUser(actor)] : []);
  }

  if (pathname === '/api/users/login' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body.username || !body.password) {
        return sendJson(400, { error: 'Username dan kata sandi harus diisi' });
      }
      const db = getDb();
      const usernameInput = body.username.trim().toLowerCase();
      const user = db.users.find(u => 
        (u.username?.toLowerCase() === usernameInput || u.email?.toLowerCase() === usernameInput) &&
        u.password === body.password
      );
      if (user) {
        const token = randomBytes(32).toString('hex');
        sessions.set(token, { id: user.id, expires: Date.now() + 12 * 60 * 60 * 1000 });
        res.setHeader('Set-Cookie', 'sivaksin_session=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200');
        return sendJson(200, { success: true, user: publicUser(user) });
      }
      return sendJson(401, { success: false, error: 'Email atau kata sandi tidak cocok' });
    });
    return;
  }

  if (pathname === '/api/users' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body.username) return sendJson(400, { error: 'Username harus diisi' });
      const db = getDb();
      const existing = db.users.find(u => u.username === body.username || (body.email && u.email === body.email));
      if (existing) {
        return sendJson(400, { success: false, error: 'Username atau email sudah terdaftar' });
      }
      const newUser = {
        id: 'u_' + randomBytes(12).toString('hex'),
        username: body.username,
        name: body.name || body.username,
        email: body.email || '',
        password: body.password || 'password123',
        role: 'user',
        nik: body.nik || '',
        no_hp: body.no_hp || '',
        no_passport: body.no_passport || '',
        alamat: body.alamat || '',
        avatar_url: body.avatar_url || null,
        ktp_url: body.ktp_url || null,
        passport_url: body.passport_url || null,
        created_at: new Date().toISOString()
      };
      db.users.push(newUser);
      if (!saveDb(db)) return sendJson(500, { error: 'Gagal menyimpan akun.' });
      const token = randomBytes(32).toString('hex');
      sessions.set(token, { id: newUser.id, expires: Date.now() + 12 * 60 * 60 * 1000 });
      res.setHeader('Set-Cookie', 'sivaksin_session=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200');
      return sendJson(201, { success: true, user: publicUser(newUser) });
    });
    return;
  }

  const userMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
  if (userMatch && (req.method === 'PUT' || req.method === 'PATCH')) {
    const id = userMatch[1];
    if (!actor || (!isAdmin && actor.id !== id && actor.username !== id)) return sendJson(403, { error: 'Akses ditolak.' });
    readBody((err, body) => {
      if (err) return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      delete body.role;
      delete body.id;
      let user = db.users.find(u => u.id === id || u.username === id);
      if (!user) {
        user = { id, ...body };
        db.users.push(user);
      } else {
        Object.assign(user, body);
      }
      saveDb(db);
      return sendJson(200, { success: true, user: publicUser(user) });
    });
    return;
  }

  // 6. App Settings
  if (pathname === '/api/settings' && req.method === 'GET') {
    const db = getDb();
    return sendJson(200, db.app_settings || {});
  }

  if (pathname === '/api/settings' && req.method === 'POST') {
    readBody((err, body) => {
      if (err) return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      db.app_settings = {
        ...db.app_settings,
        ...body,
        updated_at: new Date().toISOString()
      };
      saveDb(db);
      return sendJson(200, { success: true, settings: db.app_settings });
    });
    return;
  }

  // 7. Anaphylactic Kit
  if (pathname === '/api/anaphylactic' && req.method === 'GET') {
    const db = getDb();
    return sendJson(200, {
      items: db.anaphylactic_items || [],
      meta: db.anaphylactic_meta || {},
      history: db.anaphylactic_history || []
    });
  }

  if (pathname === '/api/anaphylactic/sync' && req.method === 'POST') {
    readBody((err, body) => {
      if (err) return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      if (body.items) db.anaphylactic_items = body.items;
      if (body.meta) db.anaphylactic_meta = body.meta;
      if (body.history) db.anaphylactic_history = body.history;
      saveDb(db);
      return sendJson(200, { success: true, message: 'Data kit anafilaktik berhasil disimpan' });
    });
    return;
  }

  // 8. Notifications
  if (pathname === '/api/notifications' && req.method === 'GET') {
    const db = getDb();
    return sendJson(200, isAdmin ? db.notifications || [] : actor ? (db.notifications || []).filter(n => !n.userId || [actor.id, actor.nik, actor.email].filter(Boolean).includes(n.userId)) : []);
  }

  if (pathname === '/api/notifications' && req.method === 'POST') {
    readBody((err, body) => {
      if (err) return sendJson(400, { error: 'Invalid JSON' });
      const db = getDb();
      if (Array.isArray(body)) {
        db.notifications = body;
      } else {
        const notif = {
          id: body.id || `notif_${Date.now()}`,
          ...body,
          createdAt: body.createdAt || new Date().toISOString(),
          read: body.read ?? false
        };
        db.notifications.unshift(notif);
      }
      saveDb(db);
      return sendJson(200, { success: true, notifications: db.notifications });
    });
    return;
  }

  // 9. File Uploads (Base64 atau Data URL)
  if (pathname === '/api/upload' && req.method === 'POST') {
    readBody((err, body) => {
      if (err || !body.fileData) {
        return sendJson(400, { success: false, error: 'Data file tidak ditemukan' });
      }
      const prefix = body.prefix || 'doc';
      const fileName = body.fileName || `${prefix}.jpg`;
      const result = saveUploadedFile(body.fileData, fileName, prefix);
      if (result.success) {
        return sendJson(200, result);
      } else {
        return sendJson(500, result);
      }
    });
    return;
  }

  // 10. Integrasi SIMRS Khanza RSUD Al-Mulk (Poli U0029 & dr. M. Arifin Ramadhani D00057)
  if (pathname === '/api/simrs/status' && req.method === 'GET') {
    testSimrsConnection()
      .then(result => sendJson(200, result))
      .catch(err => sendJson(500, { success: false, error: err.message }));
    return;
  }

  if (pathname === '/api/simrs/sync' && req.method === 'POST') {
    readBody(async (err, body) => {
      if (err || (!body.bookingId && !body.booking)) {
        return sendJson(400, { success: false, error: 'Data bookingId atau booking tidak ditemukan' });
      }
      const db = getDb();
      const targetId = body.bookingId || body.booking?.id;
      const idx = (db.bookings || []).findIndex(b => b.id === targetId);
      const bookingData = idx !== -1 ? db.bookings[idx] : body.booking;

      if (!bookingData) {
        return sendJson(404, { success: false, error: 'Data pendaftaran tidak ditemukan' });
      }

      try {
        const isReregister = body.reregister || bookingData.status === 'ditunda';
        const doctorCode = body.doctorCode || bookingData.doctor_code || bookingData.kd_dokter;
        const simrsRes = await syncBookingToSimrs(
          { ...bookingData, ...(doctorCode ? { doctor_code: doctorCode } : {}) },
          { useCurrentDate: isReregister, doctorCode }
        );
        if (simrsRes && simrsRes.success) {
          if (idx !== -1) {
            db.bookings[idx].simrs_synced = true;
            db.bookings[idx].simrs_no_rawat = simrsRes.no_rawat;
            db.bookings[idx].simrs_no_reg = simrsRes.no_reg;
            db.bookings[idx].simrs_no_rkm_medis = simrsRes.no_rkm_medis;
            db.bookings[idx].simrs_synced_at = new Date().toISOString();
            db.bookings[idx].simrs_message = simrsRes.message;
            if (simrsRes.kd_dokter) {
              db.bookings[idx].doctor_code = simrsRes.kd_dokter;
              db.bookings[idx].doctor_name = simrsRes.nm_dokter;
            }
            if (isReregister) {
              db.bookings[idx].status = 'menunggu';
              db.bookings[idx].date = simrsRes.tgl_registrasi;
            }
            saveDb(db);
          }
          return sendJson(200, {
            success: true,
            ...simrsRes,
            booking: idx !== -1 ? db.bookings[idx] : bookingData
          });
        } else {
          return sendJson(500, { success: false, error: simrsRes.error || 'Gagal sinkronisasi ke SIMRS' });
        }
      } catch (e) {
        return sendJson(500, { success: false, error: e.message });
      }
    });
    return;
  }

  if (pathname === '/api/simrs/sync-all' && req.method === 'POST') {
    const db = getDb();
    const unsynced = (db.bookings || []).filter(b => !b.simrs_synced);
    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    (async () => {
      for (const b of unsynced) {
        try {
          const res = await syncBookingToSimrs(b);
          if (res && res.success) {
            b.simrs_synced = true;
            b.simrs_no_rawat = res.no_rawat;
            b.simrs_no_reg = res.no_reg;
            b.simrs_no_rkm_medis = res.no_rkm_medis;
            b.simrs_synced_at = new Date().toISOString();
            b.simrs_message = res.message;
            successCount++;
          } else {
            failedCount++;
            errors.push(`${b.patient?.fullName || b.id}: ${res.error || 'Gagal'}`);
          }
        } catch (e) {
          failedCount++;
          errors.push(`${b.patient?.fullName || b.id}: ${e.message}`);
        }
      }
      saveDb(db);
      return sendJson(200, {
        success: true,
        total: unsynced.length,
        successCount,
        failedCount,
        errors: errors.slice(0, 10)
      });
    })().catch(err => sendJson(500, { success: false, error: err.message }));
    return;
  }

  // Fallback 404
  return sendJson(404, { error: 'Endpoint API tidak ditemukan' });
}
