export type IdentityDocType = 'ktp' | 'passport';

export interface ExtractedIdentity {
  name?: string;
  nik?: string;
  passport?: string;
  pob?: string;
  dob?: string;
  gender?: string;
  address?: string;
  occupation?: string;
  nationality?: string;
}

export interface PatientIdentityFields {
  name: string;
  nik: string;
  passport: string;
  pob: string;
  dob: string;
  gender: string;
  address: string;
  occupation: string;
  nationality: string;
}

export type AutoFilledSourceMap = Partial<Record<keyof PatientIdentityFields, IdentityDocType>>;

const MONTH_MAP: Record<string, string> = {
  JAN: '01', JANUARI: '01', JANUARY: '01',
  FEB: '02', FEBRUARI: '02', FEBRUARY: '02',
  MAR: '03', MARET: '03', MARCH: '03',
  APR: '04', APRIL: '04',
  MEI: '05', MAY: '05',
  JUN: '06', JUNI: '06', JUNE: '06',
  JUL: '07', JULI: '07', JULY: '07',
  AGU: '08', AGUSTUS: '08', AUG: '08', AUGUST: '08',
  SEP: '09', SEPT: '09', SEPTEMBER: '09',
  OKT: '10', OKTOBER: '10', OCT: '10', OCTOBER: '10',
  NOV: '11', NOVEMBER: '11',
  DES: '12', DESEMBER: '12', DEC: '12', DECEMBER: '12',
};

/**
 * Normalizes date strings (YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, DD MMM YYYY) into ISO YYYY-MM-DD.
 */
export function formatDobToIso(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  // Already YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return isValidYmd(y, m, d) ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : '';
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    return isValidYmd(y, m, d) ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : '';
  }

  // DD MMM YYYY (e.g. 03 JAN 1970 or 17 AGUSTUS 1995)
  const textMonthMatch = cleaned.match(/^(\d{1,2})[\s-/]+([A-Za-z]+)[\s-/]+(\d{4})$/);
  if (textMonthMatch) {
    const [, d, monthWord, y] = textMonthMatch;
    const m = MONTH_MAP[monthWord.toUpperCase()];
    if (m && isValidYmd(y, m, d)) {
      return `${y}-${m}-${d.padStart(2, '0')}`;
    }
  }

  return '';
}

function isValidYmd(yStr: string, mStr: string, dStr: string): boolean {
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function normalizeGender(raw?: string): 'Laki-laki' | 'Perempuan' | '' {
  if (!raw || typeof raw !== 'string') return '';
  const upper = raw.trim().toUpperCase();
  if (!upper) return '';
  if (
    upper === 'L' ||
    upper === 'M' ||
    upper.includes('LAKI') ||
    upper.includes('MALE') ||
    upper.includes('PRIA')
  ) {
    return 'Laki-laki';
  }
  if (
    upper === 'P' ||
    upper === 'F' ||
    upper.includes('PEREMPUAN') ||
    upper.includes('FEMALE') ||
    upper.includes('WANITA')
  ) {
    return 'Perempuan';
  }
  return '';
}

export function normalizeNik(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(0, 16);
}

export function normalizePassportNumber(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20);
}

export function deriveDobAndGenderFromNik(nik: string): {
  dob: string;
  gender: 'Laki-laki' | 'Perempuan' | '';
} {
  const clean = normalizeNik(nik);
  if (clean.length !== 16) {
    return { dob: '', gender: '' };
  }
  const rawDay = Number(clean.slice(6, 8));
  const month = Number(clean.slice(8, 10));
  const yy = Number(clean.slice(10, 12));

  let day = rawDay;
  let gender: 'Laki-laki' | 'Perempuan' | '' = '';
  if (rawDay >= 41 && rawDay <= 71) {
    day = rawDay - 40;
    gender = 'Perempuan';
  } else if (rawDay >= 1 && rawDay <= 31) {
    gender = 'Laki-laki';
  } else {
    return { dob: '', gender: '' };
  }

  const currentTwoDigitYear = new Date().getFullYear() % 100;
  const year = yy <= currentTwoDigitYear ? 2000 + yy : 1900 + yy;
  const yStr = String(year);
  const mStr = String(month).padStart(2, '0');
  const dStr = String(day).padStart(2, '0');

  if (!isValidYmd(yStr, mStr, dStr)) {
    return { dob: '', gender };
  }
  return { dob: `${yStr}-${mStr}-${dStr}`, gender };
}

