import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB decoded limit

function createGeminiClient() {
  const rawKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, '');
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Validates and parses a base64 data URL for KTP/Passport OCR.
 */
export function parseDocumentDataUrl(fileData) {
  if (typeof fileData !== 'string' || !fileData.startsWith('data:')) {
    return { ok: false, status: 400, error: 'Format file dokumen tidak valid.' };
  }

  const match = fileData.match(/^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    return { ok: false, status: 400, error: 'Data file dokumen harus dalam format base64 yang valid.' };
  }

  let mimeType = match[1].toLowerCase();
  if (mimeType === 'image/jpg') {
    mimeType = 'image/jpeg';
  }

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      status: 400,
      error: 'Format dokumen tidak didukung. Gunakan gambar JPG, PNG, WEBP, atau PDF.',
    };
  }

  const base64Data = match[2].replace(/\s+/g, '');
  const estimatedBytes = Math.floor((base64Data.length * 3) / 4);
  if (estimatedBytes <= 0 || estimatedBytes > MAX_FILE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'Ukuran file terlalu besar. Maksimal 8 MB per dokumen.',
    };
  }

  return { ok: true, mimeType, base64Data };
}

/**
 * Extracts structured patient identity fields from an Indonesian KTP or Passport image/PDF
 * using Gemini multimodal vision (gemini-4-hydrogen) on the server.
 */
