import React, { useState } from 'react';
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
  const nama = patient.name || patient.fullName || '-';
  const tglLahir = patient.dob || patient.tanggalLahir || '-';

  // Dokter Pemeriksa / Penanggung Jawab terintegrasi
  const rawDoctor = booking?.doctor_name || booking?.patient?.doctor_name || booking?.doctor || booking?.doctorName || (booking?.doctor_code === 'D00179' || booking?.patient?.doctor_code === 'D00179' ? 'dr. Chrysman Andreria Hatulely' : 'dr. M. Arifin Ramadhani');
  const namaDokter = typeof rawDoctor === 'string' ? rawDoctor : rawDoctor?.nm_dokter || rawDoctor?.name || 'dr. M. Arifin Ramadhani';

  // Saved answers or default (empty by default so doctor can fill manually after print)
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
  const [hasilStatus, setHasilStatus] = useState<'layak' | 'tunda' | 'tidak_layak' | ''>(
    () => patient.screeningResult || ''
  );
  const [petugasCatatan, setPetugasCatatan] = useState<string>(
    () => patient.doctorScreeningNote || ''
  );

  const handleAnswerChange = (idx: number, val: 'ya' | 'tidak' | 'tidak_tahu') => {
    if (!canEdit) return;
    const updated = { ...answers, [idx]: answers[idx] === val ? ('' as any) : val };
    setAnswers(updated);
    if (onUpdateScreening) {
      onUpdateScreening({
        screeningAnswers: updated,
        screeningNotes: keterangan,
        screeningResult: hasilStatus,
        doctorScreeningNote: petugasCatatan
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
        screeningResult: hasilStatus,
        doctorScreeningNote: petugasCatatan
      });
    }
  };

  const handleStatusChange = (status: 'layak' | 'tunda' | 'tidak_layak') => {
    if (!canEdit) return;
    const newStatus = hasilStatus === status ? ('' as any) : status;
    setHasilStatus(newStatus);
    if (onUpdateScreening) {
      onUpdateScreening({
        screeningAnswers: answers,
        screeningNotes: keterangan,
        screeningResult: newStatus,
        doctorScreeningNote: petugasCatatan
      });
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr || dateStr === '-') return '__ / __ / ____';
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
      className={`print-document-f4 bg-white text-black font-sans mx-auto p-4 sm:p-8 md:p-[25mm] w-full max-w-[215mm] shadow-md border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none ${
        isPrintMode ? 'print-container' : ''
      }`}
      style={{ minHeight: '330mm', color: '#000000', backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }}
    >
      {/* Official Header matching original scan */}
      <OfficialDocHeader fontFamily="Arial, Helvetica, sans-serif" />

      {/* Judul Formulir Skrining */}
      <div className="text-center my-4">
        <h3 className="font-bold text-[13.5px] tracking-widest uppercase underline text-black" style={{ color: '#000000' }}>
          FORMULIR
        </h3>
        <h2 className="font-black text-[13.5px] sm:text-[14.5px] tracking-wide uppercase text-black mt-0.5" style={{ color: '#000000' }}>
          DAFTAR TILIK PENAPISAN KONTRAINDIKASI UNTUK VAKSINASI DEWASA
        </h2>
      </div>

      {/* Bar Identitas Pasien (Putih bersih, tulisan hitam) */}
      <div
        className="border border-black px-4 py-2 my-3 text-[11px] sm:text-[12px] flex flex-col sm:flex-row justify-between sm:items-center gap-2 bg-white text-black font-sans"
        style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
      >
        <div>
          <span className="font-medium text-black" style={{ color: '#000000' }}>Nama Pelaku Perjalanan : </span>
          <strong className="font-bold text-black uppercase" style={{ color: '#000000' }}>{nama}</strong>
        </div>
        <div>
          <span className="font-medium text-black" style={{ color: '#000000' }}>Tgl Lahir : </span>
          <strong className="font-bold text-black font-mono" style={{ color: '#000000' }}>{formatDateDisplay(tglLahir)}</strong>
        </div>
      </div>

      {/* Tabel 11 Pertanyaan Skrining (Putih bersih tanpa warna abu) */}
      <div className="overflow-x-auto my-3">
        <table
          className="w-full min-w-[500px] border-collapse border border-black text-[10px] sm:text-[11px] font-sans bg-white text-black"
          style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
        >
          <thead>
            <tr
              className="bg-white text-black font-bold text-center border-b border-black"
              style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
            >
              <th className="border border-black px-2 py-2 w-8 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>No</th>
              <th className="border border-black px-2 py-2 text-left align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Pertanyaan</th>
              <th className="border border-black px-1.5 py-2 w-11 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Ya</th>
              <th className="border border-black px-1.5 py-2 w-12 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Tidak</th>
              <th className="border border-black px-1.5 py-2 w-16 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Tidak Tahu</th>
              <th className="border border-black px-2 py-2 w-28 text-center align-middle" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>Keterangan</th>
            </tr>
          </thead>
          <tbody style={{ backgroundColor: '#ffffff', color: '#000000' }}>
            {SCREENING_QUESTIONS.map((question, idx) => {
              const currentAns = answers[idx];
              return (
                <tr key={idx} className="border-b border-black bg-white" style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}>
                  <td className="border border-black px-1.5 py-1.5 text-center align-middle font-bold" style={{ borderColor: '#000000', color: '#000000' }}>{idx + 1}</td>
                  <td className="border border-black px-2 py-1.5 align-middle leading-snug" style={{ borderColor: '#000000', color: '#000000' }}>{question}</td>
                  <td className="border border-black p-1 text-center align-middle" style={{ borderColor: '#000000' }}>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => handleAnswerChange(idx, 'ya')}
                      className={`w-4 h-4 mx-auto border flex items-center justify-center font-bold text-[10px] cursor-pointer ${
                        currentAns === 'ya'
                          ? 'bg-black text-white border-black'
                          : 'border-black bg-white text-black'
                      }`}
                      style={{ borderColor: '#000000', backgroundColor: currentAns === 'ya' ? '#000000' : '#ffffff', color: currentAns === 'ya' ? '#ffffff' : '#000000' }}
                    >
                      {currentAns === 'ya' ? '✓' : ''}
                    </button>
                  </td>
                  <td className="border border-black p-1 text-center align-middle" style={{ borderColor: '#000000' }}>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => handleAnswerChange(idx, 'tidak')}
                      className={`w-4 h-4 mx-auto border flex items-center justify-center font-bold text-[10px] cursor-pointer ${
                        currentAns === 'tidak'
                          ? 'bg-black text-white border-black'
                          : 'border-black bg-white text-black'
                      }`}
                      style={{ borderColor: '#000000', backgroundColor: currentAns === 'tidak' ? '#000000' : '#ffffff', color: currentAns === 'tidak' ? '#ffffff' : '#000000' }}
                    >
                      {currentAns === 'tidak' ? '✓' : ''}
                    </button>
                  </td>
                  <td className="border border-black p-1 text-center align-middle" style={{ borderColor: '#000000' }}>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => handleAnswerChange(idx, 'tidak_tahu')}
                      className={`w-4 h-4 mx-auto border flex items-center justify-center font-bold text-[10px] cursor-pointer ${
                        currentAns === 'tidak_tahu'
                          ? 'bg-black text-white border-black'
                          : 'border-black bg-white text-black'
                      }`}
                      style={{ borderColor: '#000000', backgroundColor: currentAns === 'tidak_tahu' ? '#000000' : '#ffffff', color: currentAns === 'tidak_tahu' ? '#ffffff' : '#000000' }}
                    >
                      {currentAns === 'tidak_tahu' ? '✓' : ''}
                    </button>
                  </td>
                  <td className="border border-black p-1 text-center align-middle" style={{ borderColor: '#000000', color: '#000000' }}>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={keterangan[idx] || ''}
                      onChange={(e) => handleKeteranganChange(idx, e.target.value)}
                      placeholder=""
                      className="w-full text-[10px] px-1 py-0.5 bg-transparent outline-none text-center text-black"
                      style={{ color: '#000000', backgroundColor: 'transparent', borderBottom: '1px dotted #555555' }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bagian Hasil Keputusan Skrining Medis (Putih dengan tulisan hitam) */}
      <div
        className="border border-black p-3 my-3 text-[11px] font-sans bg-white text-black"
        style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <span className="font-bold text-black uppercase tracking-wider text-[11.5px]" style={{ color: '#000000' }}>
            Hasil Penapisan Medis:
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => handleStatusChange('layak')}
              className="flex items-center gap-1.5 cursor-pointer font-bold text-left bg-transparent border-none p-0"
              style={{ color: '#000000' }}
            >
              <span
                className="w-4 h-4 rounded-full border border-black flex items-center justify-center shrink-0 bg-white"
                style={{ borderColor: '#000000', backgroundColor: '#ffffff' }}
              >
                {hasilStatus === 'layak' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-black" style={{ backgroundColor: '#000000' }}></span>
                )}
              </span>
              <span
                data-screening-pill="true"
                className="inline-flex items-center justify-center px-2.5 pt-1 pb-1.5 rounded bg-white text-black border border-black text-[10.5px] leading-none"
                style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000', display: 'inline-flex', alignItems: 'center', lineHeight: '1.1' }}
              >
                LAYAK VAKSIN
              </span>
            </button>

            <button
              type="button"
              disabled={!canEdit}
              onClick={() => handleStatusChange('tunda')}
              className="flex items-center gap-1.5 cursor-pointer font-bold text-left bg-transparent border-none p-0"
              style={{ color: '#000000' }}
            >
              <span
                className="w-4 h-4 rounded-full border border-black flex items-center justify-center shrink-0 bg-white"
                style={{ borderColor: '#000000', backgroundColor: '#ffffff' }}
              >
                {hasilStatus === 'tunda' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-black" style={{ backgroundColor: '#000000' }}></span>
                )}
              </span>
              <span
                data-screening-pill="true"
                className="inline-flex items-center justify-center px-2.5 pt-1 pb-1.5 rounded bg-white text-black border border-black text-[10.5px] leading-none"
                style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000', display: 'inline-flex', alignItems: 'center', lineHeight: '1.1' }}
              >
                DITUNDA
              </span>
            </button>

            <button
              type="button"
              disabled={!canEdit}
              onClick={() => handleStatusChange('tidak_layak')}
              className="flex items-center gap-1.5 cursor-pointer font-bold text-left bg-transparent border-none p-0"
              style={{ color: '#000000' }}
            >
              <span
                className="w-4 h-4 rounded-full border border-black flex items-center justify-center shrink-0 bg-white"
                style={{ borderColor: '#000000', backgroundColor: '#ffffff' }}
              >
                {hasilStatus === 'tidak_layak' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-black" style={{ backgroundColor: '#000000' }}></span>
                )}
              </span>
              <span
                data-screening-pill="true"
                className="inline-flex items-center justify-center px-2.5 pt-1 pb-1.5 rounded bg-white text-black border border-black text-[10.5px] leading-none"
                style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000', display: 'inline-flex', alignItems: 'center', lineHeight: '1.1' }}
              >
                TIDAK LAYAK
              </span>
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-semibold text-black shrink-0" style={{ color: '#000000' }}>Catatan Khusus Dokter / Petugas:</span>
          <input
            type="text"
            disabled={!canEdit}
            value={petugasCatatan}
            onChange={(e) => {
              setPetugasCatatan(e.target.value);
              if (onUpdateScreening) {
                onUpdateScreening({
                  screeningAnswers: answers,
                  screeningNotes: keterangan,
                  screeningResult: hasilStatus,
                  doctorScreeningNote: e.target.value
                });
              }
            }}
            placeholder=""
            className="flex-1 px-1 py-0.5 outline-none text-[11px] bg-transparent text-black"
            style={{ color: '#000000', backgroundColor: 'transparent', borderBottom: '1px dotted #000000' }}
          />
        </div>
      </div>

      {/* Bagian Tanda Tangan Dokter Penanggung Jawab */}
      <div className="mt-6 flex justify-end text-[11.5px] font-sans text-black" style={{ color: '#000000' }}>
        <div className="text-center w-64">
          <p className="mb-0.5" style={{ color: '#000000' }}>Diverifikasi oleh (Dokter Penanggung Jawab):</p>
          <p className="text-[10.5px] mb-14" style={{ color: '#000000' }}>Tanggal: {currentDateDisplay()}</p>
          <div className="w-48 mx-auto" style={{ borderBottom: '1px solid #000000' }}></div>
          <p className="mt-1 font-bold" style={{ color: '#000000' }}>( {namaDokter} )</p>
        </div>
      </div>
    </div>
  );
}
