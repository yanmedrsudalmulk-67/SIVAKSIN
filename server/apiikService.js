import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, '..', 'data', 'sivaksin_db.json');

const APIIK_BASE_URL = 'https://apiik.bkkbandung.net';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

// Indonesian month map
const MONTHS = {
  'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04', 'mei': '05', 'jun': '06',
  'jul': '07', 'agu': '08', 'ags': '08', 'agt': '08', 'aug': '08', 'sep': '09', 'okt': '10', 'nov': '11', 'des': '12'
};

// Official APIIK BKK Bandung vaccine ID catalog (retrieved from /laporan-penggunaan-icv/create)
export const APIIK_VACCINE_OPTIONS = [
  { apiikId: '1', name: 'Yellow Fever', localId: 'v_yf' },
  { apiikId: '2', name: 'Meningitis Polysakarida', localId: 'v1' },
  { apiikId: '3', name: 'Meningitis Conjugate', localId: 'v1_conj' },
  { apiikId: '4', name: 'Polio Injeksi (IPV)', localId: 'v2' },
  { apiikId: '5', name: 'Rabies (VAR)', localId: 'v_rabies' },
  { apiikId: '6', name: 'Measles, Mumps, Rubella (MMR)', localId: 'v_mmr' },
  { apiikId: '7', name: 'Tifoid', localId: 'v_tifoid' },
  { apiikId: '8', name: 'Varisela', localId: 'v_varisela' },
  { apiikId: '9', name: 'Hepatitis A', localId: 'v_hepa' },
  { apiikId: '10', name: 'Hepatitis B', localId: 'v_hepb' },
  { apiikId: '11', name: 'Influenza', localId: 'v3' },
  { apiikId: '12', name: 'Pneumokokus', localId: 'v_pneumo' },
  { apiikId: '13', name: 'Rotavirus', localId: 'v_rota' },
  { apiikId: '14', name: 'Japanese Ecephalitis', localId: 'v_je' },
  { apiikId: '15', name: 'Herpes Zoster', localId: 'v_hz' },
  { apiikId: '16', name: 'Dengue', localId: 'v_dengue' },
  { apiikId: '17', name: 'Difteria (DT/td)', localId: 'v_difteria' },
  { apiikId: '18', name: 'Tetanus', localId: 'v_tetanus' },
  { apiikId: '19', name: 'Kolera Oral', localId: 'v_kolera' },
];

export function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseIndoDate(str) {
  if (!str) return '';
  str = str.trim();
  const m = str.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (m) {
    const day = m[1].padStart(2, '0');
    const mon = MONTHS[m[2].toLowerCase()] || '01';
    const year = m[3];
    return `${year}-${mon}-${day}`;
  }
  return str;
}

function parseIndoDateTime(str) {
  if (!str) return '';
  str = str.trim();
  const m = str.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{2}:\d{2}(?::\d{2})?)/);
  if (m) {
    const day = m[1].padStart(2, '0');
    const mon = MONTHS[m[2].toLowerCase()] || '01';
    const year = m[3];
    const time = m[4];
    return `${year}-${mon}-${day} ${time}`;
  }
  return str;
}

export function mapVaccineId(name) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('meningitis')) return 'v1';
  if (lower.includes('polio') || lower.includes('ipv')) return 'v2';
  if (lower.includes('influenza') || lower.includes('flubio') || lower.includes('flu')) return 'v3';
  const matched = APIIK_VACCINE_OPTIONS.find(v => v.name.toLowerCase() === lower);
  return matched ? matched.localId : 'v1';
}

export function mapVaccineToApiik(vaccineId = '', vaccineName = '') {
  const idClean = String(vaccineId || '').trim();
  const nameLower = String(vaccineName || '').trim().toLowerCase();

  // Direct numeric APIIK ID
  const byNumeric = APIIK_VACCINE_OPTIONS.find(v => v.apiikId === idClean);
  if (byNumeric) return { apiikId: byNumeric.apiikId, canonicalName: byNumeric.name, localId: byNumeric.localId };

  // Name heuristics first (distinguishes Conjugate vs Polysakarida if explicitly named)
  if (nameLower.includes('meningitis') && nameLower.includes('conjugate')) {
    return { apiikId: '3', canonicalName: 'Meningitis Conjugate', localId: 'v1' };
  }
  if (nameLower.includes('meningitis') || nameLower.includes('menivax')) {
    return { apiikId: '2', canonicalName: 'Meningitis Polysakarida', localId: 'v1' };
  }
  if (nameLower.includes('polio') || nameLower.includes('ipv')) {
    return { apiikId: '4', canonicalName: 'Polio Injeksi (IPV)', localId: 'v2' };
  }
  if (nameLower.includes('influenza') || nameLower.includes('flubio') || nameLower.includes('flu')) {
    return { apiikId: '11', canonicalName: 'Influenza', localId: 'v3' };
  }

  // Exact or substring match against full APIIK catalog
  if (nameLower) {
    const byName = APIIK_VACCINE_OPTIONS.find(
      v => v.name.toLowerCase() === nameLower || v.name.toLowerCase().includes(nameLower) || nameLower.includes(v.name.toLowerCase())
    );
    if (byName) return { apiikId: byName.apiikId, canonicalName: byName.name, localId: byName.localId };
  }

  // Local ID fallback (v1/v2/v3)
  const byLocalId = APIIK_VACCINE_OPTIONS.find(v => v.localId === idClean);
  if (byLocalId) return { apiikId: byLocalId.apiikId, canonicalName: byLocalId.name, localId: byLocalId.localId };

  return { apiikId: '2', canonicalName: 'Meningitis Polysakarida', localId: 'v1' };
}