export async function extractIdentityDocument({ docType, fileData }) {
  if (docType !== 'ktp' && docType !== 'passport') {
    return { ok: false, status: 400, error: 'Jenis dokumen harus "ktp" atau "passport".' };
  }

  const parsed = parseDocumentDataUrl(fileData);
  if (!parsed.ok) {
    return parsed;
  }

  const ai = createGeminiClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      error: 'Layanan pembacaan dokumen otomatis belum aktif (GEMINI_API_KEY belum terpasang di server). Silakan lanjut isi biodata secara manual.',
    };
  }

  const prompt =
    docType === 'ktp'
      ? [
          'Ekstrak data KTP Indonesia dari gambar/PDF ini ke JSON secara cepat dan presisi.',
          'Aturan akurasi KTP:',
          '1. nik: 16 digit angka. Verifikasi silang digit ke-7 s/d 12 NIK dengan Tanggal Lahir & Jenis Kelamin (digit 7-8 = tanggal lahir [ditambah 40 jika Perempuan], digit 9-10 = bulan lahir, digit 11-12 = 2 digit akhir tahun lahir). Koreksi huruf yang mirip angka (O->0, I/l->1, S->5, B->8).',
          '2. name: Nama lengkap sesuai KTP (huruf kapital rapi).',
          '3. pob: Tempat lahir (nama kota/kabupaten saja sebelum koma/tanggal pada baris Tempat/Tgl Lahir).',
          '4. dob: Tanggal lahir format YYYY-MM-DD (konversi dari DD-MM-YYYY pada KTP, cocokkan dengan NIK).',
          '5. gender: "Laki-laki" atau "Perempuan" (cocokkan juga dengan digit ke-7 NIK: >=40 adalah Perempuan).',
          '6. address: Gabungkan Alamat jalan/kampung, RT/RW, Kel/Desa, Kecamatan, dan Kota/Kabupaten (dari judul KTP) menjadi satu baris alamat lengkap yang rapi.',
          '7. occupation: Pekerjaan sesuai baris Pekerjaan di KTP.',
          '8. nationality: "INDONESIA" jika WNI.',
          '9. passport: "".',
          '10. isValidDocument: true jika minimal salah satu dari nama, NIK, atau alamat terbaca.',
          'Jika ada kolom yang buram/tidak terlihat, isi "" tanpa mengarang.',
        ].join('\n')
      : [
          'Ekstrak data halaman biodata Paspor dari gambar/PDF ini ke JSON secara cepat dan presisi.',
          'Aturan akurasi Paspor:',
          '1. name: Nama lengkap sesuai Paspor (gabungkan Given Names + Surname sesuai urutan lengkap yang tercetak di halaman biodata, cocokkan dengan baris MRZ P<... di bagian bawah, tanpa simbol "<").',
          '2. passport: Nomor Paspor (8-9 karakter huruf kapital & angka tanpa spasi, verifikasi dengan 9 karakter pertama baris ke-2 MRZ).',
          '3. pob: Tempat lahir sesuai Paspor.',
          '4. dob: Tanggal lahir format YYYY-MM-DD (konversi dari format DD MMM YYYY seperti 15 AUG 1988, verifikasi dengan YYMMDD pada baris ke-2 MRZ).',
          '5. gender: "Laki-laki" jika M/L/MALE, atau "Perempuan" jika F/P/FEMALE.',
          '6. nationality: "INDONESIA" jika IDN / INDONESIA / REPUBLIK INDONESIA.',
          '7. nik: 16 digit angka hanya jika tertulis eksplisit, selain itu "".',
          '8. address: "".',
          '9. occupation: "".',
          '10. isValidDocument: true jika minimal nama atau nomor paspor terbaca.',
          'Jika ada kolom yang tidak terlihat, isi "" tanpa mengarang.',
        ].join('\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      isValidDocument: {
        type: Type.BOOLEAN,
        description: 'True jika minimal ada data identitas yang terbaca.',
      },
      name: { type: Type.STRING },
      nik: { type: Type.STRING },
      passport: { type: Type.STRING },
      pob: { type: Type.STRING },
      dob: { type: Type.STRING },
      gender: { type: Type.STRING },
      address: { type: Type.STRING },
      occupation: { type: Type.STRING },
      nationality: { type: Type.STRING },
    },
    required: ['isValidDocument', 'name', 'nik', 'passport', 'pob', 'dob', 'gender', 'address', 'occupation', 'nationality'],
  };

  const contents = {
    parts: [
      {
        inlineData: {
          mimeType: parsed.mimeType,
          data: parsed.base64Data,
        },
      },
      { text: prompt },
    ],
  };

  // Urutan model: utamakan gemini-3.5-flash-lite (latensi ~2 detik & stabil),
  // dengan fallback ke gemini-3.8-flash, gemini-3.1-flash-lite, dan gemini-4-hydrogen.
  const modelPlan = [
    { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-3.8-flash', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ];

  let lastError = null;

  for (let i = 0; i < modelPlan.length; i++) {
    const { model, thinkingLevel } = modelPlan[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          temperature: 0,
          thinkingConfig: { thinkingLevel },
          responseMimeType: 'application/json',
          responseSchema,
          abortSignal: AbortSignal.timeout(15000),
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        lastError = new Error('EMPTY_RESPONSE');
        continue;
      }

      let extracted;
      try {
        const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        extracted = JSON.parse(cleanedJson);
      } catch {
        lastError = new Error('INVALID_JSON');
        continue;
      }

      const data = {
        name: typeof extracted.name === 'string' ? extracted.name.trim() : '',
        nik: typeof extracted.nik === 'string' ? extracted.nik.replace(/\D/g, '').slice(0, 16) : '',
        passport: typeof extracted.passport === 'string' ? extracted.passport.replace(/[^A-Za-z0-9]/g, '').toUpperCase() : '',
        pob: typeof extracted.pob === 'string' ? extracted.pob.trim() : '',
        dob: typeof extracted.dob === 'string' ? extracted.dob.trim() : '',
        gender: typeof extracted.gender === 'string' ? extracted.gender.trim() : '',
        address: typeof extracted.address === 'string' ? extracted.address.trim() : '',
        occupation: typeof extracted.occupation === 'string' ? extracted.occupation.trim() : '',
        nationality: typeof extracted.nationality === 'string' ? extracted.nationality.trim().toUpperCase() : '',
      };

      const hasUsefulData = Boolean(
        data.name || data.nik || data.passport || data.dob || data.pob || data.address
      );

      if (!hasUsefulData && extracted.isValidDocument === false) {
        // Jika model pertama gagal menemukan teks sama sekali, coba model kedua sebelum menyerah
        if (i === 0) {
          continue;
        }
        return {
          ok: false,
          status: 422,
          error:
            docType === 'ktp'
              ? 'Foto belum terbaca sebagai KTP yang jelas. Anda tetap bisa lanjut mengisi biodata secara manual.'
              : 'Foto belum terbaca sebagai halaman biodata Paspor yang jelas. Anda tetap bisa lanjut mengisi biodata secara manual.',
        };
      }

      return {
        ok: true,
        status: 200,
        docType,
        data,
      };
    } catch (err) {
      lastError = err;
      const statusCode = Number(err?.status || err?.code) || 0;
      const rawMsg = typeof err?.message === 'string' ? err.message : '';
      console.warn(`[OCR] Model ${model} gagal (${statusCode || err?.name || 'ERR'}): ${rawMsg.slice(0, 200)}`);
      const isAuthErr =
        statusCode === 403 ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('API_KEY_INVALID') ||
        rawMsg.includes('API key not valid');
      if (isAuthErr) {
        break;
      }
      if (i < modelPlan.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (i + 1)));
      }
    }
  }

  const statusCode = Number(lastError?.status || lastError?.code) || 0;
  const rawMsg = typeof lastError?.message === 'string' ? lastError.message : '';
  const isPermissionError =
    statusCode === 403 ||
    rawMsg.includes('PERMISSION_DENIED') ||
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.includes('API key not valid');
  const isRateLimit = statusCode === 429 || rawMsg.includes('RESOURCE_EXHAUSTED');

  if (isRateLimit) {
    return {
      ok: false,
      status: 429,
      code: 'RATE_LIMITED',
      error: 'Batas permintaan pembacaan otomatis sedang penuh. Silakan klik Baca Ulang atau isi biodata manual.',
    };
  }
  if (isPermissionError) {
    return {
      ok: false,
      status: 403,
      code: 'PERMISSION_DENIED',
      error: 'Layanan pembacaan dokumen otomatis belum memiliki akses API aktif. Silakan lanjut isi biodata manual.',
    };
  }
  return {
    ok: false,
    status: 502,
    code: statusCode ? `UPSTREAM_${statusCode}` : 'UPSTREAM_ERROR',
    error: 'Gagal membaca dokumen otomatis saat ini. Silakan klik Baca Ulang atau lanjutkan pengisian manual.',
  };
}
