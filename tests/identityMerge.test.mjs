import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDobToIso,
  normalizeGender,
  normalizeNik,
  normalizePassportNumber,
  mergeIdentityIntoForm,
} from '../src/utils/identityMerge.ts';

const baseForm = () => ({
  name: '',
  nik: '',
  passport: '',
  pob: 'Sukabumi',
  dob: '',
  gender: 'Laki-laki',
  address: '',
  occupation: 'Wiraswasta / Karyawan',
  nationality: 'INDONESIA',
  handphone: '08123456789',
  departureDate: '2026-12-20',
  targetCountry: 'Arab Saudi',
});

test('formatDobToIso parses DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, and text months', () => {
  assert.equal(formatDobToIso('23-04-1989'), '1989-04-23');
  assert.equal(formatDobToIso('03/01/1970'), '1970-01-03');
  assert.equal(formatDobToIso('1995-08-17'), '1995-08-17');
  assert.equal(formatDobToIso('17 AGUSTUS 1995'), '1995-08-17');
  assert.equal(formatDobToIso('05 MAY 1982'), '1982-05-05');
  assert.equal(formatDobToIso('invalid-date'), '');
});

test('normalizeGender, normalizeNik, and normalizePassportNumber sanitize values cleanly', () => {
  assert.equal(normalizeGender('LAKI-LAKI'), 'Laki-laki');
  assert.equal(normalizeGender('M'), 'Laki-laki');
  assert.equal(normalizeGender('PEREMPUAN'), 'Perempuan');
  assert.equal(normalizeGender('F'), 'Perempuan');
  assert.equal(normalizeNik('3272 0101 0190 0001'), '3272010101900001');
  assert.equal(normalizePassportNumber(' x 200-1404 '), 'X2001404');
});

test('KTP-only upload populates patient fields and leaves non-document fields untouched', () => {
  const res = mergeIdentityIntoForm(
    baseForm(),
    {
      name: 'MUHAMMAD RUSDI',
      nik: '3272010301700001',
      pob: 'BONE',
      dob: '03-01-1970',
      gender: 'LAKI-LAKI',
      address: 'PCP II JL SAKURA NO 04 RT 004/009, BABAKAN, CIBEUREUM, KOTA SUKABUMI',
      occupation: 'WIRASWASTA',
      nationality: 'WNI',
    },
    null
  );

  assert.equal(res.updatedForm.name, 'MUHAMMAD RUSDI');
  assert.equal(res.updatedForm.nik, '3272010301700001');
  assert.equal(res.updatedForm.pob, 'BONE');
  assert.equal(res.updatedForm.dob, '1970-01-03');
  assert.equal(res.updatedForm.gender, 'Laki-laki');
  assert.equal(res.updatedForm.occupation, 'WIRASWASTA');
  assert.equal(res.updatedForm.nationality, 'INDONESIA');
  assert.equal(res.autoFilledSources.name, 'ktp');
  // Non-document fields preserved
  assert.equal(res.updatedForm.handphone, '08123456789');
  assert.equal(res.updatedForm.departureDate, '2026-12-20');
  assert.equal(res.updatedForm.targetCountry, 'Arab Saudi');
});

test('KTP uploaded first then Passport uploaded upgrades name to Passport while keeping KTP NIK and address', () => {
  const ktpData = {
    name: 'MUHAMMAD RUSDI',
    nik: '3272010301700001',
    pob: 'BONE',
    dob: '03-01-1970',
    gender: 'LAKI-LAKI',
    address: 'JL SAKURA NO 04, KOTA SUKABUMI',
    occupation: 'KARYAWAN SWASTA',
    nationality: 'WNI',
  };

  const passData = {
    name: 'MUHAMMAD RUSDI BIN ABDULLAH',
    passport: 'X2001404',
    dob: '1970-01-03',
    gender: 'M',
    nationality: 'IDN',
  };

  const step1 = mergeIdentityIntoForm(baseForm(), ktpData, null);
  assert.equal(step1.updatedForm.name, 'MUHAMMAD RUSDI');

  const step2 = mergeIdentityIntoForm(
    step1.updatedForm,
    ktpData,
    passData,
    new Set(),
    step1.autoFilledSources
  );

  assert.equal(step2.updatedForm.name, 'MUHAMMAD RUSDI BIN ABDULLAH');
  assert.equal(step2.autoFilledSources.name, 'passport');
  assert.equal(step2.updatedForm.passport, 'X2001404');
  assert.equal(step2.updatedForm.nik, '3272010301700001');
  assert.equal(step2.updatedForm.address, 'JL SAKURA NO 04, KOTA SUKABUMI');
  assert.equal(step2.updatedForm.occupation, 'KARYAWAN SWASTA');
});

test('Passport uploaded first then KTP uploaded keeps Passport name priority', () => {
  const passData = {
    name: 'SITI AMINAH BINTI HASAN',
    passport: 'C9912345',
    dob: '1988-11-12',
    gender: 'F',
    nationality: 'INDONESIA',
  };
  const ktpData = {
    name: 'SITI AMINAH',
    nik: '3272025211880003',
    pob: 'SUKABUMI',
    dob: '12-11-1988',
    gender: 'PEREMPUAN',
    address: 'JL PELABUHAN II KM 6, SUKABUMI',
    occupation: 'IBU RUMAH TANGGA',
  };

  const step1 = mergeIdentityIntoForm(baseForm(), null, passData);
  assert.equal(step1.updatedForm.name, 'SITI AMINAH BINTI HASAN');

  const step2 = mergeIdentityIntoForm(
    step1.updatedForm,
    ktpData,
    passData,
    new Set(),
    step1.autoFilledSources
  );

  assert.equal(step2.updatedForm.name, 'SITI AMINAH BINTI HASAN');
  assert.equal(step2.autoFilledSources.name, 'passport');
  assert.equal(step2.updatedForm.nik, '3272025211880003');
  assert.equal(step2.updatedForm.passport, 'C9912345');
  assert.equal(step2.updatedForm.gender, 'Perempuan');
  assert.equal(step2.updatedForm.address, 'JL PELABUHAN II KM 6, SUKABUMI');
});

test('Manually edited fields are never overwritten by subsequent OCR extraction', () => {
  const form = { ...baseForm(), name: 'Nama Edit Manual' };
  const res = mergeIdentityIntoForm(
    form,
    { name: 'NAMA DARI KTP', nik: '3272010101900001' },
    null,
    new Set(['name'])
  );

  assert.equal(res.updatedForm.name, 'Nama Edit Manual');
  assert.equal(res.updatedForm.nik, '3272010101900001');
});

test('16-digit Indonesian NIK automatically derives fallback DOB and Gender when OCR DOB/Gender are blank', () => {
  // Female NIK: day = 52 (12 + 40), month = 11, year = 88 -> 1988-11-12, Perempuan
  const res = mergeIdentityIntoForm(
    baseForm(),
    { name: 'SITI AMINAH', nik: '3272025211880003', dob: '', gender: '' },
    null
  );
  assert.equal(res.updatedForm.dob, '1988-11-12');
  assert.equal(res.updatedForm.gender, 'Perempuan');
});