export function extractOnlineId(report = {}) {
  const direct = String(report.online_id || '').trim();
  if (/^\d+$/.test(direct)) return direct;
  const fromId = String(report.id || '').trim().match(/^rep_(\d+)$/);
  if (fromId) return fromId[1];
  return null;
}

export function normalizeReportNumbers(report = {}) {
  const toNonNegInt = (val, fallback = 0) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return fallback;
    return Math.floor(n);
  };

  return {
    icv_issued: toNonNegInt(report.icv_issued, 0),
    vaccine_used: toNonNegInt(report.vaccine_used, 0),
    icv_remaining: toNonNegInt(report.icv_remaining, 0),
    vaccine_remaining: toNonNegInt(report.vaccine_remaining, 0),
    notes: typeof report.notes === 'string' ? report.notes.trim() : '',
  };
}

export function buildApiikDateTime(dateStr, snapshotDateTime = '') {
  const cleanDate = String(dateStr || '').trim().slice(0, 10);
  const timeFromSnap = String(snapshotDateTime || '').match(/\d{2}:\d{2}:\d{2}/)?.[0];
  const now = new Date();
  const fallbackTime = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join(':');
  const timePart = timeFromSnap || fallbackTime;

  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return `${cleanDate} ${timePart}`;
  }
  if (snapshotDateTime && /^\d{4}-\d{2}-\d{2}/.test(snapshotDateTime)) {
    return snapshotDateTime;
  }
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `${today} ${timePart}`;
}

export function extractLivewirePageMeta(html = '', preferredNameFragment = '') {
  const csrfMatch = html.match(/name="csrf-token"\s+content="([^"]+)"/);
  const csrfToken = csrfMatch ? csrfMatch[1] : '';

  const minDateMatch = html.match(/x-ref="minDate"[^>]*value="([^"]+)"/);
  const maxDateMatch = html.match(/x-ref="maxDate"[^>]*value="([^"]+)"/);

  const snapMatches = [...html.matchAll(/wire:snapshot="([^"]+)"/g)];
  let chosenRaw = null;
  let chosenObj = null;

  for (const m of snapMatches) {
    const raw = decodeHtmlEntities(m[1]);
    try {
      const obj = JSON.parse(raw);
      const name = obj?.memo?.name || '';
      if (preferredNameFragment && name.includes(preferredNameFragment)) {
        chosenRaw = raw;
        chosenObj = obj;
        break;
      }
      if (!chosenRaw && !name.includes('notifications')) {
        chosenRaw = raw;
        chosenObj = obj;
      }
    } catch {
      // Ignore malformed snapshot block
    }
  }

  return {
    csrfToken,
    snapshot: chosenRaw,
    snapshotObj: chosenObj,
    minDate: minDateMatch ? minDateMatch[1] : null,
    maxDate: maxDateMatch ? maxDateMatch[1] : null,
  };
}

function collectNotificationMessages(component) {
  const notifications = [];
  const dispatches = component?.effects?.dispatches || [];
  for (const d of dispatches) {
    if (d?.name === 'notificationsSent') {
      notifications.push({ source: 'dispatch', raw: d });
    }
  }
  try {
    const snapObj = typeof component?.snapshot === 'string' ? JSON.parse(component.snapshot) : component?.snapshot;
    const notifData = snapObj?.data?.notifications?.[0];
    if (notifData && typeof notifData === 'object') {
      for (const item of Object.values(notifData)) {
        const payload = Array.isArray(item) ? item[0] : item;
        if (payload && typeof payload === 'object') {
          notifications.push({
            title: payload.title || '',
            body: payload.body || '',
            status: payload.status || payload.color || '',
          });
        }
      }
    }
  } catch {
    // Ignore notification parse errors
  }
  return notifications;
}

