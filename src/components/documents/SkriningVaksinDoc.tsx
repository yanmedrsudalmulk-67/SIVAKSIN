import React, { useState, useEffect } from 'react';
import OfficialDocHeader from '../OfficialDocHeader';

interface SkriningVaksinDocProps {
  booking: any;
  isPrintMode?: boolean;
  onUpdateScreening?: (screeningData: any) => void;
  canEdit?: boolean;
}

export const SCREENING_QUESTIONS = [
  'Apakah anda sedang sakit hari ini?',
  'Apakah anda memiliki alergi terhadap obat-obatan, makanan, komponen vaksin atau lateks?',
  'Apakah anda pernah mengalami reaksi alergi berat setelah menerima vaksinasi?',
  'Apakah anda memiliki penyakit kronis terkait jantung, paru-paru, asthma, ginjal, penyakit metabolik (diabetes), anemia atau penyakit kelainan darah?',
  'Apakah anda menderita kanker, leukemia, HIV/AIDS atau gangguan sistem daya tahan tubuh?',
  'Dalam 3 bulan terakhir, apakah anda mendapatkan pengobatan yang melemahkan daya tahan tubuh, seperti kortison, prednisone, steroid lainnya atau obat anti kanker, atau dalam terapi radiasi?',
  'Apakah anda pernah mengalami kejang atau gangguan sistem syaraf lainnya?',
  'Apakah anda menerima transfusi darah atau produk darah, atau mendapat terapi imun (gamma) globulin, atau obat antiviral dalam satu tahun terakhir?',
  'Apakah anda sedang hamil atau berencana untuk hamil dalam 1 bulan ke depan?',
  'Apakah anda mendapatkan vaksinasi dalam 4 minggu terakhir?',
  'Apakah anda membawa kartu vaksinasi?'
];

