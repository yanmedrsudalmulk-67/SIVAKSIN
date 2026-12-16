import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store/AppContext';
import { 
  ChevronLeft, Printer, Download, FileText, CheckCircle2, 
  AlertCircle, ShieldCheck, ClipboardCheck, ArrowRight, 
  Check, Share2, Users, FileCheck2, Sparkles, ExternalLink,
  Settings
} from '../components/TravelStickerIcons';
import PermohonanVaksinDoc from '../components/documents/PermohonanVaksinDoc';
import InformedConsentDoc from '../components/documents/InformedConsentDoc';
import SkriningVaksinDoc from '../components/documents/SkriningVaksinDoc';

import { renderElementExactCanvas } from '../utils/html2canvasHelper';
import { jsPDF } from 'jspdf';

type DocType = 'permohonan' | 'consent' | 'skrining';

export default function InformedConsent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialBookingId = searchParams.get('id');
  const initialDocType = (searchParams.get('doc') as DocType) || 'permohonan';

  const { bookings, vaccines, updateBooking } = useAppStore();
  const [activeDoc, setActiveDoc] = useState<DocType>(initialDocType);
  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    initialBookingId || (bookings.length > 0 ? bookings[0].id : '')
  );
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfProgressText, setPdfProgressText] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'fit' | 'actual'>('fit');
  const previewOuterRef = useRef<HTMLDivElement>(null);
  const docScaleRef = useRef<HTMLDivElement>(null);
  const pdfExportRootRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(813);
  const [scaledDocHeight, setScaledDocHeight] = useState<number>(1247);

  const F4_WIDTH_PX = 813;
  const F4_HEIGHT_PX = 1247;

  useEffect(() => {
    const updateSize = () => {
      if (previewOuterRef.current) {
        const w = previewOuterRef.current.clientWidth;
        if (w > 0) setContainerWidth(w);
      }
      if (docScaleRef.current) {
        const sheet = docScaleRef.current.firstElementChild as HTMLElement | null;
        if (sheet) {
          const h = sheet.scrollHeight || sheet.offsetHeight || F4_HEIGHT_PX;
          setScaledDocHeight(Math.max(F4_HEIGHT_PX, h));
        }
      }
    };
    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    if (ro && previewOuterRef.current) ro.observe(previewOuterRef.current);
    if (ro && docScaleRef.current) ro.observe(docScaleRef.current);
    window.addEventListener('resize', updateSize);
    const t = setTimeout(updateSize, 120);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', updateSize);
      ro?.disconnect();
    };
  }, [activeDoc, selectedBookingId, previewMode]);

  const isMobileScaled = previewMode === 'fit' && containerWidth > 0 && containerWidth < F4_WIDTH_PX;
  const f4Scale = isMobileScaled ? Math.min(1, containerWidth / F4_WIDTH_PX) : 1;

  // Selected Booking
  const selectedBooking = useMemo(() => {
    if (selectedBookingId) {
      const found = bookings.find(b => b.id === selectedBookingId);
      if (found) return found;
    }
    return bookings.length > 0 ? bookings[0] : null;
  }, [bookings, selectedBookingId]);

  // Combined vaccine names
  const vaccinesListString = useMemo(() => {
    if (!selectedBooking) return '';
    const ids: string[] = Array.isArray(selectedBooking.vaccineIds) && selectedBooking.vaccineIds.length > 0
      ? selectedBooking.vaccineIds
      : (Array.isArray(selectedBooking.patient?.selectedVaccines) && selectedBooking.patient.selectedVaccines.length > 0)
        ? selectedBooking.patient.selectedVaccines
        : (selectedBooking.vaccineId ? [selectedBooking.vaccineId] : []);

    const matched = vaccines.filter(v => ids.includes(v.id));
    if (matched.length > 0) {
      return matched.map(v => v.name).join(', ');
    }
    return (
      selectedBooking.patient?.selectedVaccineNames ||
      selectedBooking.patient?.selectedVaccine ||
      'Meningitis / Vaksinasi Internasional'
    );
  }, [selectedBooking, vaccines]);

  // Validation Check: check whether essential fields exist
  const validationResult = useMemo(() => {
    if (!selectedBooking) {
      return { isComplete: false, missingFields: ['Data Reservasi Tidak Ditemukan'] };
    }
    const p = selectedBooking.patient || {};
    const missing: string[] = [];

    if (!p.name && !p.fullName) missing.push('Nama Pasien');
    if (!p.nik) missing.push('NIK (KTP)');
    if (!p.passport && !p.no_passport) missing.push('Nomor Passport');
    if (!p.dob && !p.tanggalLahir) missing.push('Tanggal Lahir');
    if (!p.pob && !p.tempatLahir && !p.birthPlace) missing.push('Tempat Lahir');
    if (!p.gender && !p.jenisKelamin) missing.push('Jenis Kelamin');
    if (!p.address && !p.alamat) missing.push('Alamat');
    if (!p.handphone && !p.no_hp && !p.phone) missing.push('Nomor HP/WhatsApp');
    if (!p.targetCountry && !p.negaraTujuan) missing.push('Negara Tujuan');
    if (!p.departureDate && !p.tanggalKeberangkatan) missing.push('Tanggal Keberangkatan');

    return {
      isComplete: missing.length === 0,
      missingFields: missing
    };
  }, [selectedBooking]);

  const handlePrint = async () => {
    if (!selectedBooking || isGeneratingPdf) return;

    setIsGeneratingPdf(true);
    setPdfProgressText('Menyiapkan 3 halaman formulir PDF...');

    try {
      // Tunggu React merender container staging 3 halaman off-screen
      for (let attempt = 0; attempt < 40 && !pdfExportRootRef.current; attempt++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      const exportRoot = pdfExportRootRef.current;
      if (!exportRoot) {
        throw new Error('Container ekspor 3 halaman PDF belum siap.');
      }

      // Pastikan layout & font sudah stabil
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => undefined);
      }
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );

      // Pastikan seluruh logo / gambar di ketiga halaman sudah selesai dimuat
      const imgs = Array.from(exportRoot.querySelectorAll('img'));
      await Promise.all(
        imgs.map(
          (img) =>
            new Promise<void>((resolve) => {
              if (img.complete && img.naturalWidth > 0) {
                resolve();
                return;
              }
              const timer = setTimeout(resolve, 3000);
              const done = () => {
                clearTimeout(timer);
                resolve();
              };
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
            })
        )
      );

      // Urutan 3 halaman: 1. Form Permohonan -> 2. Informed Consent -> 3. Form Skrining
      const pageOrder: Array<{ key: DocType; label: string }> = [
        { key: 'permohonan', label: 'Form Permohonan' },
        { key: 'consent', label: 'Informed Consent' },
        { key: 'skrining', label: 'Form Skrining' },
      ];

      // Standard F4 sheet at 96 DPI: 215mm = 813px, 330mm = 1247px, 25mm (2.5cm) margin = 94.5px padding
      const sheetWidthPx = 813;
      const sheetHeightPx = 1247;
      const margin25mmPx = '94.5px';
      const pdfWidth = 215;
      const pdfHeight = 330;
      const renderScale = window.innerWidth < 768 ? 2 : 2.5;

      // Standard Indonesian Folio / F4 size: 215mm x 330mm
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: [pdfWidth, pdfHeight],
        compress: true,
      });

      for (let idx = 0; idx < pageOrder.length; idx++) {
        const { key, label } = pageOrder[idx];
        setPdfProgressText(`Memproses halaman ${idx + 1}/3 (${label})...`);

        const pageWrapper = exportRoot.querySelector(`[data-pdf-page="${key}"]`) as HTMLElement | null;
        const targetDoc = (pageWrapper?.firstElementChild as HTMLElement | null) || pageWrapper;
        if (!targetDoc) continue;

        targetDoc.style.boxShadow = 'none';
        targetDoc.style.border = 'none';
        targetDoc.style.margin = '0px';
        targetDoc.style.width = `${sheetWidthPx}px`;
        targetDoc.style.maxWidth = `${sheetWidthPx}px`;
        targetDoc.style.minHeight = `${sheetHeightPx}px`;
        targetDoc.style.padding = margin25mmPx;
        targetDoc.style.backgroundColor = '#ffffff';
        targetDoc.style.color = '#000000';
        targetDoc.style.boxSizing = 'border-box';

        const canvas = await renderElementExactCanvas(targetDoc, {
          scale: renderScale,
          width: sheetWidthPx,
          minHeight: sheetHeightPx,
        });

        const imgData = canvas.toDataURL('image/png');
        const naturalHeightMm = (canvas.height * pdfWidth) / canvas.width;

        if (idx > 0) {
          pdf.addPage([pdfWidth, pdfHeight], 'p');
        }

        if (naturalHeightMm <= pdfHeight + 1) {
          // 1:1 exact F4 mapping (padding 94.5px = exact 2.5 cm margins on top, right, bottom, left)
          pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
        } else {
          // Fit proportionally if an unusually long address pushes height slightly past 330mm
          const ratio = pdfHeight / naturalHeightMm;
          const drawW = pdfWidth * ratio;
          const offsetX = (pdfWidth - drawW) / 2;
          pdf.addImage(imgData, 'PNG', offsetX, 0, drawW, pdfHeight, undefined, 'FAST');
        }
      }

      const rawPatientName = String(
        selectedBooking?.patient?.name ||
        selectedBooking?.patient?.fullName ||
        'Pasien'
      )
        .trim()
        .replace(/[\\/:*?"<>|]/g, '')
        .replace(/\s+/g, ' ');

      pdf.save(`Informed Consent_${rawPatientName || 'Pasien'}.pdf`);
    } catch (err) {
      console.error('Gagal membuat PDF 3 halaman:', err);
      window.print();
    } finally {
      setPdfProgressText(null);
      setIsGeneratingPdf(false);
    }
  };

  const handleUpdateScreening = async (screeningData: any) => {
    if (!selectedBooking) return;
    try {
      const updatedPatient = {
        ...selectedBooking.patient,
        ...screeningData
      };
      await updateBooking(selectedBooking.id, {
        patient: updatedPatient
      });
      setSaveSuccessMsg('Data skrining berhasil disimpan.');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Gagal update skrining:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] font-sans pb-16 print:bg-white print:p-0 print:m-0">
      {/* Non-print Controls Bar & Header */}
      <div className="print:hidden max-w-5xl mx-auto px-4 pt-2">
        {/* Top Action Header: Title + Download Icon Only in Top Right Corner */}
        <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-200/70 mb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2 leading-tight">
              <span>INFORMED CONSENT</span>
            </h1>
            <p className="text-xs text-slate-500 font-semibold leading-tight mt-1">
              UOBK RSUD Al-Mulk Kota Sukabumi
            </p>
          </div>

          {/* Tombol Unduh Dokumen (3 Formulir Lengkap dalam 1 PDF F4) */}
          <button
            onClick={handlePrint}
            disabled={isGeneratingPdf || !selectedBooking}
            title="Unduh 3 Formulir (Permohonan, Informed Consent, Skrining) dalam 1 PDF"
            className="w-11 h-11 rounded-2xl bg-white hover:bg-sky-50 active:scale-95 text-[#0284C7] border border-sky-100 shadow-md shadow-sky-600/10 flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 group shrink-0"
          >
            {isGeneratingPdf ? (
              <div className="w-5 h-5 border-2 border-[#0284C7] border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Download size={20} className="text-[#0284C7] group-hover:scale-110 transition-transform" />
            )}
          </button>
        </div>

        {/* Patient Selection & Document Tabs Controls */}
        <div className="space-y-4">
          {/* Booking Selector Card */}
          {bookings.length > 1 && (
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0">
                  <Users size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Pilih Data Pelaku Perjalanan
                  </p>
                  <p className="text-xs font-bold text-slate-700">
                    {bookings.length} Pendaftaran Tersedia
                  </p>
                </div>
              </div>

              <select
                value={selectedBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                className="w-full sm:w-auto text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#0284C7] cursor-pointer"
              >
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.patient?.name || 'Pasien'} ({b.patient?.nik || b.id}) - {b.date}
                  </option>
                ))}
              </select>
            </div>
          )}

          {pdfProgressText && (
            <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5">
              <div className="w-4 h-4 border-2 border-[#0284C7] border-t-transparent rounded-full animate-spin shrink-0"></div>
              <span>{pdfProgressText}</span>
            </div>
          )}

          {saveSuccessMsg && (
            <div className="bg-sky-50 border border-sky-200 text-sky-800 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2">
              <Check size={16} className="text-[#0284C7]" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          {/* 3 Document Switcher Tabs (Sesuai Tema Biru Aplikasi) */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 bg-slate-200/60 p-1 sm:p-1.5 rounded-2xl border border-slate-200/50">
            <button
              onClick={() => setActiveDoc('permohonan')}
              className={`py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-xl font-bold text-[10.5px] sm:text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center cursor-pointer ${
                activeDoc === 'permohonan'
                  ? 'bg-white text-[#0284C7] shadow-sm border border-sky-100'
                  : 'text-slate-600 hover:text-[#0284C7] hover:bg-white/60'
              }`}
            >
              <FileText size={15} className={activeDoc === 'permohonan' ? 'text-[#0284C7]' : ''} />
              <span className="leading-tight">1. Form Permohonan</span>
            </button>

            <button
              onClick={() => setActiveDoc('consent')}
              className={`py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-xl font-bold text-[10.5px] sm:text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center cursor-pointer ${
                activeDoc === 'consent'
                  ? 'bg-white text-[#0284C7] shadow-sm border border-sky-100'
                  : 'text-slate-600 hover:text-[#0284C7] hover:bg-white/60'
              }`}
            >
              <FileCheck2 size={15} className={activeDoc === 'consent' ? 'text-[#0284C7]' : ''} />
              <span className="leading-tight">2. Informed Consent</span>
            </button>

            <button
              onClick={() => setActiveDoc('skrining')}
              className={`py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-xl font-bold text-[10.5px] sm:text-xs transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center cursor-pointer ${
                activeDoc === 'skrining'
                  ? 'bg-white text-[#0284C7] shadow-sm border border-sky-100'
                  : 'text-slate-600 hover:text-[#0284C7] hover:bg-white/60'
              }`}
            >
              <ClipboardCheck size={15} className={activeDoc === 'skrining' ? 'text-[#0284C7]' : ''} />
              <span className="leading-tight">3. Form Skrining</span>
            </button>
          </div>

          {/* Mobile F4 Fit / Zoom Switcher */}
          {containerWidth < F4_WIDTH_PX && selectedBooking && (
            <div className="flex items-center justify-between gap-2 bg-sky-50/80 border border-sky-100 rounded-2xl px-3 py-2 text-[11px]">
              <span className="font-semibold text-sky-900 leading-tight">
                {previewMode === 'fit'
                  ? `Tampilan F4 penuh (${Math.round(f4Scale * 100)}%)`
                  : 'Mode Zoom 100% (geser ke samping)'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewMode(m => (m === 'fit' ? 'actual' : 'fit'))}
                className="shrink-0 px-2.5 py-1 rounded-xl bg-white border border-sky-200 text-[#0284C7] font-bold cursor-pointer hover:bg-sky-100/70 transition-colors"
              >
                {previewMode === 'fit' ? 'Perbesar 100%' : 'Pas Layar F4'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Document Viewer Container */}
      <div className="max-w-5xl mx-auto px-2 sm:px-4 mt-4 sm:mt-6 print:p-0 print:m-0 print:max-w-none">
        {!selectedBooking ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-slate-200 shadow-sm max-w-md mx-auto">
            <AlertCircle size={40} className="text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-base mb-1">Belum Ada Data Booking</h3>
            <p className="text-xs text-slate-500 mb-6">
              Silakan lakukan pendaftaran atau booking vaksinasi terlebih dahulu agar data otomatis
              terintegrasi ke dalam formulir.
            </p>
            <button
              onClick={() => navigate('/register')}
              className="px-6 py-3 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all cursor-pointer"
            >
              Mulai Booking Vaksin
            </button>
          </div>
        ) : (
          <div
            ref={previewOuterRef}
            className={`w-full print:overflow-visible print:h-auto ${
              previewMode === 'actual' && containerWidth < F4_WIDTH_PX
                ? 'overflow-x-auto pb-3'
                : 'overflow-hidden'
            }`}
            style={
              isMobileScaled && !isGeneratingPdf
                ? { height: `${Math.ceil(scaledDocHeight * f4Scale)}px` }
                : undefined
            }
          >
            <div
              ref={docScaleRef}
              id="print-document-container"
              className={`relative print:!transform-none print:!w-full ${
                isMobileScaled && !isGeneratingPdf ? 'f4-preview-scaled' : ''
              } ${previewMode === 'actual' && containerWidth < F4_WIDTH_PX ? 'f4-preview-scaled' : ''}`}
              style={
                isMobileScaled && !isGeneratingPdf
                  ? {
                      width: `${F4_WIDTH_PX}px`,
                      transform: `scale(${f4Scale})`,
                      transformOrigin: 'top left',
                    }
                  : previewMode === 'actual' && containerWidth < F4_WIDTH_PX
                    ? { width: `${F4_WIDTH_PX}px` }
                    : undefined
              }
            >
              {/* Active Document Render */}
              {activeDoc === 'permohonan' && (
                <PermohonanVaksinDoc
                  booking={selectedBooking}
                  vaccinesList={vaccinesListString}
                />
              )}

              {activeDoc === 'consent' && (
                <InformedConsentDoc
                  booking={selectedBooking}
                  vaccinesList={vaccinesListString}
                />
              )}

              {activeDoc === 'skrining' && (
                <SkriningVaksinDoc
                  key={selectedBooking.id}
                  booking={selectedBooking}
                  onUpdateScreening={handleUpdateScreening}
                  canEdit={true}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Off-screen 3-Page F4 Staging Container (Form Permohonan + Informed Consent + Form Skrining) */}
      {isGeneratingPdf && selectedBooking && (
        <div
          ref={pdfExportRootRef}
          aria-hidden="true"
          className="f4-preview-scaled print:hidden"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: `${F4_WIDTH_PX}px`,
            backgroundColor: '#ffffff',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <div data-pdf-page="permohonan">
            <PermohonanVaksinDoc
              booking={selectedBooking}
              vaccinesList={vaccinesListString}
              isPrintMode={true}
            />
          </div>
          <div data-pdf-page="consent">
            <InformedConsentDoc
              booking={selectedBooking}
              vaccinesList={vaccinesListString}
              isPrintMode={true}
            />
          </div>
          <div data-pdf-page="skrining">
            <SkriningVaksinDoc
              key={`${selectedBooking.id}-${JSON.stringify(selectedBooking.patient?.screeningAnswers || {})}-${JSON.stringify(selectedBooking.patient?.screeningNotes || {})}`}
              booking={selectedBooking}
              isPrintMode={true}
              canEdit={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}