export function normalizeExtractedIdentity(raw: ExtractedIdentity): ExtractedIdentity {
  const cleanStr = (val?: string) => (typeof val === 'string' ? val.replace(/\s+/g, ' ').trim() : '');
  const nationalityRaw = cleanStr(raw.nationality).toUpperCase();
  const nationality = nationalityRaw === 'WNI' || nationalityRaw === 'IDN' ? 'INDONESIA' : nationalityRaw;

  const nik = normalizeNik(raw.nik);
  const nikDerived = deriveDobAndGenderFromNik(nik);
  const parsedDob = formatDobToIso(raw.dob) || nikDerived.dob;
  const parsedGender = normalizeGender(raw.gender) || nikDerived.gender;

  return {
    name: cleanStr(raw.name),
    nik,
    passport: normalizePassportNumber(raw.passport),
    pob: cleanStr(raw.pob),
    dob: parsedDob,
    gender: parsedGender,
    address: cleanStr(raw.address),
    occupation: cleanStr(raw.occupation),
    nationality,
  };
}

export interface MergeIdentityResult<T extends PatientIdentityFields> {
  updatedForm: T;
  autoFilledSources: AutoFilledSourceMap;
  appliedFields: Array<keyof PatientIdentityFields>;
}

/**
 * Merges extracted KTP and/or Passport identity data into the registration form:
 * - Name strictly prioritizes Passport when Passport data is present (for E-ICV accuracy).
 * - NIK, address, occupation come from KTP.
 * - Passport number comes from Passport.
 * - DOB, gender, nationality prefer Passport when available, falling back to KTP.
 * - POB prefers KTP (full Indonesian city name), falling back to Passport.
 * - Preserves manual edits made by the user and never touches non-document fields.
 */
export function mergeIdentityIntoForm<T extends PatientIdentityFields>(
  currentForm: T,
  extractedKtp: ExtractedIdentity | null,
  extractedPassport: ExtractedIdentity | null,
  manuallyEditedFields: ReadonlySet<string> = new Set(),
  previousSources: AutoFilledSourceMap = {}
): MergeIdentityResult<T> {
  const ktp = extractedKtp ? normalizeExtractedIdentity(extractedKtp) : null;
  const pass = extractedPassport ? normalizeExtractedIdentity(extractedPassport) : null;

  const updatedForm: T = { ...currentForm };
  const autoFilledSources: AutoFilledSourceMap = { ...previousSources };
  const appliedFields: Array<keyof PatientIdentityFields> = [];

  const applyField = (
    field: keyof PatientIdentityFields,
    candidate: { value?: string; source: IdentityDocType } | null
  ) => {
    if (!candidate || !candidate.value) return;
    if (manuallyEditedFields.has(field)) return;

    updatedForm[field] = candidate.value as T[keyof PatientIdentityFields];
    autoFilledSources[field] = candidate.source;
    appliedFields.push(field);
  };

  // Helper to pick first non-empty candidate in priority order
  const pickFirst = (
    ...candidates: Array<{ value?: string; source: IdentityDocType }>
  ): { value: string; source: IdentityDocType } | null => {
    for (const c of candidates) {
      if (c.value && c.value.trim().length > 0) {
        return { value: c.value.trim(), source: c.source };
      }
    }
    return null;
  };

  // 1. Name: STRICTLY prioritize Passport over KTP
  applyField(
    'name',
    pickFirst(
      { value: pass?.name, source: 'passport' },
      { value: ktp?.name, source: 'ktp' }
    )
  );

  // 2. NIK: KTP primary, fallback Passport if explicitly printed
  applyField(
    'nik',
    pickFirst(
      { value: ktp?.nik, source: 'ktp' },
      { value: pass?.nik, source: 'passport' }
    )
  );

  // 3. Passport Number: Passport only
  applyField(
    'passport',
    pickFirst({ value: pass?.passport, source: 'passport' })
  );

  // 4. Place of Birth: KTP primary (more complete Indonesian city), fallback Passport
  applyField(
    'pob',
    pickFirst(
      { value: ktp?.pob, source: 'ktp' },
      { value: pass?.pob, source: 'passport' }
    )
  );

  // 5. Date of Birth: Passport primary (MRZ-verified), fallback KTP
  applyField(
    'dob',
    pickFirst(
      { value: pass?.dob, source: 'passport' },
      { value: ktp?.dob, source: 'ktp' }
    )
  );

  // 6. Gender: Passport primary, fallback KTP
  applyField(
    'gender',
    pickFirst(
      { value: pass?.gender, source: 'passport' },
      { value: ktp?.gender, source: 'ktp' }
    )
  );

  // 7. Address: KTP primary
  applyField(
    'address',
    pickFirst(
      { value: ktp?.address, source: 'ktp' },
      { value: pass?.address, source: 'passport' }
    )
  );

  // 8. Occupation: KTP primary
  applyField(
    'occupation',
    pickFirst(
      { value: ktp?.occupation, source: 'ktp' },
      { value: pass?.occupation, source: 'passport' }
    )
  );

  // 9. Nationality: Passport primary, fallback KTP
  applyField(
    'nationality',
    pickFirst(
      { value: pass?.nationality, source: 'passport' },
      { value: ktp?.nationality, source: 'ktp' }
    )
  );

  return {
    updatedForm,
    autoFilledSources,
    appliedFields,
  };
}