export function parseLivewireUpdateResponse(rawBody, statusCode = 200) {
  if (statusCode < 200 || statusCode >= 300) {
    return {
      ok: false,
      statusCode,
      error: `Server APIIK mengembalikan HTTP ${statusCode}.`,
      errors: {},
      errorMessages: [`HTTP ${statusCode}`],
      notifications: [],
      hasDangerNotification: false,
    };
  }

  let json;
  try {
    json = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
  } catch {
    return {
      ok: false,
      statusCode,
      error: 'Respons server APIIK bukan JSON yang valid (kemungkinan sesi berakhir atau halaman dialihkan).',
      errors: {},
      errorMessages: [],
      notifications: [],
      hasDangerNotification: false,
    };
  }

  const components = Array.isArray(json?.components) ? json.components : [];
  const mainComp = components[0];
  if (!mainComp) {
    return {
      ok: false,
      statusCode,
      error: 'Respons Livewire APIIK tidak memuat komponen formulir.',
      errors: {},
      errorMessages: [],
      notifications: [],
      hasDangerNotification: false,
    };
  }

  let snapshotObj = null;
  try {
    snapshotObj = typeof mainComp.snapshot === 'string' ? JSON.parse(mainComp.snapshot) : mainComp.snapshot;
  } catch {
    snapshotObj = null;
  }

  const rawErrors = snapshotObj?.memo?.errors;
  const errors = rawErrors && typeof rawErrors === 'object' && !Array.isArray(rawErrors) ? rawErrors : {};
  const errorMessages = [];
  for (const [field, msgs] of Object.entries(errors)) {
    const list = Array.isArray(msgs) ? msgs : [msgs];
    for (const msg of list) {
      if (msg) errorMessages.push(`${field}: ${msg}`);
    }
  }

  const notifications = [];
  for (const c of components) {
    notifications.push(...collectNotificationMessages(c));
  }

  const dangerNotifs = notifications.filter(
    n => n.status === 'danger' || n.status === 'error'
  );
  const successNotifs = notifications.filter(
    n => n.status === 'success' || /berhasil|disimpan|tersimpan|dibuat/i.test(`${n.title || ''} ${n.body || ''}`)
  );

  const redirect = mainComp?.effects?.redirect || null;
  const html = mainComp?.effects?.html || '';

  return {
    ok: errorMessages.length === 0 && dangerNotifs.length === 0,
    statusCode,
    snapshot: mainComp.snapshot,
    snapshotObj,
    redirect,
    html,
    errors,
    errorMessages,
    notifications,
    hasDangerNotification: dangerNotifs.length > 0,
    dangerMessages: dangerNotifs.map(n => [n.title, n.body].filter(Boolean).join(' - ')).filter(Boolean),
    hasSuccessNotification: successNotifs.length > 0,
    successMessages: successNotifs.map(n => [n.title, n.body].filter(Boolean).join(' - ')).filter(Boolean),
  };
}

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const fullUrl = url.startsWith('http') ? url : new URL(url, APIIK_BASE_URL).href;
    const u = new URL(fullUrl);
    const reqOptions = {
      hostname: u.hostname,
      port: u.port || 443,
      path: u.pathname + u.search,
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: options.timeout || 25000,
    };

    const req = https.request(reqOptions, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error('Koneksi ke portal APIIK BKK Bandung habis waktu (timeout).'));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

function updateCookies(oldCookies, setCookieHeader) {
  if (!setCookieHeader) return oldCookies;
  const map = new Map();
  if (oldCookies) {
    oldCookies.split(';').forEach(c => {
      const [k, ...v] = c.trim().split('=');
      if (k) map.set(k, v.join('='));
    });
  }
  const headers = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  headers.forEach(h => {
    const pair = h.split(';')[0].trim();
    const [k, ...v] = pair.split('=');
    if (k) map.set(k, v.join('='));
  });
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

export async function authenticateApiik(httpRequest = request) {
  const apiikLogin = (process.env.APIIK_LOGIN || '').trim();
  const apiikPassword = (process.env.APIIK_PASSWORD || '').trim();
  if (!apiikLogin || !apiikPassword) {
    throw new Error('Kredensial APIIK belum dikonfigurasi pada .env.local (APIIK_LOGIN & APIIK_PASSWORD).');
  }

  const res1 = await httpRequest(`${APIIK_BASE_URL}/`, {
    headers: { 'User-Agent': USER_AGENT }
  });
  let cookies = updateCookies('', res1.headers?.['set-cookie']);

  const resHome = await httpRequest(`${APIIK_BASE_URL}/home`, {
    headers: { Cookie: cookies, 'User-Agent': USER_AGENT }
  });
  cookies = updateCookies(cookies, resHome.headers?.['set-cookie']);

  const homeMeta = extractLivewirePageMeta(resHome.body);
  if (!homeMeta.snapshot) {
    throw new Error('Tidak dapat menemukan komponen login APIIK.');
  }

  const payloadAuth = {
    _token: homeMeta.csrfToken,
    components: [
      {
        snapshot: homeMeta.snapshot,
        updates: {
          'loginData.login': apiikLogin,
          'loginData.password': apiikPassword,
          'latitude': -6.958742,
          'longitude': 106.918231,
          'isGps': true
        },
        calls: [{ path: '', method: 'authenticate', params: [] }]
      }
    ]
  };

  const resAuth = await httpRequest(`${APIIK_BASE_URL}/livewire/update`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': homeMeta.csrfToken,
      'X-Livewire': 'true',
      'Cookie': cookies,
      'Origin': APIIK_BASE_URL,
      'Referer': `${APIIK_BASE_URL}/home`,
      'User-Agent': USER_AGENT
    },
    body: JSON.stringify(payloadAuth)
  });
  cookies = updateCookies(cookies, resAuth.headers?.['set-cookie']);

  const parsedAuth = parseLivewireUpdateResponse(resAuth.body, resAuth.statusCode);
  if (!parsedAuth.ok) {
    const detail = parsedAuth.errorMessages.join('; ') || parsedAuth.dangerMessages?.join('; ') || parsedAuth.error;
    throw new Error(`Login ke APIIK BKK gagal: ${detail}`);
  }

  return { cookies, csrfToken: homeMeta.csrfToken };
}

async function sendLivewireUpdate({ cookies, csrfToken, referer, snapshot, updates = {}, calls = [], httpRequest = request }) {
  const payload = {
    _token: csrfToken,
    components: [{ snapshot, updates, calls }]
  };

  const res = await httpRequest(`${APIIK_BASE_URL}/livewire/update`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': csrfToken,
      'X-Livewire': 'true',
      'Cookie': cookies,
      'Origin': APIIK_BASE_URL,
      'Referer': referer,
      'User-Agent': USER_AGENT
    },
    body: JSON.stringify(payload)
  });

  const nextCookies = updateCookies(cookies, res.headers?.['set-cookie']);
  const parsed = parseLivewireUpdateResponse(res.body, res.statusCode);
  return { cookies: nextCookies, parsed, raw: res };
}