export default function SkriningVaksinDoc({
  booking,
  isPrintMode = false,
  onUpdateScreening,
  canEdit = true
}: SkriningVaksinDocProps) {
  const patient = booking?.patient || {};
  const nama = patient.name || patient.fullName || '';
  const tglLahir = patient.dob || patient.tanggalLahir || '';

  // Dokter Pemeriksa & Petugas terintegrasi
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
  const namaPetugas = booking?.vaccinator_name || patient.vaccinator_name || '';

  // Saved answers or empty by default (for manual doctor checkmark after print)
  const savedAnswers = patient.screeningAnswers || {};
  const [answers, setAnswers] = useState<Record<number, 'ya' | 'tidak' | 'tidak_tahu' | ''>>(() => {
    const initial: Record<number, 'ya' | 'tidak' | 'tidak_tahu' | ''> = {};
    SCREENING_QUESTIONS.forEach((_, idx) => {
      initial[idx] = savedAnswers[idx] || '';
    });
    return initial;
  });

  const [keterangan, setKeterangan] = useState<Record<number, string>>(
    () => patient.screeningNotes || {}
  );

  // Sinkronkan jawaban & catatan skrining saat ganti pasien atau setelah disimpan
  const savedAnswersJson = JSON.stringify(savedAnswers);
  const savedNotesJson = JSON.stringify(patient.screeningNotes || {});
  useEffect(() => {
    const parsedAnswers = JSON.parse(savedAnswersJson || '{}');
    const nextAnswers: Record<number, 'ya' | 'tidak' | 'tidak_tahu' | ''> = {};
    SCREENING_QUESTIONS.forEach((_, idx) => {
      nextAnswers[idx] = parsedAnswers[idx] || '';
    });
    setAnswers(nextAnswers);
    setKeterangan(JSON.parse(savedNotesJson || '{}'));
  }, [booking?.id, savedAnswersJson, savedNotesJson]);

  const handleAnswerChange = (idx: number, val: 'ya' | 'tidak' | 'tidak_tahu') => {
    if (!canEdit) return;
    const updated = { ...answers, [idx]: answers[idx] === val ? ('' as any) : val };
    setAnswers(updated);
    if (onUpdateScreening) {
      onUpdateScreening({
        screeningAnswers: updated,
        screeningNotes: keterangan,
      });
    }
  };

  const handleKeteranganChange = (idx: number, text: string) => {
    if (!canEdit) return;
    const updated = { ...keterangan, [idx]: text };
    setKeterangan(updated);
    if (onUpdateScreening) {
      onUpdateScreening({
        screeningAnswers: answers,
        screeningNotes: updated,
      });
    }
  };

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
    return `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
  };

  return (
    <div
      className={`print-document-f4 bg-white text-black mx-auto p-4 sm:p-8 md:p-[25mm] w-full max-w-[215mm] shadow-md border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none ${
        isPrintMode ? 'print-container' : ''
      }`}
      style={{ minHeight: '330mm', color: '#000000', backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }}
    >
      {/* Kop Surat Resmi */}
      <OfficialDocHeader fontFamily="Arial, Helvetica, sans-serif" />

      {/* Judul Formulir Skrining */}
      <div className="text-center my-5">
        <h3 className="font-bold text-[13.5px] tracking-wider uppercase text-black" style={{ color: '#000000' }}>
          FORMULIR
        </h3>
        <h2 className="font-bold text-[13.5px] sm:text-[14px] tracking-wide uppercase text-black mt-0.5" style={{ color: '#000000' }}>
          DAFTAR TILIK PENAPISAN KONTRAINDIKASI UNTUK VAKSINASI DEWASA
        </h2>
      </div>

      {/* Baris Identitas Pelaku Perjalanan (sesuai format resmi tanpa kotak luar) */}
      <div
        className="f4-skrining-identity-row my-4 text-[12px] flex flex-col sm:flex-row justify-between sm:items-baseline gap-3 bg-white text-black"
        style={{ backgroundColor: '#ffffff', color: '#000000' }}
      >
        <div className="flex items-baseline flex-1 gap-1.5">
          <span className="shrink-0" style={{ color: '#000000' }}>Nama Pelaku Perjalanan :</span>
          <span
            className="flex-1 font-semibold uppercase px-1 pt-0.5 pb-1 leading-snug"
            style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
          >
            {nama || '\u00A0'}
          </span>
        </div>
        <div className="flex items-baseline gap-1.5 shrink-0">
          <span className="shrink-0" style={{ color: '#000000' }}>Tgl Lahir :</span>
          <span
            className="font-semibold px-1.5 pt-0.5 pb-1 leading-snug min-w-[110px] text-center"
            style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
          >
            {formatDateDisplay(tglLahir)}
          </span>
        </div>
      </div>

      {/* Tabel 11 Pertanyaan Skrining (Putih bersih, garis hitam, sel ceklis kosong untuk diisi manual dokter) */}
      <div className="overflow-x-auto my-3">
        <table
          className="w-full min-w-[500px] border-collapse border border-black text-[11px] bg-white text-black"
          style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
        >
          <thead>
            <tr
              className="bg-white text-black font-bold text-center border-b border-black"
              style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
            >
              <th className="border border-black px-2 py-2 w-9 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>No</th>
              <th className="border border-black px-2.5 py-2 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Pertanyaan</th>
              <th className="border border-black px-1.5 py-2 w-12 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Ya</th>
              <th className="border border-black px-1.5 py-2 w-13 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Tidak</th>
              <th className="border border-black px-1.5 py-2 w-16 text-center align-middle leading-tight" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Tidak Tahu</th>
              <th className="border border-black px-2 py-2 w-28 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Keterangan</th>
            </tr>
          </thead>
          <tbody style={{ backgroundColor: '#ffffff', color: '#000000' }}>
            {SCREENING_QUESTIONS.map((question, idx) => {
              const currentAns = answers[idx];
              return (
                <tr key={idx} className="border-b border-black bg-white" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>
                  <td className="border border-black px-1.5 py-2 text-center align-middle" style={{ borderColor: '#000000', color: '#000000' }}>{idx + 1}</td>
                  <td className="border border-black px-2.5 py-2 align-middle leading-snug" style={{ borderColor: '#000000', color: '#000000' }}>{question}</td>
                  <td
                    onClick={() => handleAnswerChange(idx, 'ya')}
                    className={`border border-black p-1 text-center align-middle font-bold text-[12px] select-none ${canEdit ? 'cursor-pointer' : ''}`}
                    style={{ borderColor: '#000000', color: '#000000', backgroundColor: '#ffffff' }}
                  >
                    {currentAns === 'ya' ? '✓' : ''}
                  </td>
                  <td
                    onClick={() => handleAnswerChange(idx, 'tidak')}
                    className={`border border-black p-1 text-center align-middle font-bold text-[12px] select-none ${canEdit ? 'cursor-pointer' : ''}`}
                    style={{ borderColor: '#000000', color: '#000000', backgroundColor: '#ffffff' }}
                  >
                    {currentAns === 'tidak' ? '✓' : ''}
                  </td>
                  <td
                    onClick={() => handleAnswerChange(idx, 'tidak_tahu')}
                    className={`border border-black p-1 text-center align-middle font-bold text-[12px] select-none ${canEdit ? 'cursor-pointer' : ''}`}
                    style={{ borderColor: '#000000', color: '#000000', backgroundColor: '#ffffff' }}
                  >
                    {currentAns === 'tidak_tahu' ? '✓' : ''}
                  </td>
                  <td className="border border-black p-1 text-center align-middle" style={{ borderColor: '#000000', color: '#000000' }}>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={keterangan[idx] || ''}
                      onChange={(e) => handleKeteranganChange(idx, e.target.value)}
                      placeholder=""
                      className="w-full text-[10.5px] px-1 py-0.5 bg-transparent outline-none text-center text-black"
                      style={{ color: '#000000', backgroundColor: 'transparent' }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bagian Bawah: Diisi oleh (Petugas) & Diverifikasi oleh (Dokter) persis format resmi */}
      <div className="mt-8 space-y-4 text-[12px] text-black" style={{ color: '#000000' }}>
        <div className="grid grid-cols-12 gap-2 items-baseline">
          <div className="col-span-4 flex justify-between pr-2">
            <span>Diisi oleh (Petugas)</span>
            <span>:</span>
          </div>
          <div
            className="col-span-4 font-medium px-1 pt-0.5 pb-1 min-h-[22px] leading-snug"
            style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
          >
            {namaPetugas || '\u00A0'}
          </div>
          <div className="col-span-4 flex items-baseline gap-1.5 pl-3">
            <span className="shrink-0">Tanggal :</span>
            <span
              className="flex-1 px-1 pt-0.5 pb-1 min-h-[22px] leading-snug"
              style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
            >
              {currentDateDisplay()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-2 items-baseline">
          <div className="col-span-4 flex justify-between pr-2">
            <span>Diverifikasi oleh (Dokter)</span>
            <span>:</span>
          </div>
          <div
            className="col-span-4 font-medium px-1 pt-0.5 pb-1 min-h-[22px] leading-snug"
            style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
          >
            {namaDokter}
          </div>
          <div className="col-span-4 flex items-baseline gap-1.5 pl-3">
            <span className="shrink-0">Tanggal :</span>
            <span
              className="flex-1 px-1 pt-0.5 pb-1 min-h-[22px] leading-snug"
              style={{ borderBottom: '1px dotted #000000', color: '#000000' }}
            >
              {currentDateDisplay()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
