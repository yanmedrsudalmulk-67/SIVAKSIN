import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, CheckCircle2, UploadCloud, Calendar as CalendarIcon, 
  Clock, CreditCard, User, FileText, Phone, Plane, ChevronDown, 
  Check, Loader2, Syringe, AlertCircle, Sparkles, Building, MapPin, 
  Briefcase, Mail, Hash, FileCheck2, ArrowLeft, ArrowRight, RefreshCw
} from '../components/TravelStickerIcons';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/AppContext';
import { uploadFileToSupabase } from '../services/supabaseStorageService';
import { isSupabaseConfigured } from '../lib/supabase';
import { format, addDays } from 'date-fns';
import { id } from 'date-fns/locale';
import CountrySelect from '../components/CountrySelect';
import RegistrationStepper3D from '../components/RegistrationStepper3D';
import { extractIdentityFromDocument } from '../services/identityOcrClient';
import {
  mergeIdentityIntoForm,
  ExtractedIdentity,
  AutoFilledSourceMap,
  IdentityDocType,
} from '../utils/identityMerge';

export default function Register() {
  const navigate = useNavigate();
  const { vaccines, eicvStock, addBooking, user, updateUser } = useAppStore();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [createdBookingId, setCreatedBookingId] = useState<string>('');
  const [liveVaccines, setLiveVaccines] = useState(vaccines || []);
  const [liveEicvStock, setLiveEicvStock] = useState<number>(eicvStock ?? 0);

  useEffect(() => {
    setLiveVaccines(vaccines || []);
  }, [vaccines]);

  useEffect(() => {
    if (typeof eicvStock === 'number') {
      setLiveEicvStock(eicvStock);
    }
  }, [eicvStock]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [step]);

  useEffect(() => {
    let active = true;
    const loadLiveStock = async () => {
      try {
        const [vacRes, setRes] = await Promise.all([
          fetch('/api/vaccines'),
          fetch('/api/settings'),
        ]);
        if (!active) return;
        if (vacRes.ok) {
          const vData = await vacRes.json();
          if (Array.isArray(vData)) setLiveVaccines(vData);
        }
        if (setRes.ok) {
          const sData = await setRes.json();
          if (typeof sData?.eicv_stock === 'number') setLiveEicvStock(sData.eicv_stock);
        }
      } catch {
        // Fallback ke stok store jika offline
      }
    };
    loadLiveStock();
    return () => { active = false; };
  }, []);

  const displayVaccines = liveVaccines.length > 0 ? liveVaccines : (vaccines || []);
  const isEicvEmpty = (Number(liveEicvStock) || 0) <= 0;
  const outOfStockVaccines = displayVaccines.filter(v => (Number(v.stock) || 0) <= 0);
  const allVaccinesEmpty = displayVaccines.length > 0 && outOfStockVaccines.length === displayVaccines.length;
  const isRegistrationBlocked = isEicvEmpty || allVaccinesEmpty;

  const [isUploadingKtp, setIsUploadingKtp] = useState(false);
  const [isUploadingPassport, setIsUploadingPassport] = useState(false);
  const [uploadKtpStatus, setUploadKtpStatus] = useState<string>('');
  const [uploadPassportStatus, setUploadPassportStatus] = useState<string>('');

  // OCR state untuk pembacaan otomatis KTP & Paspor
  const [isScanningKtp, setIsScanningKtp] = useState(false);
  const [isScanningPassport, setIsScanningPassport] = useState(false);
  const [ocrKtpMessage, setOcrKtpMessage] = useState<string>('');
  const [ocrPassportMessage, setOcrPassportMessage] = useState<string>('');
  const [ocrKtpError, setOcrKtpError] = useState<string>('');
  const [ocrPassportError, setOcrPassportError] = useState<string>('');
  const [autoFilledSources, setAutoFilledSources] = useState<AutoFilledSourceMap>({});
  const extractedKtpRef = useRef<ExtractedIdentity | null>(null);
  const extractedPassportRef = useRef<ExtractedIdentity | null>(null);
  const manuallyEditedRef = useRef<Set<string>>(new Set());
  const autoFilledSourcesRef = useRef<AutoFilledSourceMap>({});

  const [formData, setFormData] = useState({
    name: user?.name || '', 
    nik: user?.nik || '', 
    passport: user?.no_passport || '', 
    npwp: '',
    pob: 'Sukabumi',
    dob: '', 
    gender: 'Laki-laki', 
    nationality: 'INDONESIA',
    occupation: 'Wiraswasta / Karyawan',
    handphone: user?.no_hp || '', 
    email: user?.email || '', 
    address: user?.alamat || '', 
    purpose: 'Umroh',
    departureDate: '',
    targetCountry: 'Arab Saudi', 
    travelName: '',
    travelAddress: '',
    ktpFile: null as File | null,
    ktpUrl: user?.ktp_url || '',
    passportFile: null as File | null,
    passportUrl: user?.passport_url || '',
    selectedVaccines: [] as string[], 
    selectedVaccine: '', 
    selectedDate: '', 
    selectedTime: '',
    doctor_code: 'D00057',
    doctor_name: 'dr. M. Arifin Ramadhani'
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const handleUpdate = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleManualFieldUpdate = (field: string, value: any) => {
    manuallyEditedRef.current.add(field);
    if (autoFilledSourcesRef.current[field as keyof AutoFilledSourceMap]) {
      const nextSources = { ...autoFilledSourcesRef.current };
      delete nextSources[field as keyof AutoFilledSourceMap];
      autoFilledSourcesRef.current = nextSources;
      setAutoFilledSources(nextSources);
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleVaccineSelection = (vaccineId: string) => {
    setFormData(prev => {
      const currentList = prev.selectedVaccines || [];
      const isSelected = currentList.includes(vaccineId);
      const updated = isSelected 
        ? currentList.filter(id => id !== vaccineId)
        : [...currentList, vaccineId];
      return {
        ...prev,
        selectedVaccines: updated,
        selectedVaccine: updated.length > 0 ? updated[0] : ''
      };
    });
  };

  const selectAllAvailableVaccines = () => {
    const available = displayVaccines.filter(v => (v.stock || 0) > 0).map(v => v.id);
    setFormData(prev => ({
      ...prev,
      selectedVaccines: available,
      selectedVaccine: available[0] || ''
    }));
  };

  const clearVaccineSelection = () => {
    setFormData(prev => ({
      ...prev,
      selectedVaccines: [],
      selectedVaccine: ''
    }));
  };

  const selectedVaccinesList = useMemo(() => {
    return displayVaccines.filter(v => formData.selectedVaccines.includes(v.id));
  }, [displayVaccines, formData.selectedVaccines]);

  // Cek apakah paket bundling Meningitis + Polio aktif
  const isBundlingMeningitisPolio = useMemo(() => {
    const list = selectedVaccinesList.map(v => v.name.toLowerCase());
    const hasMen = list.some(n => n.includes('mening')) || formData.selectedVaccines.includes('v1');
    const hasPol = list.some(n => n.includes('polio')) || formData.selectedVaccines.includes('v2');
    return hasMen && hasPol;
  }, [selectedVaccinesList, formData.selectedVaccines]);

  const totalVaccinePrice = useMemo(() => {
    if (isBundlingMeningitisPolio) {
      const menItem = selectedVaccinesList.find(v => v.name.toLowerCase().includes('mening') || v.id === 'v1');
      const polItem = selectedVaccinesList.find(v => v.name.toLowerCase().includes('polio') || v.id === 'v2');
      const menPrice = menItem?.price || 320000;
      const polPrice = polItem?.price || 310000;
      const normalMenPol = menPrice + polPrice; // 630.000
      const discount = Math.max(0, normalMenPol - 525000); // 105.000
      const subtotal = selectedVaccinesList.reduce((sum, v) => sum + (v.price || 0), 0);
      return Math.max(0, subtotal - discount);
    }
    return selectedVaccinesList.reduce((sum, v) => sum + (v.price || 0), 0);
  }, [selectedVaccinesList, isBundlingMeningitisPolio]);

  // Comprehensive Step Validation (1: Dokumen -> 2: Biodata -> 3: Vaksin & Jadwal)
  const isStep1Valid = useMemo(() => {
    return Boolean(formData.ktpFile || formData.ktpUrl);
  }, [formData.ktpFile, formData.ktpUrl]);

  const isStep2Valid = useMemo(() => {
    return (
      formData.name.trim().length > 0 &&
      formData.nik.trim().length >= 10 &&
      Boolean(formData.dob) &&
      formData.handphone.trim().length > 0 &&
      formData.address.trim().length > 0
    );
  }, [formData]);

  const isStep3Valid = useMemo(() => {
    return (
      formData.selectedVaccines.length > 0 &&
      Boolean(formData.selectedDate) &&
      Boolean(formData.selectedTime)
    );
  }, [formData.selectedVaccines, formData.selectedDate, formData.selectedTime]);

  // Available business days (Senin - Jum'at only)
  const availableDates = useMemo(() => {
    const list: Date[] = [];
    let checkDate = new Date();
    while (list.length < 15) {
      const day = checkDate.getDay();
      // 1 = Senin, 2 = Selasa, 3 = Rabu, 4 = Kamis, 5 = Jum'at
      if (day >= 1 && day <= 5) {
        list.push(new Date(checkDate));
      }
      checkDate = addDays(checkDate, 1);
    }
    return list;
  }, []);

  // Time slots strictly between 08.00 - 14.00 WIB
  const availableTimeSlots = [
    { time: '08:00', label: '08:00 WIB', session: 'Pagi' },
    { time: '08:30', label: '08:30 WIB', session: 'Pagi' },
    { time: '09:00', label: '09:00 WIB', session: 'Pagi' },
    { time: '09:30', label: '09:30 WIB', session: 'Pagi' },
    { time: '10:00', label: '10:00 WIB', session: 'Pagi' },
    { time: '10:30', label: '10:30 WIB', session: 'Pagi' },
    { time: '11:00', label: '11:00 WIB', session: 'Pagi' },
    { time: '11:30', label: '11:30 WIB', session: 'Pagi' },
    { time: '12:30', label: '12:30 WIB', session: 'Siang' },
    { time: '13:00', label: '13:00 WIB', session: 'Siang' },
    { time: '13:30', label: '13:30 WIB', session: 'Siang' },
    { time: '14:00', label: '14:00 WIB', session: 'Siang' },
  ];

  const handleCustomDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) {
      handleUpdate('selectedDate', '');
      return;
    }
    const [y, m, d] = val.split('-').map(Number);
    // Saat user sedang mengetik tahun di input date (mis. 0002 / 0020 / 0202), jangan munculkan peringatan prematur
    if (!y || y < 1900 || y > 2100 || !m || !d) {
      handleUpdate('selectedDate', val);
      return;
    }
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    // Mode input susulan (tanggal mundur / sudah terlewat): izinkan semua tanggal tanpa blokir alert
    if (val < todayStr) {
      handleUpdate('selectedDate', val);
      return;
    }
    const dateObj = new Date(y, m - 1, d);
    const day = dateObj.getDay();
    if (day === 0 || day === 6) {
      alert("Mohon maaf, layanan vaksinasi internasional hanya buka pada hari Senin s/d Jum'at (Sabtu dan Minggu libur).");
      return;
    }
    handleUpdate('selectedDate', val);
  };

  const runDocumentOcr = async (file: File, docType: IdentityDocType) => {
    const isKtp = docType === 'ktp';
    if (isKtp) {
      setIsScanningKtp(true);
      setOcrKtpError('');
      setOcrKtpMessage('');
    } else {
      setIsScanningPassport(true);
      setOcrPassportError('');
      setOcrPassportMessage('');
    }

    try {
      const ocrResult = await extractIdentityFromDocument(file, docType);
      if (!ocrResult.ok || !ocrResult.data) {
        const msg = ocrResult.error || 'Dokumen belum terbaca otomatis. Silakan lanjut isi biodata manual.';
        if (isKtp) setOcrKtpError(msg);
        else setOcrPassportError(msg);
        return;
      }

      if (isKtp) {
        extractedKtpRef.current = ocrResult.data;
      } else {
        extractedPassportRef.current = ocrResult.data;
      }

      const detectedCount = Object.values(ocrResult.data).filter(
        (v) => typeof v === 'string' && v.trim().length > 0
      ).length;

      setFormData((prev) => {
        const merged = mergeIdentityIntoForm(
          prev,
          extractedKtpRef.current,
          extractedPassportRef.current,
          manuallyEditedRef.current,
          autoFilledSourcesRef.current
        );
        autoFilledSourcesRef.current = merged.autoFilledSources;
        setAutoFilledSources(merged.autoFilledSources);
        return merged.updatedForm;
      });

      if (isKtp) {
        setOcrKtpMessage(
          detectedCount > 0
            ? `${detectedCount} data identitas terbaca otomatis dari KTP`
            : 'KTP terunggah, silakan periksa biodata di tahap berikutnya'
        );
      } else {
        setOcrPassportMessage(
          detectedCount > 0
            ? `${detectedCount} data terbaca dari Passport (Nama diprioritaskan dari Passport)`
            : 'Passport terunggah, silakan periksa biodata di tahap berikutnya'
        );
      }
    } catch {
      const fallbackMsg = 'Pembacaan otomatis sedang tidak tersedia. Dokumen tetap tersimpan untuk pengisian manual.';
      if (isKtp) setOcrKtpError(fallbackMsg);
      else setOcrPassportError(fallbackMsg);
    } finally {
      if (isKtp) setIsScanningKtp(false);
      else setIsScanningPassport(false);
    }
  };

  const handleKtpUpload = async (file: File) => {
    handleUpdate('ktpFile', file);
    const ocrPromise = runDocumentOcr(file, 'ktp');

    if (!isSupabaseConfigured) {
      setUploadKtpStatus('Disimpan di sesi lokal');
      await ocrPromise;
      return;
    }

    setIsUploadingKtp(true);
    setUploadKtpStatus('Mengunggah dokumen...');
    try {
      const result = await uploadFileToSupabase(file, 'documents', 'ktp');
      if (result.url) {
        handleUpdate('ktpUrl', result.url);
        setUploadKtpStatus('Dokumen berhasil diunggah');
      } else {
        setUploadKtpStatus(result.error || 'Upload gagal');
      }
    } catch (e: any) {
      setUploadKtpStatus('Gagal upload: ' + e.message);
    } finally {
      setIsUploadingKtp(false);
      await ocrPromise;
    }
  };

  const handlePassportUpload = async (file: File) => {
    handleUpdate('passportFile', file);
    const ocrPromise = runDocumentOcr(file, 'passport');

    if (!isSupabaseConfigured) {
      setUploadPassportStatus('Disimpan di sesi lokal');
      await ocrPromise;
      return;
    }

    setIsUploadingPassport(true);
    setUploadPassportStatus('Mengunggah dokumen...');
    try {
      const result = await uploadFileToSupabase(file, 'documents', 'passport');
      if (result.url) {
        handleUpdate('passportUrl', result.url);
        setUploadPassportStatus('Dokumen berhasil diunggah');
      } else {
        setUploadPassportStatus(result.error || 'Upload gagal');
      }
    } catch (e: any) {
      setUploadPassportStatus('Gagal upload: ' + e.message);
    } finally {
      setIsUploadingPassport(false);
      await ocrPromise;
    }
  };

  // Konfirmasi & Selesaikan Booking (Tahap 3 Selesai -> Langsung Simpan)
  const handleCompleteBooking = async () => {
    setSubmitError('');

    if (isRegistrationBlocked) {
      setSubmitError(
        `Stok sedang kosong: ${isEicvEmpty ? 'Buku E-ICV' : ''}${isEicvEmpty && allVaccinesEmpty ? ' dan ' : ''}${allVaccinesEmpty ? 'seluruh vaksin' : ''} habis. Pendaftaran sementara tidak dapat dilakukan.`
      );
      return;
    }

    const emptyChosen = selectedVaccinesList.filter(v => (Number(v.stock) || 0) <= 0);
    if (emptyChosen.length > 0) {
      setSubmitError(`Stok sedang kosong: ${emptyChosen.map(v => v.name).join(', ')}. Silakan hapus pilihan vaksin tersebut.`);
      return;
    }

    setIsSubmitting(true);
    const newId = `BK${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    setCreatedBookingId(newId);

    try {
      const bookingPayload = {
        name: formData.name,
        nik: formData.nik,
        passport: formData.passport,
        npwp: formData.npwp,
        pob: formData.pob,
        dob: formData.dob,
        gender: formData.gender,
        nationality: formData.nationality || 'INDONESIA',
        occupation: formData.occupation,
        handphone: formData.handphone,
        email: formData.email,
        address: formData.address,
        purpose: formData.purpose,
        departureDate: formData.departureDate,
        targetCountry: formData.targetCountry,
        travelName: formData.travelName,
        travelAddress: formData.travelAddress,
        ktp_url: formData.ktpUrl || null,
        ktp_file_name: formData.ktpFile?.name || null,
        passport_url: formData.passportUrl || null,
        passport_file_name: formData.passportFile?.name || null,
        selectedVaccines: formData.selectedVaccines,
        selectedVaccineNames: selectedVaccinesList.map(v => v.name).join(', '),
        selectedVaccine: selectedVaccinesList.map(v => v.name).join(', '),
        totalPrice: totalVaccinePrice,
        selectedDate: formData.selectedDate,
        selectedTime: formData.selectedTime,
        status_screening: 'layak',
        e_icv_status: 'menunggu',
        doctor_code: formData.doctor_code || 'D00057',
        doctor_name: formData.doctor_code === 'D00179' ? 'dr. Chrysman Andreria Hatulely' : 'dr. M. Arifin Ramadhani'
      };

      await addBooking({
        id: newId,
        vaccineId: formData.selectedVaccines[0] || 'v1',
        vaccineIds: formData.selectedVaccines,
        date: formData.selectedDate,
        time: formData.selectedTime,
        status: 'menunggu',
        doctor_code: formData.doctor_code || 'D00057',
        doctor_name: formData.doctor_code === 'D00179' ? 'dr. Chrysman Andreria Hatulely' : 'dr. M. Arifin Ramadhani',
        patient: bookingPayload
      } as any);

      // Update user details if logged in
      if (user?.id && updateUser) {
        updateUser({
          name: formData.name,
          nik: formData.nik,
          no_passport: formData.passport,
          no_hp: formData.handphone,
          alamat: formData.address,
          ktp_url: formData.ktpUrl || user.ktp_url,
          passport_url: formData.passportUrl || user.passport_url
        });
      }

      setStep(4);
    } catch (err: any) {
      console.error('Booking submission error:', err);
      setSubmitError(err?.message || 'Pendaftaran gagal disimpan. Periksa stok dan koneksi server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3-step navigation labels: 1. Dokumen -> 2. Identitas -> 3. Vaksin & Jadwal
  const stepLabels = ['Dokumen', 'Identitas', 'Vaksin & Jadwal'];

  // Pesan validasi yang sesuai dengan field wajib sebenarnya
  const step1WarningText = 'Wajib mengunggah dokumen KTP asli sebelum melanjutkan ke tahap biodata pasien.';
  const step2WarningText = 'Lengkapi field wajib (*): Nama, NIK (min. 10 digit), Tanggal Lahir, No. WhatsApp/HP, dan Alamat.';
  const step3WarningText = formData.selectedVaccines.length === 0
    ? 'Pilih minimal 1 jenis vaksinasi.'
    : !formData.selectedDate
      ? 'Pilih tanggal vaksinasi (Senin - Jumat).'
      : 'Pilih jam layanan vaksinasi (08.00 - 14.00 WIB).';

  const autoFilledCount = Object.keys(autoFilledSources).length;
  const isScanningAnyDoc = isScanningKtp || isScanningPassport;

  const formatDisplayDate = (value: string, pattern = 'd MMM yyyy') => {
    if (!value) return '';
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return value;
    return format(new Date(y, m - 1, d), pattern, { locale: id });
  };

  // Tombol navigasi panah kiri & kanan mengambang di pojok kanan bawah
  const renderFloatingStepNav = () => {
    const canGoBack = step > 1 && !isSubmitting;
    const isNextDisabled =
      isRegistrationBlocked || (
        step === 1
          ? !isStep1Valid || isScanningAnyDoc
          : step === 2
            ? !isStep2Valid
            : !isStep3Valid || isSubmitting
      );

    const nextHint =
      step === 1
        ? !isStep1Valid
          ? step1WarningText
          : 'Lanjut ke Identitas Pasien'
        : step === 2
          ? !isStep2Valid
            ? step2WarningText
            : 'Lanjut ke Vaksin & Jadwal'
          : !isStep3Valid
            ? step3WarningText
            : 'Konfirmasi & Selesaikan Booking';

    const handleNextAction = () => {
      if (isNextDisabled) return;
      if (step < 3) {
        nextStep();
      } else {
        handleCompleteBooking();
      }
    };

    return (
      <div className="fixed bottom-[calc(92px+env(safe-area-inset-bottom))] right-4 lg:bottom-6 lg:right-6 z-50 flex items-center gap-2 bg-white/95 backdrop-blur-md p-1.5 sm:p-2 rounded-2xl border border-slate-200/90 shadow-[0_12px_32px_-4px_rgba(15,23,42,0.18),0_4px_12px_-2px_rgba(15,23,42,0.10)]">
        <button
          type="button"
          onClick={prevStep}
          disabled={!canGoBack}
          title={canGoBack ? `Kembali ke ${stepLabels[step - 2]}` : 'Tahap Pertama'}
          aria-label="Halaman Sebelumnya"
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
            canGoBack
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 active:scale-95 cursor-pointer'
              : 'bg-slate-50 text-slate-300 cursor-not-allowed'
          }`}
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={handleNextAction}
          disabled={isNextDisabled}
          title={nextHint}
          aria-label={step === 3 ? 'Konfirmasi & Selesaikan Booking' : 'Halaman Selanjutnya'}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
            isNextDisabled
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-[0_6px_18px_rgba(37,99,235,0.35)] active:scale-95 cursor-pointer'
          }`}
        >
          {(step === 1 && isScanningAnyDoc) || (step === 3 && isSubmitting) ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <ArrowRight size={20} strokeWidth={2.5} />
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="pb-40 lg:pb-24 flex flex-col relative w-full h-full font-sans">

      {/* Main Container */}
      <div className={`px-3 pt-4 pb-6 sm:p-6 lg:py-7 flex-1 flex flex-col relative z-20 mx-auto w-full ${step < 4 ? 'max-w-3xl lg:max-w-6xl' : 'max-w-3xl'}`}>
        {/* Notifikasi Blokir Otomatis Bila Stok E-ICV / Seluruh Vaksin Kosong */}
        {step < 4 && isRegistrationBlocked && (
          <div className="mb-4 rounded-3xl bg-rose-50 border-2 border-rose-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-600 text-white shrink-0">
                <AlertCircle size={20} />
              </div>
              <div>
                <h4 className="font-black text-rose-900 text-sm">Pendaftaran Ditutup Sementara — Stok Sedang Kosong</h4>
                <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">
                  Mohon maaf, stok <strong>{isEicvEmpty ? 'Buku / Sertifikat E-ICV' : ''}{isEicvEmpty && allVaccinesEmpty ? ' dan ' : ''}{allVaccinesEmpty ? 'seluruh jenis vaksin' : ''}</strong> saat ini sedang kosong. Peserta belum dapat mendaftar hingga stok tersedia kembali.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="shrink-0 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        )}

        {step < 4 && submitError && (
          <div className="mb-4 rounded-2xl bg-rose-50 border border-rose-300 p-3.5 flex items-start gap-2.5 text-rose-800 text-xs font-semibold">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <span>{submitError}</span>
          </div>
        )}

        {step < 4 && (
          <div className="w-full lg:max-w-3xl lg:mx-auto mb-3">
            <RegistrationStepper3D
              currentStep={step}
              isStep1Ready={isStep1Valid}
              isStep2Ready={isStep2Valid}
              onStepSelect={(targetStep) => {
                if (targetStep < step && !isSubmitting) {
                  setStep(targetStep);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            />
          </div>
        )}

        <div className="flex-1 flex flex-col pb-20">
        <div className="flex-1 flex flex-col min-w-0">
        <AnimatePresence mode="wait">
          {/* TAHAP 1: UPLOAD DOKUMEN (KTP & PASSPORT) + PEMBACAAN OTOMATIS */}
          {step === 1 && (
            <motion.div 
              key="step1" 
              initial={{ opacity: 0, y: 8 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -8 }} 
              className="flex-1 flex flex-col gap-5"
            >
              <div className="bg-white p-6 lg:p-8 rounded-[28px] lg:rounded-3xl shadow-[0_10px_35px_-5px_rgba(15,23,42,0.08),0_4px_14px_-2px_rgba(15,23,42,0.04)] border border-slate-200/80 space-y-5 lg:space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Upload KTP */}
                  <div className="space-y-2 flex flex-col">
                    <div className="flex items-center justify-between gap-2 pl-1 min-h-[22px]">
                      <label className="text-[13px] font-extrabold text-slate-800 flex items-center gap-1 whitespace-nowrap">
                        <span>Upload KTP</span>
                        <span className="text-red-500">*</span>
                      </label>
                      {formData.ktpFile && !isScanningKtp && (
                        <button
                          type="button"
                          onClick={() => formData.ktpFile && runDocumentOcr(formData.ktpFile, 'ktp')}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <RefreshCw size={12} />
                          <span>Baca Ulang</span>
                        </button>
                      )}
                    </div>

                    <label className={`border-2 border-dashed rounded-[20px] p-6 lg:min-h-[215px] flex flex-col items-center justify-center text-slate-500 transition-all cursor-pointer relative overflow-hidden group ${
                      isScanningKtp
                        ? 'border-blue-400 bg-blue-50/60'
                        : formData.ktpFile || formData.ktpUrl
                          ? 'border-emerald-300 bg-emerald-50/30 hover:border-emerald-400'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-blue-50/50 hover:border-blue-300'
                    }`}>
                      <input 
                        type="file" 
                        accept="image/jpeg,image/png,image/webp,.pdf" 
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10" 
                        disabled={isUploadingKtp || isScanningKtp}
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleKtpUpload(e.target.files[0]);
                          }
                        }} 
                      />
                      {isScanningKtp ? (
                        <div className="text-center relative z-0 flex flex-col items-center py-2">
                          <Loader2 size={32} className="animate-spin text-blue-600 mb-2" />
                          <span className="text-[13px] font-extrabold text-slate-800">Membaca data KTP...</span>
                          <span className="text-[11px] font-medium text-slate-500 mt-0.5">Mengisi Nama, NIK, TTL & Alamat otomatis</span>
                        </div>
                      ) : isUploadingKtp ? (
                        <div className="text-center relative z-0 flex flex-col items-center py-2">
                          <Loader2 size={32} className="animate-spin text-blue-600 mb-2" />
                          <span className="text-[13px] font-bold text-slate-700">Mengunggah KTP ke Cloud...</span>
                        </div>
                      ) : formData.ktpFile || formData.ktpUrl ? (
                        <div className="text-center relative z-0 flex flex-col items-center">
                          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-xs border border-emerald-200">
                            <CheckCircle2 size={24} />
                          </div>
                          <span className="text-[13px] font-bold text-slate-800 block truncate max-w-[230px] bg-white px-3 py-1 rounded-lg border border-slate-100">
                            {formData.ktpFile?.name || 'KTP Tersimpan'}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-600 mt-1.5 inline-block">
                            ✓ {ocrKtpMessage || uploadKtpStatus || 'KTP Siap Diverifikasi'}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium mt-1">Klik untuk mengganti file KTP</span>
                        </div>
                      ) : (
                        <div className="relative z-0 flex flex-col items-center text-center">
                          <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-2xl flex items-center justify-center mb-3 text-blue-500 group-hover:scale-105 transition-all">
                            <CreditCard size={34} />
                          </div>
                          <span className="text-[13px] font-extrabold text-slate-700 mb-0.5">Klik atau tap untuk upload KTP</span>
                          <span className="text-[11px] font-medium text-slate-400">Format JPG, PNG, WEBP, atau PDF (Maks. 8MB)</span>
                        </div>
                      )}
                    </label>

                    {ocrKtpError && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-start gap-2 leading-snug">
                        <AlertCircle size={14} className="shrink-0 text-amber-600 mt-0.5" />
                        <span>{ocrKtpError}</span>
                      </div>
                    )}
                  </div>

                  {/* Upload Passport */}
                  <div className="space-y-2 flex flex-col">
                    <div className="flex items-center justify-between gap-2 pl-1 min-h-[22px]">
                      <label className="text-[13px] font-extrabold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
                        <span>Upload Passport</span>
                        <span className="text-slate-400 font-medium text-[11px]">(Opsional)</span>
                      </label>
                      {formData.passportFile && !isScanningPassport && (
                        <button
                          type="button"
                          onClick={() => formData.passportFile && runDocumentOcr(formData.passportFile, 'passport')}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <RefreshCw size={12} />
                          <span>Baca Ulang</span>
                        </button>
                      )}
                    </div>

                    <label className={`border-2 border-dashed rounded-[20px] p-6 lg:min-h-[215px] flex flex-col items-center justify-center text-slate-500 transition-all cursor-pointer relative overflow-hidden group ${
                      isScanningPassport
                        ? 'border-blue-400 bg-blue-50/60'
                        : formData.passportFile || formData.passportUrl
                          ? 'border-emerald-300 bg-emerald-50/30 hover:border-emerald-400'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-blue-50/50 hover:border-blue-300'
                    }`}>
                      <input 
                        type="file" 
                        accept="image/jpeg,image/png,image/webp,.pdf" 
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10" 
                        disabled={isUploadingPassport || isScanningPassport}
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handlePassportUpload(e.target.files[0]);
                          }
                        }} 
                      />
                      {isScanningPassport ? (
                        <div className="text-center relative z-0 flex flex-col items-center py-2">
                          <Loader2 size={32} className="animate-spin text-blue-600 mb-2" />
                          <span className="text-[13px] font-extrabold text-slate-800">Membaca data Passport...</span>
                          <span className="text-[11px] font-medium text-slate-500 mt-0.5">Memprioritaskan Nama & Nomor Passport</span>
                        </div>
                      ) : isUploadingPassport ? (
                        <div className="text-center relative z-0 flex flex-col items-center py-2">
                          <Loader2 size={32} className="animate-spin text-blue-600 mb-2" />
                          <span className="text-[13px] font-bold text-slate-700">Mengunggah Passport...</span>
                        </div>
                      ) : formData.passportFile || formData.passportUrl ? (
                        <div className="text-center relative z-0 flex flex-col items-center">
                          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-xs border border-emerald-200">
                            <CheckCircle2 size={24} />
                          </div>
                          <span className="text-[13px] font-bold text-slate-800 block truncate max-w-[230px] bg-white px-3 py-1 rounded-lg border border-slate-100">
                            {formData.passportFile?.name || 'Passport Tersimpan'}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-600 mt-1.5 inline-block">
                            ✓ {ocrPassportMessage || uploadPassportStatus || 'Passport Diunggah'}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium mt-1">Klik untuk mengganti file Passport</span>
                        </div>
                      ) : (
                        <div className="relative z-0 flex flex-col items-center text-center">
                          <div className="w-16 h-16 bg-white shadow-sm border border-slate-100 rounded-2xl flex items-center justify-center mb-3 text-slate-400 group-hover:scale-105 transition-all">
                            <FileText size={34} />
                          </div>
                          <span className="text-[13px] font-extrabold text-slate-700 mb-0.5">Klik atau tap untuk upload Passport</span>
                          <span className="text-[11px] font-medium text-slate-400">Halaman biodata passport yang masih berlaku</span>
                        </div>
                      )}
                    </label>

                    {ocrPassportError && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-start gap-2 leading-snug">
                        <AlertCircle size={14} className="shrink-0 text-amber-600 mt-0.5" />
                        <span>{ocrPassportError}</span>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAHAP 2: BIODATA PASIEN */}
          {step === 2 && (
            <motion.div 
              key="step2" 
              initial={{ opacity: 0, x: 15 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -15 }} 
              className="flex-1 flex flex-col gap-5"
            >
              <div className="bg-white p-6 lg:p-8 rounded-[28px] lg:rounded-3xl shadow-[0_10px_35px_-5px_rgba(15,23,42,0.08),0_4px_14px_-2px_rgba(15,23,42,0.04)] border border-slate-200/80 space-y-5 lg:space-y-6">
                <SectionHeader
                  icon={<User size={18} />}
                  title="Identitas Pasien"
                  subtitle="Data ini otomatis digunakan untuk Form Permohonan, Informed Consent, Skrining, dan E-ICV."
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-x-5 lg:gap-y-4">
                  <Input 
                    icon={<User size={18}/>} 
                    label="Nama Sesuai KTP/Passport" 
                    value={formData.name} 
                    onChange={(v) => handleManualFieldUpdate('name', v)} 
                    placeholder="Contoh: Muhammad Fikri" 
                    sourceTag={autoFilledSources.name}
                    required 
                  />
                  <Input 
                    icon={<CreditCard size={18}/>} 
                    label="Nomor Induk Kependudukan (NIK)" 
                    type="text"
                    inputMode="numeric"
                    value={formData.nik} 
                    onChange={(v) => handleManualFieldUpdate('nik', v.replace(/\D/g, '').slice(0, 16))} 
                    placeholder="16 Digit NIK KTP" 
                    sourceTag={autoFilledSources.nik}
                    required 
                  />
                  <Input 
                    icon={<FileText size={18}/>} 
                    label="Nomor Passport" 
                    value={formData.passport} 
                    onChange={(v) => handleManualFieldUpdate('passport', v.toUpperCase())} 
                    placeholder="Contoh: X1234567 (Opsional jika non-perjalanan)" 
                    sourceTag={autoFilledSources.passport}
                  />
                  <Input 
                    icon={<Hash size={18}/>} 
                    label="NPWP" 
                    value={formData.npwp} 
                    onChange={(v) => handleUpdate('npwp', v)} 
                    placeholder="Nomor NPWP (Opsional)" 
                  />
                  <Input 
                    icon={<MapPin size={18}/>} 
                    label="Tempat Lahir" 
                    value={formData.pob} 
                    onChange={(v) => handleManualFieldUpdate('pob', v)} 
                    placeholder="Contoh: Sukabumi" 
                    sourceTag={autoFilledSources.pob}
                    required 
                  />
                  
                  {/* Tanggal Lahir (Calendar Picker) */}
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-bold text-slate-700 pl-1 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <span>Tanggal Lahir</span>
                        <span className="text-red-500">*</span>
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">Format: DD/MM/YYYY</span>
                    </label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <CalendarIcon size={18} />
                      </div>
                      <input 
                        type="date" 
                        value={formData.dob} 
                        onChange={(e) => handleManualFieldUpdate('dob', e.target.value)}
                        className="w-full h-[54px] lg:h-12 bg-white border border-slate-200 rounded-[16px] lg:rounded-xl pl-12 pr-4 text-[14px] font-bold text-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all cursor-pointer"
                        required
                      />
                    </div>
                  </div>

                  {/* Jenis Kelamin */}
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-bold text-slate-700 pl-1 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1">
                        <span>Jenis Kelamin</span>
                        <span className="text-red-500">*</span>
                      </span>
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => handleManualFieldUpdate('gender', e.target.value)}
                      className="w-full h-[54px] lg:h-12 bg-white border border-slate-200 rounded-[16px] lg:rounded-xl px-4 text-[14px] font-bold text-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all cursor-pointer"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  <Input 
                    icon={<Briefcase size={18}/>} 
                    label="Pekerjaan" 
                    value={formData.occupation} 
                    onChange={(v) => handleManualFieldUpdate('occupation', v)} 
                    placeholder="Contoh: Karyawan Swasta / Wiraswasta" 
                    sourceTag={autoFilledSources.occupation}
                    required 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-x-5 lg:gap-y-4">
                  <Input 
                    icon={<Phone size={18}/>} 
                    label="Nomor WhatsApp / HP" 
                    type="tel" 
                    value={formData.handphone} 
                    onChange={(v) => handleUpdate('handphone', v)} 
                    placeholder="081234567890" 
                    required 
                  />
                  <Input 
                    icon={<Mail size={18}/>} 
                    label="Alamat Email" 
                    type="email" 
                    value={formData.email} 
                    onChange={(v) => handleUpdate('email', v)} 
                    placeholder="nama@email.com" 
                  />
                </div>

                <Input 
                  icon={<MapPin size={18}/>} 
                  label="Alamat Lengkap Sesuai KTP" 
                  value={formData.address} 
                  onChange={(v) => handleManualFieldUpdate('address', v)} 
                  placeholder="Jl. Pelabuhan II No. XX, Kota Sukabumi" 
                  sourceTag={autoFilledSources.address}
                  required 
                />

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-x-5">
                  {/* Tujuan Perjalanan / Vaksinasi */}
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-bold text-slate-700 pl-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span>Tujuan Perjalanan / Keperluan Vaksin</span>
                        <span className="text-[11px] font-medium text-slate-400">(Opsional)</span>
                      </span>
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors pointer-events-none">
                        <Plane size={18} />
                      </div>
                      <select 
                        className="w-full h-[54px] lg:h-12 bg-white border border-slate-200 rounded-[16px] lg:rounded-xl pl-12 pr-10 text-[14px] font-bold text-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all appearance-none cursor-pointer hover:border-slate-300"
                        value={formData.purpose}
                        onChange={(e) => handleUpdate('purpose', e.target.value)}
                      >
                        <option value="Kesehatan Pribadi / Vaksinasi Rutin">Kesehatan Pribadi / Vaksinasi Rutin (Non-Perjalanan)</option>
                        <option value="Umroh">Ibadah Umroh</option>
                        <option value="Haji">Ibadah Haji</option>
                        <option value="Kerja">Bekerja / Pekerja Migran</option>
                        <option value="Pendidikan">Pendidikan / Pelajar</option>
                        <option value="Wisata">Wisata / Liburan Internasional</option>
                        <option value="Dinas">Perjalanan Dinas / Bisnis</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <ChevronDown size={18} />
                      </div>
                    </div>
                  </div>

                  {/* 1. Tanggal Keberangkatan (Date picker kalender - Opsional jika bepergian) */}
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-bold text-slate-700 pl-1 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <span>Tanggal Keberangkatan</span>
                        <span className="text-[11px] font-medium text-slate-400">(Opsional)</span>
                      </span>
                      <span className="text-[11px] font-semibold text-blue-600 whitespace-nowrap">Pilih Kalender</span>
                    </label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none">
                        <CalendarIcon size={20} />
                      </div>
                      <input 
                        type="date"
                        value={formData.departureDate}
                        onChange={(e) => handleUpdate('departureDate', e.target.value)}
                        className="w-full h-[54px] lg:h-12 bg-white border border-slate-200 rounded-[16px] lg:rounded-xl pl-12 pr-4 text-[14px] font-bold text-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all cursor-pointer hover:border-slate-300"
                      />
                    </div>
                  </div>
                  </div>

                  {/* 2. Negara Tujuan (Searchable Dropdown seluruh negara di dunia A-Z) */}
                  <CountrySelect
                    value={formData.targetCountry}
                    onChange={(val) => handleUpdate('targetCountry', val)}
                    required={false}
                  />

                  {/* Travel & Agen (untuk kelengkapan dokumen resmi permohonan) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-x-5">
                    <Input 
                      icon={<Building size={18}/>} 
                      label="Nama Travel / Agen" 
                      value={formData.travelName} 
                      onChange={(v) => handleUpdate('travelName', v)} 
                      placeholder="Contoh: PT. Al-Mulk Tour & Travel (Opsional)" 
                    />
                    <Input 
                      icon={<MapPin size={18}/>} 
                      label="Alamat Travel / Agen" 
                      value={formData.travelAddress} 
                      onChange={(v) => handleUpdate('travelAddress', v)} 
                      placeholder="Kota Sukabumi (Opsional)" 
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAHAP 3: VAKSIN & JADWAL */}
          {step === 3 && (
            <motion.div 
              key="step3" 
              initial={{ opacity: 0, x: 15 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -15 }} 
              className="flex-1 flex flex-col gap-5"
            >
              {/* Vaksin Selection Section */}
              <div className="bg-white p-5 sm:p-6 lg:p-8 rounded-[28px] lg:rounded-3xl shadow-[0_10px_35px_-5px_rgba(15,23,42,0.08),0_4px_14px_-2px_rgba(15,23,42,0.04)] border border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                      <Syringe size={18} className="text-blue-600" />
                      <span>Pilih Jenis Vaksinasi Internasional</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      Bisa memilih lebih dari 1 jenis vaksin sesuai tujuan perjalanan ({formData.targetCountry}).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button" 
                      onClick={selectAllAvailableVaccines}
                      className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    {formData.selectedVaccines.length > 0 && (
                      <button 
                        type="button" 
                        onClick={clearVaccineSelection}
                        className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Banner Promo Paket Bundling Meningitis + Polio */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/90 rounded-2xl p-3.5 flex items-center justify-between text-xs shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                      <Sparkles size={16} />
                    </div>
                    <div>
                      <h5 className="font-extrabold text-emerald-950">Promo Paket Bundling Umroh & Haji</h5>
                      <p className="text-[11px] text-emerald-700">Meningitis + Polio hanya <strong>Rp525.000</strong> (Normal Rp630.000, Hemat Rp105.000)</p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-block px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-lg">
                    HEMAT Rp105.000
                  </span>
                </div>

                {/* Warning bila ada vaksin yang sedang kosong */}
                {outOfStockVaccines.length > 0 && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-900 font-semibold">
                    <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      Stok sedang kosong: <strong>{outOfStockVaccines.map(v => v.name).join(', ')}</strong>. Vaksin tersebut sementara tidak dapat dipilih untuk pendaftaran.
                    </span>
                  </div>
                )}

                {/* List of Vaccines */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {displayVaccines.map(v => {
                    const isOutOfStock = (Number(v.stock) || 0) <= 0;
                    const isSelected = formData.selectedVaccines.includes(v.id);

                    return (
                      <div 
                        key={v.id} 
                        onClick={() => {
                          if (!isOutOfStock) toggleVaccineSelection(v.id);
                        }}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                          isOutOfStock
                            ? 'opacity-65 border-rose-200 bg-rose-50/40 cursor-not-allowed'
                            : isSelected
                            ? 'border-blue-600 bg-blue-50/30 ring-2 ring-blue-500/10'
                            : 'border-slate-100 hover:border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h4 className="font-extrabold text-slate-900 text-sm">
                              {v.name
                                .replace('(Menveo)', '(Menivax ACWY)')
                                .replace('(OPV/IPV)', '(IPV)')
                                .replace('(Vaxigrip)', '(Flubio)')}
                            </h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                isOutOfStock
                                  ? 'text-rose-700 bg-rose-100 border-rose-200'
                                  : 'text-emerald-700 bg-emerald-50 border-emerald-100'
                              }`}
                            >
                              {isOutOfStock ? 'Stok Sedang Kosong' : `Stok: ${v.stock}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{v.description}</p>
                          <p className="text-xs font-black text-blue-700 mt-2">
                            Rp{v.price.toLocaleString('id-ID')}
                          </p>
                        </div>

                        <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                          isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'
                        }`}>
                          {isSelected && <Check size={14} strokeWidth={3} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Jadwal Pelayanan (Senin - Jum'at, 08.00 - 14.00 WIB) */}
              <div className="bg-white p-5 sm:p-6 lg:p-8 rounded-[28px] lg:rounded-3xl shadow-[0_10px_35px_-5px_rgba(15,23,42,0.08),0_4px_14px_-2px_rgba(15,23,42,0.04)] border border-slate-200/80 space-y-4">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                      <Clock size={18} className="text-blue-600" />
                      <span>Jadwal Kedatangan Vaksinasi</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      Layanan: <strong className="text-slate-700">Senin s/d Jum'at, 08.00 - 14.00 WIB</strong>
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                    RSUD Al-Mulk
                  </span>
                </div>

                {/* Pilih Tanggal (Hari Kerja) */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700">Pilih Tanggal Kedatangan:</label>
                  <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 lg:grid lg:grid-cols-8 lg:overflow-visible lg:mx-0 lg:px-0">
                    {availableDates.map((date, idx) => {
                      const formatted = format(date, 'yyyy-MM-dd');
                      const isActive = formData.selectedDate === formatted;
                      const dayName = format(date, 'EEEE', { locale: id });

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleUpdate('selectedDate', formatted)}
                          className={`shrink-0 w-[74px] h-[90px] lg:w-auto lg:h-[84px] rounded-2xl flex flex-col items-center justify-center border-2 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                              : 'bg-white border-slate-100 text-slate-600 hover:border-slate-200'
                          }`}
                        >
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                            {dayName.substring(0, 3)}
                          </span>
                          <span className="text-xl font-black leading-none my-1">
                            {format(date, 'd')}
                          </span>
                          <span className={`text-[10px] font-semibold ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                            {format(date, 'MMM', { locale: id })}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 font-medium">Atau kalender mandiri (bisa tanggal mundur / susulan):</span>
                      <input
                        type="date"
                        value={formData.selectedDate}
                        onChange={handleCustomDateChange}
                        className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 outline-none focus:border-blue-500 cursor-pointer"
                      />
                    </div>
                    {formData.selectedDate && formData.selectedDate < format(new Date(), 'yyyy-MM-dd') && (() => {
                      const [py, pm, pd] = formData.selectedDate.split('-').map(Number);
                      const isCompleteDate = Boolean(py && py >= 1900 && pm && pd);
                      if (!isCompleteDate) return null;
                      const dayNum = new Date(py, pm - 1, pd).getDay();
                      const isWeekend = dayNum === 0 || dayNum === 6;
                      return (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                          <AlertCircle size={14} className="shrink-0 text-amber-600" />
                          <span>
                            Mode Input Susulan: Tanggal kedatangan dipilih ke belakang (<strong>{formatDisplayDate(formData.selectedDate, 'EEEE, d MMMM yyyy')}</strong>)
                            {isWeekend ? ' — hari akhir pekan tetap diizinkan untuk input susulan.' : '.'}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Pilih Jam Layanan (08:00 - 14:00 WIB) */}
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-700">Pilih Jam Layanan (08.00 - 14.00 WIB):</label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {availableTimeSlots.map((slot) => {
                      const isActive = formData.selectedTime === slot.label;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          onClick={() => handleUpdate('selectedTime', slot.label)}
                          className={`h-11 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                            isActive
                              ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                              : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Ringkasan Total Biaya */}
              <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white p-5 rounded-[28px] shadow-lg space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-300">Total Biaya ({formData.selectedVaccines.length} Vaksin):</span>
                  <div className="text-right">
                    {isBundlingMeningitisPolio && (
                      <span className="line-through text-slate-400 text-xs mr-2 font-normal">
                        Rp{(selectedVaccinesList.reduce((sum, v) => sum + (v.price || 0), 0)).toLocaleString('id-ID')}
                      </span>
                    )}
                    <span className="font-black text-lg text-emerald-400">
                      Rp{totalVaccinePrice.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                {isBundlingMeningitisPolio && (
                  <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={13} className="text-emerald-400" />
                      <span>Paket Bundling (Meningitis + Polio) Aktif</span>
                    </span>
                    <span className="text-emerald-300 font-extrabold text-[11px]">Hemat Rp105.000</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-xs border-t border-white/10 pt-2">
                  <span className="text-slate-300">Jadwal Vaksin:</span>
                  <span className="font-bold text-white">
                    {formData.selectedDate || 'Belum dipilih'} {formData.selectedTime ? `• ${formData.selectedTime}` : ''}
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAHAP 4: BOOKING BERHASIL! */}
          {step === 4 && (
            <motion.div 
              key="step4" 
              initial={{ opacity: 0, scale: 0.96 }} 
              animate={{ opacity: 1, scale: 1 }} 
              className="flex-1 flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="w-24 h-24 bg-gradient-to-tr from-emerald-500 to-teal-500 text-white rounded-3xl flex items-center justify-center shadow-xl shadow-emerald-500/20 mb-6">
                <CheckCircle2 size={48} strokeWidth={2.5} />
              </div>

              <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-2">
                Booking Berhasil Terdaftar!
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-sm leading-relaxed mb-4">
                Data pendaftaran vaksinasi Anda telah berhasil tersimpan. Silakan cek jadwal pelayanan Anda pada menu <strong>Jadwal</strong>.
              </p>

              <div className="w-full max-w-md mb-6 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5 text-left leading-relaxed">
                <AlertCircle size={16} className="shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Bila terdapat kesalahan penginputan data peserta, silakan hubungi Admin melalui tombol <strong>Chat Admin (WhatsApp)</strong> di pojok kanan bawah pada menu <strong>Jadwal</strong>.
                </span>
              </div>

              {/* Primary Action Buttons */}
              <div className="w-full max-w-md space-y-3">
                <button
                  onClick={() => navigate('/schedule')}
                  className="w-full h-14 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all cursor-pointer active:scale-95"
                >
                  <CalendarIcon size={18} />
                  <span>Lihat Jadwal</span>
                </button>

                <button
                  onClick={() => navigate('/home')}
                  className="w-full h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Kembali ke Beranda
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>

        {step < 4 && renderFloatingStepNav()}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
  divider = false
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  divider?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 ${divider ? 'pt-5 lg:pt-6 border-t border-slate-100' : 'pb-1'}`}>
      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="font-extrabold text-slate-800 text-[15px] leading-tight">{title}</h3>
        {subtitle && (
          <p className="text-[12px] text-slate-500 font-medium mt-0.5 leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

function SummaryRow({ label, value, mono = false }: { label: string; value?: string; mono?: boolean }) {
  const isEmpty = !value || value.trim() === '';
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-b-0">
      <span className="text-[12px] text-slate-500 font-medium shrink-0">{label}</span>
      <span
        className={`text-[12px] text-right break-words min-w-0 ${
          isEmpty ? 'text-slate-300 font-medium italic' : 'text-slate-800 font-bold'
        } ${mono && !isEmpty ? 'font-mono tracking-tight' : ''}`}
      >
        {isEmpty ? 'Belum diisi' : value}
      </span>
    </div>
  );
}

function Input({ 
  label, 
  value, 
  onChange, 
  type = "text", 
  inputMode,
  icon, 
  placeholder,
  sourceTag,
  required = false
}: { 
  label: string, 
  value: string, 
  onChange: (val: string) => void, 
  type?: string, 
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'],
  icon?: React.ReactNode, 
  placeholder?: string,
  sourceTag?: IdentityDocType,
  required?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-bold text-slate-700 pl-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
        </span>
      </label>
      <div className="relative group">
        {icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors pointer-events-none">
            {icon}
          </div>
        )}
        <input 
          type={type} 
          inputMode={inputMode}
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          className={`w-full h-[54px] lg:h-12 bg-white border border-slate-200 rounded-[16px] lg:rounded-xl text-[14px] font-bold text-slate-800 placeholder:text-slate-400/80 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all hover:border-slate-300 ${icon ? 'pl-[3.25rem] pr-4' : 'px-4'}`}
          placeholder={placeholder || `Masukkan ${label.toLowerCase()}`}
          required={required}
        />
      </div>
    </div>
  );
}

function Button({ children, disabled, onClick, className = '' }: { children: React.ReactNode, disabled?: boolean, onClick?: () => void, className?: string }) {
  return (
    <button 
      disabled={disabled}
      onClick={onClick}
      className={`w-full h-[54px] lg:h-12 rounded-[20px] font-extrabold text-[15px] tracking-[0.02em] transition-all overflow-hidden relative group active:scale-[0.98] flex items-center justify-center gap-2 ${
        disabled ? 'bg-slate-200 text-slate-400 shadow-none cursor-not-allowed' : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white shadow-[0_8px_25px_rgba(37,99,235,0.35)] hover:shadow-[0_12px_35px_rgba(37,99,235,0.45)] hover:-translate-y-0.5'
      } ${className}`}
    >
      {!disabled && (
         <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
      )}
      <span className="relative z-10 drop-shadow-sm">{children}</span>
    </button>
  );
}