// In-memory status tracker
let syncStatus = {
  isSyncing: false,
  lastSyncTime: null,
  lastSyncResult: null,
  lastPushTime: null,
  lastPushResult: null,
  error: null
};

async function waitForSyncIdle(maxWaitMs = 8000) {
  const start = Date.now();
  while (syncStatus.isSyncing && Date.now() - start < maxWaitMs) {
    await new Promise(r => setTimeout(r, 250));
  }
}

/**
 * Create one or multiple daily usage reports simultaneously on APIIK BKK Bandung
 * in a single Livewire/Filament form submission (matching APIIK's multi-select Jenis Vaksin).
 */
export async function createDailyReportsBatchInApiik(reports = [], deps = {}) {
  if (!Array.isArray(reports) || reports.length === 0) {
    return { ok: false, validationError: true, status: 400, error: 'Pilih minimal satu jenis vaksin untuk dilaporkan.' };
  }

  const httpRequest = deps.httpRequest || request;
  const authFn = deps.authenticateFn || (() => authenticateApiik(httpRequest));

  // Deduplicate by APIIK vaccine ID while keeping order
  const dedupedMap = new Map();
  for (const r of reports) {
    const vaccineInfo = mapVaccineToApiik(r.vaccine_id, r.vaccine_name);
    dedupedMap.set(vaccineInfo.apiikId, {
      report: r,
      vaccineInfo,
      vid: vaccineInfo.apiikId,
      nums: normalizeReportNumbers(r),
    });
  }
  const items = [...dedupedMap.values()];

  const session = deps.session || await authFn();
  let cookies = session.cookies;

  const createUrl = `${APIIK_BASE_URL}/laporan-penggunaan-icv/create`;
  const resPage = await httpRequest(createUrl, {
    headers: { Cookie: cookies, 'User-Agent': USER_AGENT }
  });
  cookies = updateCookies(cookies, resPage.headers?.['set-cookie']);

  if (resPage.statusCode !== 200) {
    return {
      ok: false,
      status: resPage.statusCode >= 400 ? resPage.statusCode : 502,
      error: `Halaman buat laporan APIIK tidak dapat dibuka (HTTP ${resPage.statusCode}).`
    };
  }

  const meta = extractLivewirePageMeta(resPage.body, 'create-laporan-penggunaan-icv');
  if (!meta.snapshot) {
    return {
      ok: false,
      status: 502,
      error: 'Komponen formulir buat laporan APIIK tidak ditemukan (kemungkinan sesi login berakhir).'
    };
  }

  const csrfToken = meta.csrfToken || session.csrfToken;
  const snapData = meta.snapshotObj?.data?.data?.[0] || {};
  const snapDateStr = String(snapData.tgl_pelaporan || '').slice(0, 10);
  const targetDateStr = String(items[0].report.date || snapDateStr).trim().slice(0, 10);

  // Check APIIK DatePicker restriction (minDate..maxDate) before submitting
  const minDateOnly = meta.minDate ? meta.minDate.slice(0, 10) : null;
  const maxDateOnly = meta.maxDate ? meta.maxDate.slice(0, 10) : null;
  if (targetDateStr && minDateOnly && maxDateOnly && (targetDateStr < minDateOnly || targetDateStr > maxDateOnly)) {
    return {
      ok: false,
      validationError: true,
      status: 422,
      error: `Web APIIK BKK hanya mengizinkan pembuatan laporan baru untuk tanggal hari ini (${minDateOnly}). Untuk tanggal sebelumnya (${targetDateStr}), gunakan tombol Ubah pada baris yang sudah ada di APIIK.`,
    };
  }

  // Step 1: Select all vaccine types at once (triggers dynamic per-vaccine fieldsets on Filament form)
  const step1Updates = {
    'data.jenis_vaksin': items.map(it => it.vid),
  };
  if (targetDateStr && targetDateStr !== snapDateStr) {
    step1Updates['data.tgl_pelaporan'] = buildApiikDateTime(targetDateStr, snapData.tgl_pelaporan);
  }

  const step1 = await sendLivewireUpdate({
    cookies,
    csrfToken,
    referer: createUrl,
    snapshot: meta.snapshot,
    updates: step1Updates,
    calls: [],
    httpRequest,
  });
  cookies = step1.cookies;
  if (!step1.parsed.ok || !step1.parsed.snapshot) {
    return {
      ok: false,
      validationError: step1.parsed.errorMessages.length > 0,
      status: step1.parsed.errorMessages.length > 0 ? 422 : 502,
      error: step1.parsed.errorMessages.join('; ') || step1.parsed.dangerMessages?.join('; ') || step1.parsed.error || 'Gagal memilih jenis vaksin pada form APIIK.',
      errors: step1.parsed.errors,
    };
  }

  // Step 2: Populate numeric quantities for all selected vaccines
  const step2Updates = {};
  for (const it of items) {
    step2Updates[`data.data.${it.vid}.jml_terbit_icv`] = String(it.nums.icv_issued);
    step2Updates[`data.data.${it.vid}.jml_guna_vaksin`] = String(it.nums.vaccine_used);
    step2Updates[`data.data.${it.vid}.sisa_icv`] = String(it.nums.icv_remaining);
    step2Updates[`data.data.${it.vid}.sisa_vaksin`] = String(it.nums.vaccine_remaining);
  }

  const step2 = await sendLivewireUpdate({
    cookies,
    csrfToken,
    referer: createUrl,
    snapshot: step1.parsed.snapshot,
    updates: step2Updates,
    calls: [],
    httpRequest,
  });
  cookies = step2.cookies;
  if (!step2.parsed.ok || !step2.parsed.snapshot) {
    return {
      ok: false,
      validationError: step2.parsed.errorMessages.length > 0,
      status: step2.parsed.errorMessages.length > 0 ? 422 : 502,
      error: step2.parsed.errorMessages.join('; ') || step2.parsed.dangerMessages?.join('; ') || step2.parsed.error || 'Gagal mengisi angka penggunaan vaksin pada form APIIK.',
      errors: step2.parsed.errors,
    };
  }

  // Step 3: Populate keterangan for each vaccine when provided or when terbit != guna, and call Filament `create`
  const step3Updates = {};
  for (const it of items) {
    if (it.nums.notes || it.nums.icv_issued !== it.nums.vaccine_used) {
      step3Updates[`data.data.${it.vid}.keterangan`] = it.nums.notes;
    }
  }

  const step3 = await sendLivewireUpdate({
    cookies,
    csrfToken,
    referer: createUrl,
    snapshot: step2.parsed.snapshot,
    updates: step3Updates,
    calls: [{ path: '', method: 'create', params: [] }],
    httpRequest,
  });

  if (!step3.parsed.ok) {
    const errMsg = step3.parsed.errorMessages.join('; ') || step3.parsed.dangerMessages?.join('; ') || step3.parsed.error || 'APIIK menolak pembuatan laporan baru.';
    return {
      ok: false,
      validationError: step3.parsed.errorMessages.length > 0 || step3.parsed.hasDangerNotification,
      status: (step3.parsed.errorMessages.length > 0 || step3.parsed.hasDangerNotification) ? 422 : 502,
      error: errMsg,
      errors: step3.parsed.errors,
    };
  }

  const redirectMatch = String(step3.parsed.redirect || '').match(/laporan-penggunaan-icv\/(\d+)/);
  const first = items[0];
  return {
    ok: true,
    action: 'created',
    online_id: items.length === 1 && redirectMatch ? redirectMatch[1] : null,
    redirect: step3.parsed.redirect,
    apiikVaccineId: first.vid,
    apiikVaccineIds: items.map(it => it.vid),
    canonicalVaccineName: first.vaccineInfo.canonicalName,
    canonicalVaccineNames: items.map(it => it.vaccineInfo.canonicalName),
    count: items.length,
    message: step3.parsed.successMessages?.[0] || `${items.length} laporan baru berhasil dibuat sekaligus di portal APIIK BKK Bandung.`,
  };
}

