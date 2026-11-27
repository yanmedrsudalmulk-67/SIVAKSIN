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

  const nama = patient.name || patient.fullName || '-';
  const passport = patient.passport || patient.no_passport || '-';
  const tempatLahir = patient.pob || patient.tempatLahir || patient.birthPlace || 'Sukabumi';
  const tglLahir = patient.dob || patient.tanggalLahir || '-';
  const jenisKelamin = patient.gender || patient.jenisKelamin || 'Laki-laki';
  const pekerjaan = patient.occupation || patient.pekerjaan || 'Pegawai / Wiraswasta';
  const alamat = patient.address || patient.alamat || '-';
  const noTelp = patient.handphone || patient.no_hp || patient.phone || '-';
  const jenisVaksin =
    vaccinesList ||
    patient.selectedVaccineNames ||
    patient.selectedVaccine ||
    'Meningitis / Vaksinasi Internasional';

  // Format TTL date: DD/MM/YYYY
  const formatTtlDate = (dateStr: string) => {
    if (!dateStr || dateStr === '-') return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  // Dokter Pemeriksa / Vaksinator terintegrasi
  const rawDoctor = booking?.doctor_name || booking?.patient?.doctor_name || booking?.doctor || booking?.doctorName || (booking?.doctor_code === 'D00179' || booking?.patient?.doctor_code === 'D00179' ? 'dr. Chrysman Andreria Hatulely' : 'dr. M. Arifin Ramadhani');
  const namaDokter = typeof rawDoctor === 'string' ? rawDoctor : rawDoctor?.nm_dokter || rawDoctor?.name || 'dr. M. Arifin Ramadhani';

  // Calculate age if dob available
  const calculateAge = (dobStr?: string) => {
    if (!dobStr || dobStr === '-') return '-';
    try {
      const birthDate = new Date(dobStr);
      if (isNaN(birthDate.getTime())) return '-';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age > 0 ? `${age} Tahun` : 'Dewasa';
    } catch {
      return '-';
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

  return (
    <div
      className={`print-document-f4 bg-white text-black font-sans mx-auto p-4 sm:p-8 md:p-[25mm] w-full max-w-[215mm] shadow-md border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none ${
        isPrintMode ? 'print-container' : ''
      }`}
      style={{ minHeight: '330mm', color: '#000000', backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }}
    >
      {/* Kop Surat Resmi */}
      <OfficialDocHeader fontFamily="Arial, Helvetica, sans-serif" />

      {/* Judul Formulir */}
      <div className="text-center my-4 sm:my-5">
        <h2 className="font-black text-[13px] sm:text-[15px] md:text-[15.5px] tracking-wider uppercase underline text-black leading-tight" style={{ color: '#000000' }}>
          FORMULIR PERSETUJUAN / IZIN* TINDAKAN VAKSINASI
        </h2>
      </div>

      {/* Bagian Pertama - Pihak yang menyatakan */}
      <div className="text-[11px] sm:text-[12px] leading-snug text-black space-y-2" style={{ color: '#000000' }}>
        <p>Saya yang bertanda tangan di bawah ini :</p>

        <div className="space-y-2.5 sm:space-y-1.5 pl-0 sm:pl-4">
          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-3 flex justify-between pr-2">
              <span>Nama</span>
              <span>:</span>
            </div>
            <div className="col-span-9 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {nama}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-3 flex justify-between pr-2">
              <span>Alamat</span>
              <span>:</span>
            </div>
            <div className="col-span-9 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {alamat}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-3 flex justify-between pr-2">
              <span>No. Telp</span>
              <span>:</span>
            </div>
            <div className="col-span-9 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {noTelp}
            </div>
          </div>
        </div>

        {/* Pernyataan persetujuan terhadap sasaran */}
        <div className="pt-2">
          <p className="leading-snug">
            Dengan ini menyatakan dengan sesungguhnya telah memberikan{' '}
            <strong className="tracking-wide">PERSETUJUAN / IZIN*</strong> untuk diberikan vaksinasi :
          </p>
          <div
            className="font-semibold px-2 py-1 mt-1 text-[12.5px] leading-snug bg-white text-black"
            style={{ backgroundColor: '#ffffff', color: '#000000', borderBottom: '1px dotted #000000' }}
          >
            {jenisVaksin}
          </div>
        </div>

        <div className="pt-2">
          <p className="font-semibold text-black" style={{ color: '#000000' }}>
            Terhadap diri saya sendiri / suami / istri / anak / ayah / ibu saya :
          </p>
        </div>

        {/* Identitas Pasien Penerima Vaksin */}
        <div className="space-y-1.5 pl-4 pt-1">
          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Nama</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {nama}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Umur</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {calculateAge(tglLahir)}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Nomor Paspor</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {passport}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Tempat tanggal lahir</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {tempatLahir}{formatTtlDate(tglLahir) ? `, ${formatTtlDate(tglLahir)}` : ''}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Jenis kelamin</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {jenisKelamin}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Pekerjaan</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {pekerjaan}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>Alamat</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {alamat}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-baseline">
            <div className="col-span-4 flex justify-between pr-2">
              <span>No. Telp</span>
              <span>:</span>
            </div>
            <div className="col-span-8 font-semibold px-1 py-0.5 min-h-[20px] leading-snug" style={{ borderBottom: '1px dotted #000000', color: '#000000' }}>
              {noTelp}
            </div>
          </div>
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

      {/* Area Tanda Tangan Sesuai Dokumen Asli: 3 Kolom Atas, 1 Kolom Bawah */}
      <div className="mt-3 grid grid-cols-3 gap-4 text-center text-[11.5px]" style={{ color: '#000000' }}>
        {/* Saksi I */}
        <div className="flex flex-col items-center">
          <p className="font-bold text-black mb-12 leading-tight">Saksi dari pihak pasien</p>
          <div className="w-36" style={{ borderBottom: '1px solid #000000' }}></div>
          <p className="mt-1">( ........................................ )</p>
        </div>

        {/* Dokter Vaksinator */}
        <div className="flex flex-col items-center">
          <p className="font-bold text-black mb-12 leading-tight">Dokter Vaksinator</p>
          <div className="w-36" style={{ borderBottom: '1px solid #000000' }}></div>
          <p className="mt-1 font-bold">( {namaDokter} )</p>
        </div>

        {/* Yang membuat Keterangan */}
        <div className="flex flex-col items-center">
          <p className="font-bold text-black mb-12 leading-tight">Yang membuat Keterangan</p>
          <div className="w-36" style={{ borderBottom: '1px solid #000000' }}></div>
          <p className="mt-1 font-bold">( {nama} )</p>
        </div>
      </div>

      {/* Saksi II (Pihak RS) di baris bawah */}
      <div className="mt-5 flex justify-start text-center text-[11.5px]" style={{ color: '#000000' }}>
        <div className="flex flex-col items-center w-1/3">
          <p className="font-bold text-black mb-12 leading-tight">Saksi dari pihak RS</p>
          <div className="w-36" style={{ borderBottom: '1px solid #000000' }}></div>
          <p className="mt-1">( ........................................ )</p>
        </div>
      </div>

      {/* Catatan Kaki Resmi */}
      <div className="mt-6 pt-2 text-[10px] italic space-y-0.5" style={{ borderTop: '1px solid #000000', color: '#000000' }}>
        <p>*) Ket : "PERSETUJUAN" buat orang dewasa, kata "IZIN" dicoret</p>
        <p className="pl-4">"IZIN" buat anak-anak, kata "PERSETUJUAN" dicoret</p>
      </div>
    </div>
  );
}
