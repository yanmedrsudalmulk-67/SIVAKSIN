import React from 'react';
import OfficialDocHeader from '../OfficialDocHeader';

interface PermohonanVaksinDocProps {
  booking: any;
  vaccinesList?: string;
  isPrintMode?: boolean;
}

export default function PermohonanVaksinDoc({
  booking,
  vaccinesList,
  isPrintMode = false
}: PermohonanVaksinDocProps) {
  const patient = booking?.patient || {};

  // Extract / format data
  const nama = patient.name || patient.fullName || '';
  const passport = patient.passport || patient.no_passport || '';
  const nik = patient.nik || '';
  const npwp = patient.npwp || '';
  const tempatLahir = patient.pob || patient.tempatLahir || patient.birthPlace || '';
  const tglLahir = patient.dob || patient.tanggalLahir || '';
  const jenisKelamin = patient.gender || patient.jenisKelamin || '';
  const alamat = patient.address || patient.alamat || '';
  const noTelp = patient.handphone || patient.no_hp || patient.phone || '';
  const email = patient.email || '';
  const negaraTujuan = patient.targetCountry || patient.negaraTujuan || '';
  const tglKeberangkatan = patient.departureDate || patient.tanggalKeberangkatan || '';
  const jenisVaksin =
    vaccinesList ||
    patient.selectedVaccineNames ||
    patient.selectedVaccine ||
    '';
  const namaTravel = patient.travelName || patient.namaTravel || '';
  const alamatTravel = patient.travelAddress || patient.alamatTravel || '';

  // Format date helper: DD / MM / YYYY
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr || dateStr === '-') return '........ / ........ / ........';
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

  const currentDateDisplay = () => {
    const today = new Date();
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `Sukabumi, ${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
  };

  const ttlDisplay = tempatLahir
    ? `${tempatLahir}, ${formatDateDisplay(tglLahir)}`
    : formatDateDisplay(tglLahir);

  const items: Array<{ no: string; label: string; value: string; extraLine?: string }> = [
    { no: '1.', label: 'Nama', value: nama },
    { no: '2.', label: 'Nomor Paspor', value: passport },
    { no: '3.', label: 'NIK', value: nik },
    { no: '4.', label: 'NPWP', value: npwp },
    { no: '5.', label: 'Tempat Tanggal Lahir', value: ttlDisplay },
    { no: '6.', label: 'Jenis Kelamin', value: jenisKelamin },
    { no: '7.', label: 'Alamat / No. Telp', value: alamat, extraLine: noTelp },
    { no: '8.', label: 'Alamat email', value: email },
    { no: '9.', label: 'Negara Tujuan', value: negaraTujuan },
    { no: '10.', label: 'Tanggal Keberangkatan', value: formatDateDisplay(tglKeberangkatan) },
    { no: '11.', label: 'Jenis Vaksinasi', value: jenisVaksin },
    { no: '12.', label: 'Nama Travel / Agen', value: namaTravel },
    { no: '13.', label: 'Alamat Travel / Agen', value: alamatTravel },
  ];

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
        <h3 className="font-bold text-[13.5px] tracking-wider uppercase text-black" style={{ color: '#000000' }}>
          FORMULIR
        </h3>
        <h2 className="font-bold text-[14px] tracking-wider uppercase text-black mt-0.5" style={{ color: '#000000' }}>
          PERMOHONAN VAKSINASI
        </h2>
      </div>

      {/* Kalimat Pembuka */}
      <p className="text-[12px] text-black mb-3" style={{ color: '#000000' }}>
        Saya yang bertanda tangan dibawah ini :
      </p>

      {/* 13 Butir Identitas sesuai format resmi */}
      <div className="space-y-1.5 text-[12px] leading-snug text-black" style={{ color: '#000000' }}>
        {items.map((item) => (
          <React.Fragment key={item.no}>
            <div className="grid grid-cols-12 gap-1 items-baseline">
              <div className="col-span-4 flex items-baseline pr-2">
                <span className="w-7 shrink-0">{item.no}</span>
                <span className="flex-1">{item.label}</span>
                <span className="shrink-0">:</span>
              </div>
              <div
                className="col-span-8 font-medium px-1 pt-0.5 pb-1 min-h-[22px] leading-snug"
                style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
              >
                {item.value || '\u00A0'}
              </div>
            </div>
            {item.extraLine !== undefined && (
              <div className="grid grid-cols-12 gap-1 items-baseline">
                <div className="col-span-4"></div>
                <div
                  className="col-span-8 font-medium px-1 pt-0.5 pb-1 min-h-[22px] leading-snug"
                  style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
                >
                  {item.extraLine || '\u00A0'}
                </div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* 3 Paragraf Pernyataan Resmi */}
      <div className="mt-6 space-y-3 text-[12px] text-justify leading-relaxed text-black" style={{ color: '#000000' }}>
        <p>
          Dengan ini memohon kepada (Klinik KKP, Klinik, atau Rumah Sakit){' '}
          <strong
            className="font-semibold px-0.5"
            style={{ borderBottom: '1px dotted #000000', paddingBottom: '1px', color: '#000000' }}
          >
            UOBK RSUD AL-MULK KOTA SUKABUMI
          </strong>{' '}
          agar dapat memberikan vaksinasi{' '}
          <strong
            className="font-semibold px-0.5"
            style={{ borderBottom: '1px dotted #000000', paddingBottom: '1px', color: '#000000' }}
          >
            {jenisVaksin || '........................................'}
          </strong>{' '}
          kepada saya.
        </p>

        <p>
          Dengan ini saya juga menyatakan bahwa semua informasi yang berhubungan dengan vaksinasi ini
          telah saya ketahui, termasuk efek sampingnya atau Kejadian Ikutan Pasca Vaksinasi.
        </p>

        <p>
          Demikianlah permohonan ini dibuat agar dapat dipergunakan sebagaimana mestinya.
        </p>
      </div>

      {/* Tanggal & Tanda Tangan Pemohon */}
      <div className="mt-8 flex justify-end text-[12px]" style={{ color: '#000000' }}>
        <div className="text-center w-64">
          <p className="mb-1">{currentDateDisplay()}</p>
          <p className="font-medium mb-16">Pemohon</p>
          <p className="font-semibold">( {nama || '........................................'} )</p>
        </div>
      </div>
    </div>
  );
}