/**
 * Create a new daily usage report directly on APIIK BKK Bandung via Livewire/Filament.
 */
export async function createDailyReportInApiik(report, deps = {}) {
  return createDailyReportsBatchInApiik([report], deps);
}

/**
 * Update an existing daily usage report on APIIK BKK Bandung by its online_id.
 */
export async function updateDailyReportInApiik(onlineId, report, deps = {}) {
  const cleanOnlineId = String(onlineId || '').trim();
  if (!/^\d+$/.test(cleanOnlineId)) {
    return { ok: false, validationError: true, status: 400, error: 'ID laporan APIIK (online_id) tidak valid.' };
  }

  const httpRequest = deps.httpRequest || request;
  const authFn = deps.authenticateFn || (() => authenticateApiik(httpRequest));
  const nums = normalizeReportNumbers(report);

  const session = deps.session || await authFn();
  let cookies = session.cookies;

  const editUrl = `${APIIK_BASE_URL}/laporan-penggunaan-icv/${cleanOnlineId}/edit`;
  const resPage = await httpRequest(editUrl, {
    headers: { Cookie: cookies, 'User-Agent': USER_AGENT }
  });
  cookies = updateCookies(cookies, resPage.headers?.['set-cookie']);

  if (resPage.statusCode !== 200) {
    return {
      ok: false,
      status: resPage.statusCode >= 400 ? resPage.statusCode : 502,
      error: `Halaman ubah laporan APIIK #${cleanOnlineId} tidak ditemukan atau tidak dapat diakses (HTTP ${resPage.statusCode}).`
    };
  }

  const meta = extractLivewirePageMeta(resPage.body, 'edit-laporan-penggunaan-icv');
  if (!meta.snapshot) {
    return {
      ok: false,
      status: 502,
      error: `Komponen formulir ubah laporan APIIK #${cleanOnlineId} tidak ditemukan.`
    };
  }

  const csrfToken = meta.csrfToken || session.csrfToken;
  const snapData = meta.snapshotObj?.data?.data?.[0] || {};
  const fallbackVaccine = mapVaccineToApiik(report.vaccine_id, report.vaccine_name);
  const vid = String(snapData.id_jenis_vaksin || fallbackVaccine.apiikId);
  const existingNotes = snapData?.data?.[0]?.[vid]?.[0]?.keterangan ?? snapData?.keterangan ?? '';

  // Step 1: Update quantities (keep existing tgl_pelaporan untouched unless user explicitly changed date)
  const step1Updates = {
    [`data.data.${vid}.jml_terbit_icv`]: String(nums.icv_issued),
    [`data.data.${vid}.jml_guna_vaksin`]: String(nums.vaccine_used),
    [`data.data.${vid}.sisa_icv`]: String(nums.icv_remaining),
    [`data.data.${vid}.sisa_vaksin`]: String(nums.vaccine_remaining),
  };

  const step1 = await sendLivewireUpdate({
    cookies,
    csrfToken,
    referer: editUrl,
    snapshot: meta.snapshot,
    updates: step1Updates,
    calls: [],
    httpRequest,
  });
  cookies = step1.cookies;
  if (!step1.parsed.ok || !step1.parsed.snapshot) {
    return {
      ok: false,
      validationError: step1.parsed.errorMessages.length > 0,
      status: step1.parsed.errorMessages.length > 0 ? 422 : 502,
      error: step1.parsed.errorMessages.join('; ') || step1.parsed.dangerMessages?.join('; ') || step1.parsed.error || 'Gagal memperbarui nilai angka pada form ubah APIIK.',
      errors: step1.parsed.errors,
    };
  }

  // Step 2: Update keterangan when relevant and submit Filament `save`
  const step2Updates = {};
  if (nums.notes || existingNotes || nums.icv_issued !== nums.vaccine_used) {
    step2Updates[`data.data.${vid}.keterangan`] = nums.notes;
  }

  const step2 = await sendLivewireUpdate({
    cookies,
    csrfToken,
    referer: editUrl,
    snapshot: step1.parsed.snapshot,
    updates: step2Updates,
    calls: [{ path: '', method: 'save', params: [] }],
    httpRequest,
  });

  if (!step2.parsed.ok) {
    const errMsg = step2.parsed.errorMessages.join('; ') || step2.parsed.dangerMessages?.join('; ') || step2.parsed.error || 'APIIK menolak perubahan laporan.';
    return {
      ok: false,
      validationError: step2.parsed.errorMessages.length > 0 || step2.parsed.hasDangerNotification,
      status: (step2.parsed.errorMessages.length > 0 || step2.parsed.hasDangerNotification) ? 422 : 502,
      error: errMsg,
      errors: step2.parsed.errors,
    };
  }

  const canonical = mapVaccineToApiik(vid, report.vaccine_name);
  return {
    ok: true,
    action: 'updated',
    online_id: cleanOnlineId,
    redirect: step2.parsed.redirect,
    apiikVaccineId: vid,
    canonicalVaccineName: canonical.canonicalName,
    message: step2.parsed.successMessages?.[0] || `Laporan APIIK #${cleanOnlineId} berhasil diperbarui.`,
  };
}

