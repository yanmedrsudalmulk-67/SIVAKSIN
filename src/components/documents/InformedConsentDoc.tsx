import React from 'react';
import OfficialDocHeader from '../OfficialDocHeader';

interface InformedConsentDocProps {
  booking: any;
  vaccinesList?: string;
  isPrintMode?: boolean;
}

export default function InformedConsentDoc({
  booking,
  vaccinesList,
  isPrintMode = false
}: InformedConsentDocProps) {
  const patient = booking?.patient || {};

  const nama = patient.name || patient.fullName || '';
  const passport = patient.passport || patient.no_passport || '';
  const tempatLahir = patient.pob || patient.tempatLahir || patient.birthPlace || '';
  const tglLahir = patient.dob || patient.tanggalLahir || '';
  const jenisKelamin = patient.gender || patient.jenisKelamin || '';
  const pekerjaan = patient.occupation || patient.pekerjaan || '';
  const alamat = patient.address || patient.alamat || '';
  const noTelp = patient.handphone || patient.no_hp || patient.phone || '';
  const jenisVaksin =
    vaccinesList ||
    patient.selectedVaccineNames ||
    patient.selectedVaccine ||
    '';

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr || dateStr === '-') return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day} / ${month} / ${year}`;
    } catch {
      return dateStr;
    }
  };

  // Dokter / Operator terintegrasi
  const rawDoctor =
    booking?.doctor_name ||
    booking?.patient?.doctor_name ||
    booking?.doctor ||
    booking?.doctorName ||
    (booking?.doctor_code === 'D00179' || booking?.patient?.doctor_code === 'D00179'
      ? 'dr. Chrysman Andreria Hatulely'
      : 'dr. M. Arifin Ramadhani');
  const namaDokter =
    typeof rawDoctor === 'string'
      ? rawDoctor
      : rawDoctor?.nm_dokter || rawDoctor?.name || 'dr. M. Arifin Ramadhani';

  const calculateAge = (dobStr?: string) => {
    if (!dobStr || dobStr === '-') return '';
    try {
      const birthDate = new Date(dobStr);
      if (isNaN(birthDate.getTime())) return '';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age > 0 ? `${age} Tahun` : 'Dewasa';
    } catch {
      return '';
    }
  };

  const currentDateDisplay = () => {
    const today = new Date();
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `Sukabumi, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
  };

  const ttlDisplay =
    tempatLahir && formatDateDisplay(tglLahir)
      ? `${tempatLahir}, ${formatDateDisplay(tglLahir)}`
      : tempatLahir || formatDateDisplay(tglLahir);

  return (
    <div
      className={`print-document-f4 bg-white text-black mx-auto p-4 sm:p-8 md:p-[25mm] w-full max-w-[215mm] shadow-md border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none ${
        isPrintMode ? 'print-container' : ''
      }`}
      style={{ minHeight: '330mm', color: '#000000', backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }}
    >
      {/* Kop Surat Resmi */}
      <OfficialDocHeader fontFamily="Arial, Helvetica, sans-serif" />

      {/* Judul Formulir */}
      <div className="text-center my-5">
        <h2
          className="font-bold text-[14px] tracking-wider uppercase underline text-black leading-tight"
          style={{ color: '#000000' }}
        >
          FORMULIR PERSETUJUAN / IZIN* TINDAKAN VAKSINASI
        </h2>
      </div>

      {/* Bagian Pertama - Pihak yang menyatakan */}
      <div className="text-[12px] leading-snug text-black space-y-2" style={{ color: '#000000' }}>
        <p>Saya yang bertanda tangan di bawah ini :</p>

        <div className="space-y-1.5 pl-6">
          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-3 flex justify-between pr-2">
              <span>Nama</span>
              <span>:</span>
            </div>
            <div
              className="col-span-9 font-medium px-1 pt-0.5 pb-1 min-h-[21px] leading-snug"
              style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
            >
              {nama || '\u00A0'}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-3 flex justify-between pr-2">
              <span>Alamat</span>
              <span>:</span>
            </div>
            <div
              className="col-span-9 font-medium px-1 pt-0.5 pb-1 min-h-[21px] leading-snug"
              style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
            >
              {alamat || '\u00A0'}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-3 flex justify-between pr-2">
              <span>No. Telp</span>
              <span>:</span>
            </div>
            <div
              className="col-span-9 font-medium px-1 pt-0.5 pb-1 min-h-[21px] leading-snug"
              style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
            >
              {noTelp || '\u00A0'}
            </div>
          </div>
        </div>

        {/* Pernyataan persetujuan terhadap sasaran (inline rapi sesuai format resmi) */}
        <div className="pt-2">
          <p className="leading-relaxed">
            Dengan ini menyatakan dengan sesungguhnya telah memberikan{' '}
            <strong>PERSETUJUAN / IZIN*</strong> untuk diberikan vaksinasi :{' '}
            <strong
              className="font-semibold px-1"
              style={{ borderBottom: '1px dotted #000000', paddingBottom: '1px', color: '#000000' }}
            >
              {jenisVaksin || '............................................................'}
            </strong>
          </p>
        </div>

        <div className="pt-1">
          <p style={{ color: '#000000' }}>
            Terhadap diri saya sendiri/suami/istri/anak/ayah/ibu saya :
          </p>
        </div>

        {/* Identitas Pasien Penerima Vaksin */}
        <div className="space-y-1.5 pl-6">
          {[
            { label: 'Nama', value: nama },
            { label: 'Umur', value: calculateAge(tglLahir) },
            { label: 'Nomor Paspor', value: passport },
            { label: 'Tempat tanggal lahir', value: ttlDisplay },
            { label: 'Jenis kelamin', value: jenisKelamin },
            { label: 'Pekerjaan', value: pekerjaan },
            { label: 'Alamat', value: alamat },
            { label: 'No. Telp', value: noTelp },
          ].map((row) => (
            <div key={row.label} className="grid grid-cols-12 gap-1 items-baseline">
              <div className="col-span-4 flex justify-between pr-2">
                <span>{row.label}</span>
                <span>:</span>
              </div>
              <div
                className="col-span-8 font-medium px-1 pt-0.5 pb-1 min-h-[21px] leading-snug"
                style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
              >
                {row.value || '\u00A0'}
              </div>
            </div>
          ))}
        </div>

        {/* Paragraf Penjelasan KIPI & Sukarela */}
        <div className="pt-3 space-y-2 text-[11.5px] text-justify leading-relaxed" style={{ color: '#000000' }}>
          <p>
            Yang tujuan, sifat dan perlunya tindakan vaksinasi tersebut di atas, serta risiko yang
            dapat ditimbulkan KIPI (Kejadian Ikutan Pasca Imunisasi) telah cukup dijelaskan dan telah
            saya mengerti semua.
          </p>
          <p>
            Demikian pernyataan persetujuan / izin ini saya buat dengan penuh kesadaran dan tanpa
            paksaan.
          </p>
        </div>
      </div>

      {/* Tanggal */}
      <div className="mt-4 flex justify-end">
        <p className="text-[11.5px]" style={{ color: '#000000' }}>{currentDateDisplay()}</p>
      </div>

      {/* Area Tanda Tangan: 3 Kolom Atas, 1 Kolom Bawah (sesuai format resmi) */}
      <div className="mt-3 grid grid-cols-3 gap-4 text-center text-[11.5px]" style={{ color: '#000000' }}>
        <div className="flex flex-col items-center">
          <p className="text-black mb-14 leading-tight">Saksi dari pihak pasien</p>
          <p>( ........................................ )</p>
        </div>

        <div className="flex flex-col items-center">
          <p className="text-black mb-14 leading-tight">Dokter / operator</p>
          <p className="font-semibold">( {namaDokter} )</p>
        </div>

        <div className="flex flex-col items-center">
          <p className="text-black mb-14 leading-tight">Yang membuat Keterangan</p>
          <p className="font-semibold">( {nama || '........................................'} )</p>
        </div>
      </div>

      {/* Saksi dari pihak RS di baris bawah */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[11.5px]" style={{ color: '#000000' }}>
        <div className="flex flex-col items-center">
          <p className="text-black mb-14 leading-tight">Saksi dari pihak RS</p>
          <p>( ........................................ )</p>
        </div>
      </div>

      {/* Catatan Kaki Resmi */}
      <div className="mt-6 pt-2 text-[10.5px] space-y-0.5" style={{ color: '#000000' }}>
        <p>*) Ket : &ldquo;PERSETUJUAN&rdquo; buat orang dewasa, kata &ldquo;IZIN&rdquo; dicoret</p>
        <p className="pl-11">&ldquo;IZIN&rdquo; buat anak-anak, kata &ldquo;PERSETUJUAN&rdquo; dicoret</p>
      </div>
    </div>
  );
}
