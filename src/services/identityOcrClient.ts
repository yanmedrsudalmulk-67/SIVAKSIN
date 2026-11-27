import type { ExtractedIdentity, IdentityDocType } from '../utils/identityMerge';

export interface IdentityOcrResponse {
  ok: boolean;
  docType?: IdentityDocType;
  data?: ExtractedIdentity;
  error?: string;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file dokumen.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Optimizes an uploaded image (e.g. WhatsApp or smartphone camera photo) to a clean,
 * high-clarity JPEG data URL (max 1600px dimension) so upload and OCR complete rapidly.
 * Falls back to raw DataURL for PDFs or if canvas decoding is unavailable.
 */
export async function prepareDocumentDataUrl(file: File): Promise<string> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf') ||
    rawDataUrl.startsWith('data:application/pdf');

  if (isPdf || typeof document === 'undefined') {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (!width || !height) {
          resolve(rawDataUrl);
          return;
        }

        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
        // Use optimized JPEG if valid and smaller or if original MIME wasn't standard
        if (
          optimizedDataUrl.startsWith('data:image/jpeg;base64,') &&
          (optimizedDataUrl.length < rawDataUrl.length || !/^data:image\/(jpeg|png|webp);base64,/i.test(rawDataUrl))
        ) {
          resolve(optimizedDataUrl);
        } else {
          resolve(rawDataUrl);
        }
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export async function extractIdentityFromDocument(
  file: File,
  docType: IdentityDocType
): Promise<IdentityOcrResponse> {
  try {
    const fileData = await prepareDocumentDataUrl(file);

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetch('/api/ocr/identity', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            docType,
            fileData,
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (response.ok && payload.ok) {
          return {
            ok: true,
            docType: payload.docType || docType,
            data: payload.data || {},
          };
        }

        const isTransient = response.status >= 500 || response.status === 429;
        if (isTransient && attempt < 2) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }

        return {
          ok: false,
          error:
            payload.error ||
            'Gagal membaca dokumen otomatis. Silakan klik Baca Ulang atau isi biodata manual.',
        };
      } catch (err) {
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        throw err;
      }
    }

    return {
      ok: false,
      error: 'Gagal membaca dokumen otomatis. Silakan klik Baca Ulang atau isi biodata manual.',
    };
  } catch {
    return {
      ok: false,
      error: 'Koneksi ke layanan pembacaan dokumen terputus. Silakan klik Baca Ulang atau isi biodata manual.',
    };
  }
}