/**
 * Push (create or update) a daily report from SIVAKSIN to APIIK BKK Bandung (2-way sync).
 */
export async function pushDailyReportToApiik(report, deps = {}) {
  try {
    const vaccineInfo = mapVaccineToApiik(report.vaccine_id, report.vaccine_name);
    let onlineId = extractOnlineId(report);

    // Prevent accidental duplicate rows on APIIK for the same date + vaccine
    if (!onlineId && !deps.skipLocalLookup && fs.existsSync(DB_PATH)) {
      try {
        const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
        const existing = (db.daily_usage_reports || []).find(r => {
          if (!r || r.date !== report.date) return false;
          const existingVac = mapVaccineToApiik(r.vaccine_id, r.vaccine_name);
          return existingVac.apiikId === vaccineInfo.apiikId && Boolean(extractOnlineId(r));
        });
        if (existing) {
          onlineId = extractOnlineId(existing);
        }
      } catch {
        // Non-fatal DB read error
      }
    }

    console.log(`[APIIK Push] ${onlineId ? `Updating APIIK #${onlineId}` : 'Creating new APIIK report'} (${report.date} / ${vaccineInfo.canonicalName})...`);

    const pushResult = onlineId
      ? await updateDailyReportInApiik(onlineId, report, deps)
      : await createDailyReportInApiik(report, deps);

    syncStatus.lastPushTime = new Date().toISOString();
    syncStatus.lastPushResult = pushResult.ok
      ? { ok: true, action: pushResult.action, online_id: pushResult.online_id, date: report.date, vaccine: vaccineInfo.canonicalName }
      : { ok: false, error: pushResult.error, date: report.date, vaccine: vaccineInfo.canonicalName };

    if (!pushResult.ok) {
      console.warn('[APIIK Push] Failed:', pushResult.error);
      return pushResult;
    }

    // Immediately pull fresh records from APIIK so online_id, updated_at, and stock stay 100% identical
    if (!deps.skipPostSync) {
      await waitForSyncIdle(8000);
      await syncFromApiik(false);
    }

    console.log(`[APIIK Push] Success (${pushResult.action})!`);
    return pushResult;
  } catch (err) {
    console.error('[APIIK Push] Error:', err.message);
    syncStatus.lastPushTime = new Date().toISOString();
    syncStatus.lastPushResult = { ok: false, error: err.message };
    return {
      ok: false,
      status: 502,
      error: err.message || 'Gagal menghubungi portal APIIK BKK Bandung.',
    };
  }
}

/**
 * Push multiple daily reports at once (creating new ones in a single multi-vaccine APIIK form submission
 * and updating any that already exist on APIIK), sharing a single authenticated session.
 */
export async function pushDailyReportsBatchToApiik(reports = [], deps = {}) {
  try {
    if (!Array.isArray(reports) || reports.length === 0) {
      return { ok: false, validationError: true, status: 400, error: 'Pilih minimal satu jenis vaksin.' };
    }

    const httpRequest = deps.httpRequest || request;
    const authFn = deps.authenticateFn || (() => authenticateApiik(httpRequest));

    let localReports = [];
    if (!deps.skipLocalLookup && fs.existsSync(DB_PATH)) {
      try {
        const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
        localReports = db.daily_usage_reports || [];
      } catch {
        localReports = [];
      }
    }

    const toCreate = [];
    const toUpdate = [];

    for (const report of reports) {
      const vaccineInfo = mapVaccineToApiik(report.vaccine_id, report.vaccine_name);
      let onlineId = extractOnlineId(report);
      if (!onlineId && localReports.length > 0) {
        const existing = localReports.find(r => {
          if (!r || r.date !== report.date) return false;
          return mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId === vaccineInfo.apiikId && Boolean(extractOnlineId(r));
        });
        if (existing) onlineId = extractOnlineId(existing);
      }

      if (onlineId) {
        toUpdate.push({ onlineId, report, vaccineInfo });
      } else {
        toCreate.push(report);
      }
    }

    console.log(`[APIIK Batch Push] Creating ${toCreate.length}, updating ${toUpdate.length} report(s)...`);

    const session = deps.session || await authFn();
    let createdCount = 0;
    let updatedCount = 0;
    const itemResults = [];

    if (toCreate.length > 0) {
      const createRes = await createDailyReportsBatchInApiik(toCreate, { ...deps, httpRequest, session });
      if (!createRes.ok) {
        syncStatus.lastPushTime = new Date().toISOString();
        syncStatus.lastPushResult = { ok: false, error: createRes.error };
        return createRes;
      }
      createdCount = createRes.count || toCreate.length;
      itemResults.push({
        action: 'created',
        count: createdCount,
        online_id: createRes.online_id || null,
        vaccines: createRes.canonicalVaccineNames || [],
      });
    }

    for (const item of toUpdate) {
      const updRes = await updateDailyReportInApiik(item.onlineId, item.report, { ...deps, httpRequest, session });
      if (!updRes.ok) {
        syncStatus.lastPushTime = new Date().toISOString();
        syncStatus.lastPushResult = { ok: false, error: updRes.error, vaccine: item.vaccineInfo.canonicalName };
        return {
          ...updRes,
          error: `[${item.vaccineInfo.canonicalName}] ${updRes.error}`,
        };
      }
      updatedCount++;
      itemResults.push({
        action: 'updated',
        online_id: item.onlineId,
        vaccine: item.vaccineInfo.canonicalName,
      });
    }

    syncStatus.lastPushTime = new Date().toISOString();
    syncStatus.lastPushResult = {
      ok: true,
      action: createdCount > 0 && updatedCount > 0 ? 'mixed' : (createdCount > 0 ? 'created' : 'updated'),
      createdCount,
      updatedCount,
      date: reports[0]?.date,
    };

    if (!deps.skipPostSync) {
      await waitForSyncIdle(8000);
      await syncFromApiik(false);
    }

    return {
      ok: true,
      action: createdCount > 0 && updatedCount > 0 ? 'mixed' : (createdCount > 0 ? 'created' : 'updated'),
      createdCount,
      updatedCount,
      items: itemResults,
    };
  } catch (err) {
    console.error('[APIIK Batch Push] Error:', err.message);
    syncStatus.lastPushTime = new Date().toISOString();
    syncStatus.lastPushResult = { ok: false, error: err.message };
    return {
      ok: false,
      status: 502,
      error: err.message || 'Gagal menghubungi portal APIIK BKK Bandung.',
    };
  }
}

/**
 * Synchronize daily reports from APIIK BKK Bandung (Pull: APIIK -> SIVAKSIN).
 * @param {boolean} fullSync If true, requests tableRecordsPerPage="all" to fetch all 1000+ entries. If false, fetches latest entries.
 */
export async function syncFromApiik(fullSync = false) {
  if (syncStatus.isSyncing) {
    return { ok: false, message: 'Sinkronisasi sedang berlangsung...', status: syncStatus };
  }

  syncStatus.isSyncing = true;
  syncStatus.error = null;

  try {
    console.log('[APIIK Sync] Starting sync from https://apiik.bkkbandung.net ...');

    // 1. Authenticate
    const session = await authenticateApiik();
    let cookies = session.cookies;
    const csrfToken = session.csrfToken;

    // 2. Load /laporan-penggunaan-icv
    const resReports = await request(`${APIIK_BASE_URL}/laporan-penggunaan-icv`, {
      headers: {
        Cookie: cookies,
        'User-Agent': USER_AGENT
      }
    });
    cookies = updateCookies(cookies, resReports.headers['set-cookie']);

    let htmlToParse = resReports.body;

    // If full sync requested, ask for tableRecordsPerPage = 'all'
    if (fullSync) {
      const repMeta = extractLivewirePageMeta(resReports.body, 'list-laporan-penggunaan-icvs');
      const repCsrf = repMeta.csrfToken || csrfToken;
      if (repMeta.snapshot) {
        const resAll = await sendLivewireUpdate({
          cookies,
          csrfToken: repCsrf,
          referer: `${APIIK_BASE_URL}/laporan-penggunaan-icv`,
          snapshot: repMeta.snapshot,
          updates: { tableRecordsPerPage: 'all' },
          calls: []
        });
        if (resAll.parsed.html) {
          htmlToParse = resAll.parsed.html;
        }
      }
    }

    // 3. Parse table rows
    const rows = [...htmlToParse.matchAll(/<tr[\s\S]*?<\/tr>/gi)];
    console.log(`[APIIK Sync] Found ${rows.length} rows in reports table HTML.`);

    const parsedReports = [];
    for (let i = 1; i < rows.length; i++) {
      const rowHtml = rows[i][0];
      const cells = [...rowHtml.matchAll(/<td[\s\S]*?<\/td>/gi)].map(m => {
        return m[0]
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      });

      if (cells.length < 8) continue;

      const idMatch = rowHtml.match(/value="(\d+)"/) || rowHtml.match(/laporan-penggunaan-icv\/(\d+)\/edit/);
      const recId = idMatch ? idMatch[1] : `rep_${i}`;

      const rawDate = cells[1];
      const rawUpdatedAt = cells[2];
      const clinic = cells[3] || 'RSUD AL-MULK';
      const vaccineName = cells[4];
      const icvIssued = parseInt(cells[5] || '0', 10) || 0;
      const vaccineUsed = parseInt(cells[6] || '0', 10) || 0;
      const icvRemaining = parseInt(cells[7] || '0', 10) || 0;
      const vaccineRemaining = parseInt(cells[8] || '0', 10) || 0;

      let rawNotes = cells[9] || '';
      rawNotes = rawNotes.replace(/\b(Ubah|Lihat)\b/g, '').trim();

      const isoDate = parseIndoDate(rawDate);
      const isoUpdatedAt = parseIndoDateTime(rawUpdatedAt);
      const vacMeta = mapVaccineToApiik('', vaccineName);

      parsedReports.push({
        id: `rep_${recId}`,
        online_id: String(recId),
        date: isoDate,
        raw_date: rawDate,
        updated_at: isoUpdatedAt || isoDate,
        clinic: clinic,
        vaccine_id: vacMeta.localId,
        vaccine_name: vaccineName,
        icv_issued: icvIssued,
        vaccine_used: vaccineUsed,
        icv_remaining: icvRemaining,
        vaccine_remaining: vaccineRemaining,
        notes: rawNotes,
        apiik_synced: true,
        apiik_synced_at: new Date().toISOString(),
        apiik_sync_error: null,
      });
    }

    // 4. Merge with existing Database
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    db.daily_usage_reports = db.daily_usage_reports || [];

    let newCount = 0;
    let updatedCount = 0;

    for (const r of parsedReports) {
      const existingIdx = db.daily_usage_reports.findIndex(x =>
        (x.online_id && String(x.online_id) === String(r.online_id)) ||
        (x.date === r.date && mapVaccineToApiik(x.vaccine_id, x.vaccine_name).apiikId === mapVaccineToApiik(r.vaccine_id, r.vaccine_name).apiikId)
      );
      if (existingIdx === -1) {
        db.daily_usage_reports.unshift(r);
        newCount++;
      } else {
        db.daily_usage_reports[existingIdx] = {
          ...db.daily_usage_reports[existingIdx],
          ...r
        };
        updatedCount++;
      }
    }

    // Sort by date & updated_at descending
    db.daily_usage_reports.sort((a, b) => {
      if (b.date !== a.date) return (b.date || '').localeCompare(a.date || '');
      return (b.updated_at || '').localeCompare(a.updated_at || '');
    });

    // Update stocks according to the newest date per vaccine
    const latestMeningitis = db.daily_usage_reports.find(r => r.vaccine_id === 'v1');
    const latestPolio = db.daily_usage_reports.find(r => r.vaccine_id === 'v2');
    const latestFlu = db.daily_usage_reports.find(r => r.vaccine_id === 'v3');

    if (latestMeningitis && db.vaccines) {
      const v1 = db.vaccines.find(v => v.id === 'v1');
      if (v1 && latestMeningitis.vaccine_remaining !== undefined) v1.stock = latestMeningitis.vaccine_remaining;
    }
    if (latestPolio && db.vaccines) {
      const v2 = db.vaccines.find(v => v.id === 'v2');
      if (v2 && latestPolio.vaccine_remaining !== undefined) v2.stock = latestPolio.vaccine_remaining;
    }
    if (latestFlu && db.vaccines) {
      const v3 = db.vaccines.find(v => v.id === 'v3');
      if (v3 && latestFlu.vaccine_remaining !== undefined) v3.stock = latestFlu.vaccine_remaining;
    }
    if (!db.app_settings) db.app_settings = {};
    if (latestMeningitis && latestMeningitis.icv_remaining !== undefined) {
      db.app_settings.eicv_stock = latestMeningitis.icv_remaining;
    }

    // Save DB
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');

    syncStatus.lastSyncTime = new Date().toISOString();
    syncStatus.lastSyncResult = {
      total: db.daily_usage_reports.length,
      newCount,
      updatedCount,
      latestDate: db.daily_usage_reports[0]?.date
    };

    console.log(`[APIIK Sync] Done! Total reports: ${db.daily_usage_reports.length} (New: ${newCount}, Updated: ${updatedCount})`);

    return {
      ok: true,
      result: syncStatus.lastSyncResult,
      lastSyncTime: syncStatus.lastSyncTime
    };

  } catch (err) {
    console.error('[APIIK Sync] Error:', err.message);
    syncStatus.error = err.message;
    return { ok: false, error: err.message };
  } finally {
    syncStatus.isSyncing = false;
  }
}

export function getSyncStatus() {
  return syncStatus;
}

// Background auto-sync interval (default every 10 minutes)
let timerId = null;
export function startAutoSync(intervalMinutes = 10) {
  if (timerId) clearInterval(timerId);
  console.log(`[APIIK Sync] Auto-sync scheduled every ${intervalMinutes} minutes.`);
  timerId = setInterval(() => {
    console.log('[APIIK Sync] Running scheduled background sync...');
    syncFromApiik(false).catch(console.error);
  }, intervalMinutes * 60 * 1000);
  if (typeof timerId.unref === 'function') {
    timerId.unref();
  }
}
