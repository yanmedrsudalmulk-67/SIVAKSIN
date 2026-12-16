import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Check, 
  Star, 
  MapPin, 
  Calendar, 
  Plane, 
  Syringe,
  Stethoscope,
  CalendarCheck,
  CheckCircle2,
  FileCheck2,
  User,
  Quote,
  Globe,
  FileText,
  QrCode,
  ChevronDown,
  RefreshCw,
  AlertCircle,
  X
} from './TravelStickerIcons';
import { useAppStore } from '../store/AppContext';

export function TravelLandingPage() {
  const navigate = useNavigate();
  const { vaccines, eicvStock } = useAppStore();

  // State stok realtime (auto-refresh setiap 20 detik dari backend lokal)
  const [liveVaccines, setLiveVaccines] = useState(vaccines || []);
  const [liveEicvStock, setLiveEicvStock] = useState<number>(eicvStock ?? 0);
  const [stockUpdatedAt, setStockUpdatedAt] = useState<string>('');
  const [isRefreshingStock, setIsRefreshingStock] = useState(false);

  useEffect(() => {
    setLiveVaccines(vaccines || []);
  }, [vaccines]);

  useEffect(() => {
    if (typeof eicvStock === 'number') {
      setLiveEicvStock(eicvStock);
    }
  }, [eicvStock]);

  const fetchLiveStocks = useCallback(async (manual = false) => {
    if (manual) setIsRefreshingStock(true);
    try {
      const [vacRes, setRes] = await Promise.all([
        fetch('/api/vaccines'),
        fetch('/api/settings'),
      ]);
      if (vacRes.ok) {
        const vacData = await vacRes.json();
        if (Array.isArray(vacData)) setLiveVaccines(vacData);
      }
      if (setRes.ok) {
        const settingsData = await setRes.json();
        if (typeof settingsData?.eicv_stock === 'number') {
          setLiveEicvStock(settingsData.eicv_stock);
        }
      }
      setStockUpdatedAt(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    } catch {
      // Tetap gunakan data stok terakhir dari store jika jaringan/server sedang tidak terjangkau
    } finally {
      if (manual) setIsRefreshingStock(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveStocks(false);
    const interval = setInterval(() => fetchLiveStocks(false), 20000);
    const onFocus = () => fetchLiveStocks(false);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [fetchLiveStocks]);

  const displayVaccines = liveVaccines.length > 0 ? liveVaccines : (vaccines || []);

  // Data Harga Dinamis Terintegrasi dari Menu Pengaturan Vaksin (AppContext)
  const vMeningitis = displayVaccines.find(v => v.id === 'v1' || v.name.toLowerCase().includes('meningitis'));
  const vPolio = displayVaccines.find(v => v.id === 'v2' || v.name.toLowerCase().includes('polio'));
  const vInfluenza = displayVaccines.find(v => v.id === 'v3' || v.name.toLowerCase().includes('influenza') || v.name.toLowerCase().includes('flu'));

  const priceMeningitis = vMeningitis?.price ?? 320000;
  const pricePolio = vPolio?.price ?? 310000;
  const priceInfluenza = vInfluenza?.price ?? 250000;

  // Paket Bundling Wajib Umroh (Meningitis + Polio)
  const normalBundlingTotal = priceMeningitis + pricePolio;
  const priceBundling = 525000;
  const bundlingDiscount = Math.max(0, normalBundlingTotal - priceBundling);

  // State Notifikasi Stok Kosong
  const [stockAlertModal, setStockAlertModal] = useState<string | null>(null);

  const isEicvEmpty = (Number(liveEicvStock) || 0) <= 0;
  const outOfStockVaccines = displayVaccines.filter(v => (Number(v.stock) || 0) <= 0);
  const allVaccinesEmpty = displayVaccines.length > 0 && outOfStockVaccines.length === displayVaccines.length;
  const isRegistrationBlocked = isEicvEmpty || allVaccinesEmpty;

  const getBlockedMessage = () => {
    const reasons: string[] = [];
    if (isEicvEmpty) reasons.push('Buku / Sertifikat E-ICV');
    if (allVaccinesEmpty) reasons.push('seluruh jenis vaksin');
    return `Mohon maaf, stok ${reasons.join(' dan ')} sedang kosong. Pendaftaran peserta sementara tidak dapat dilakukan hingga stok tersedia kembali.`;
  };

  const handleStartRegistration = () => {
    if (isRegistrationBlocked) {
      setStockAlertModal(getBlockedMessage());
      return;
    }
    navigate('/register');
  };

  const handleSelectPackage = (packageName: string) => {
    if (isRegistrationBlocked) {
      setStockAlertModal(getBlockedMessage());
      return;
    }
    const lowerPkg = packageName.toLowerCase();
    const missingForPkg: string[] = [];
    if ((lowerPkg.includes('meningitis') || lowerPkg.includes('umroh') || lowerPkg.includes('haji')) && (Number(vMeningitis?.stock) || 0) <= 0 && vMeningitis) {
      missingForPkg.push(vMeningitis.name);
    }
    if ((lowerPkg.includes('polio') || lowerPkg.includes('umroh') || lowerPkg.includes('haji')) && (Number(vPolio?.stock) || 0) <= 0 && vPolio) {
      missingForPkg.push(vPolio.name);
    }
    if (lowerPkg.includes('influenza') && (Number(vInfluenza?.stock) || 0) <= 0 && vInfluenza) {
      missingForPkg.push(vInfluenza.name);
    }
    if (missingForPkg.length > 0) {
      setStockAlertModal(`Mohon maaf, stok ${missingForPkg.join(' dan ')} sedang kosong. Paket ini sementara tidak dapat didaftarkan.`);
      return;
    }
    navigate(`/register?package=${encodeURIComponent(packageName)}`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-800 font-sans selection:bg-sky-200">
      
      {/* ========================================================================= */}
      {/* 1. HERO SECTION WITH 3D POP-UP BANNER (Full Viewport Height)              */}
      {/* Tema Warna: Deep Electric Cobalt Blue (#0038D1), Light Green (#A7FF00), */}
      {/* dan Pure White (#FFFFFF) dengan Blueprint Grid Pattern seperti referensi   */}
      {/* ========================================================================= */}
      <section 
        id="hero-section" 
        className="relative bg-gradient-to-b from-[#0038D1] via-[#0033BD] to-[#00299C] text-white min-h-screen flex flex-col justify-center pt-24 sm:pt-28 pb-16 sm:pb-14 overflow-hidden"
      >
        {/* Realistic Sky & Fluffy Clouds Background Layer (Exact Framed Clouds Matching Reference) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
          <img 
            src="/hero_sky_clouds_bg.jpg" 
            alt="Langit Biru Cerah & Awan Putih Alami" 
            className="w-full h-full object-cover object-center"
          />
          {/* Subtle gradient overlays to blend seamlessly with SIVAKSIN royal blue theme */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0038D1]/20 via-transparent to-[#0038D1]/10"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#0038D1]/20 via-transparent to-[#00299C]/50"></div>
        </div>

        {/* Background Atmospheric Glow */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#A7FF00]/10 rounded-full blur-3xl pointer-events-none z-10"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#0047FF]/30 rounded-full blur-3xl pointer-events-none z-10"></div>

        {/* Floating Animation Keyframes */}
        <style>{`
          @keyframes sivaksinFloat {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-9px); }
          }
          @keyframes planeForwardBack {
            0%   { transform: translateX(0px); }
            30%  { transform: translateX(7px); }
            60%  { transform: translateX(-3px); }
            100% { transform: translateX(0px); }
          }
          @keyframes btnJellyEffect {
            0%   { transform: scale(1, 1); }
            20%  { transform: scale(1.18, 0.82); }
            40%  { transform: scale(0.86, 1.14); }
            60%  { transform: scale(1.09, 0.93); }
            80%  { transform: scale(0.97, 1.03); }
            90%  { transform: scale(1.02, 0.98); }
            100% { transform: scale(1, 1); }
          }
          @keyframes vaccineMove {
            0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
            25% { transform: translate(2px, -2px) rotate(-14deg); }
            50% { transform: translate(0px, -1px) rotate(10deg); }
            75% { transform: translate(-1.5px, 1px) rotate(-6deg); }
          }
          .btn-jelly:hover, .btn-jelly:active {
            animation: btnJellyEffect 0.65s cubic-bezier(0.25, 0.46, 0.45, 0.94) both;
          }
        `}</style>

        {/* Hero Content Container (2-Column Grid on Desktop) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-30 w-full my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-8 items-center">
            
            {/* =================================================================== */}
            {/* LEFT COLUMN: Typography & CTA Buttons                               */}
            {/* =================================================================== */}
            <div className="lg:col-span-6 max-w-xl">
              
              {/* Big Bold Title */}
              <h1 className="font-['League_Spartan',sans-serif] text-[clamp(2.35rem,11.4vw,3.4rem)] sm:text-6xl lg:text-7xl font-black tracking-tight text-white uppercase leading-[1.03] drop-shadow-[0_4px_16px_rgba(0,35,140,0.45)]">
                <span className="block whitespace-nowrap">YOUR JOURNEY,</span>
                <span className="block whitespace-nowrap tracking-wide text-[#A7FF00]">
                  OUR CARE.
                </span>
              </h1>

              {/* High-Contrast Bold Editorial Italic Subtitle */}
              <p className="mt-2.5 sm:mt-3 font-['Crimson_Pro',Georgia,serif] italic font-extrabold text-[26px] sm:text-[34px] lg:text-[42px] leading-[1.1] text-white drop-shadow-[0_2px_12px_rgba(0,35,140,0.50)] tracking-tight">
                Travel Safe. Stay Protected.
              </p>

              {/* Subtext description */}
              <p className="mt-3 sm:mt-4 text-[13px] sm:text-base text-blue-50/95 leading-relaxed font-medium drop-shadow-[0_2px_8px_rgba(0,35,140,0.35)]">
                Perjalanan sehat dan aman dimulai dari sini. Layanan vaksinasi internasional untuk perjalanan luar negeri, Umroh dan Haji, serta penerbitan sertifikat <span className="whitespace-nowrap font-bold text-white">E-ICV</span> di RSUD Al-Mulk Kota Sukabumi.
              </p>

              {/* CTA Action Buttons: Tombol Daftar Vaksinasi (otomatis terblokir saat stok E-ICV / semua vaksin kosong) */}
              <div className="mt-6 sm:mt-7 flex flex-col items-start gap-2.5">
                <button
                  onClick={handleStartRegistration}
                  className={`btn-jelly inline-flex items-center gap-2.5 sm:gap-3 px-6 sm:px-9 py-3.5 sm:py-4 rounded-full transition-colors font-black text-sm sm:text-base tracking-wide cursor-pointer select-none ${
                    isRegistrationBlocked
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-900/30'
                      : 'bg-[#A7FF00] text-slate-950 hover:bg-[#97ea00]'
                  }`}
                >
                  <span>{isRegistrationBlocked ? 'Stok Sedang Kosong' : 'Daftar Vaksinasi'}</span>
                  {isRegistrationBlocked ? (
                    <AlertCircle size={18} />
                  ) : (
                    <span className="text-lg inline-block" style={{ animation: 'planeForwardBack 1.4s ease-in-out infinite' }}>✈</span>
                  )}
                </button>
                {isRegistrationBlocked && (
                  <p className="text-xs font-bold text-rose-100 bg-rose-900/45 border border-rose-300/40 backdrop-blur-xs px-3 py-1.5 rounded-xl">
                    Pendaftaran ditutup sementara karena stok {isEicvEmpty ? 'E-ICV' : ''}{isEicvEmpty && allVaccinesEmpty ? ' & ' : ''}{allVaccinesEmpty ? 'vaksin' : ''} sedang kosong.
                  </p>
                )}
              </div>

            </div>

            {/* =================================================================== */}
            {/* RIGHT COLUMN: 3D HERO BANNER (Menyatu Alami Tanpa Garis Card)       */}
            {/* Fitur: Pesawat 3D Real, Buku Kuning HD, Paspor RI, E-ICV HD, Vaksin */}
            {/* =================================================================== */}
            <div className="lg:col-span-6 flex items-center justify-center relative mt-0 sm:mt-8 lg:mt-0">
              
              {/* Outer 3D Scene Wrapper */}
              <div className="w-full max-w-[580px] lg:max-w-[620px] relative group select-none">
                
                {/* =============================================================== */}
                {/* 3D WHITE BROWSER CARD WINDOW                                    */}
                {/* Desain Card Keren dengan Frame Putih Elegan & Window Header    */}
                {/* =============================================================== */}
                <div className="w-full bg-white/95 backdrop-blur-md rounded-[38px] sm:rounded-[46px] p-2.5 sm:p-3.5 shadow-[0_28px_65px_rgba(0,56,209,0.28),0_12px_32px_rgba(15,23,42,0.12)] border-2 sm:border-[3px] border-white relative transition-all duration-500">
                  
                  {/* Browser Header Bar */}
                  <div className="flex items-center justify-between px-2.5 sm:px-4 pt-1.5 pb-2.5">
                    {/* 3 macOS style window action dots */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FF5F56] shadow-xs"></div>
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FFBD2E] shadow-xs"></div>
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#27C93F] shadow-xs"></div>
                    </div>

                    {/* Right Window Dots */}
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                    </div>
                  </div>

                  {/* Inner Image Canvas (Ka'bah Makkah, Menara & Langit - Bersih Tanpa Botol Vaksin Background) */}
                  <div className="w-full h-[240px] sm:h-[370px] lg:h-[400px] rounded-[24px] sm:rounded-[34px] overflow-hidden relative shadow-inner">
                    <img 
                      src="/makkah_kabah_vaccine_bg.jpg" 
                      alt="3D Ka'bah Makkah & Menara Masjid Suci"
                      className="w-full h-full object-cover object-center transform scale-100 group-hover:scale-105 transition-transform duration-700"
                    />

                    {/* Atmospheric Blue Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0038D1]/20 via-transparent to-transparent pointer-events-none"></div>
                  </div>
                </div>

                {/* =============================================================== */}
                {/* 1. PHOTOREALISTIC 3D POP-OUT AIRPLANE (DI DEPAN / TANPA GARIS)  */}
                {/* Posisi dinaikkan sedikit 1 baris sesuai permintaan user         */}
                {/* =============================================================== */}
                <div className="absolute -top-9 sm:-top-26 lg:-top-32 right-0 sm:-right-8 w-[88%] sm:w-[108%] lg:w-[110%] max-w-none pointer-events-none z-30 transition-transform duration-700 group-hover:scale-105 group-hover:-translate-y-2">
                  <img 
                    src="/airplane_photorealistic_3d.png" 
                    alt="Photorealistic 3D Commercial Passenger Jet Airliner" 
                    className="w-full h-auto object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.35)]"
                  />
                </div>

                {/* =============================================================== */}
                {/* 2. 3D DOKUMEN PERJALANAN (BUKU KUNING HD, PASPOR RI BARU, E-ICV)*/}
                {/* Diperkecil 1 angka proporsional sesuai permintaan user           */}
                {/* =============================================================== */}
                <div className="absolute -bottom-3 sm:-bottom-8 left-1 sm:-left-6 z-30 flex items-end select-none pointer-events-auto">
                  
                  {/* Layer A: Sertifikat Digital E-ICV SatuSehat HD (Gambar No. 3) */}
                  <div className="relative transform -rotate-10 hover:rotate-0 hover:scale-105 transition-all duration-300 drop-shadow-[0_16px_26px_rgba(15,23,42,0.35)] -mr-4 sm:-mr-6 mb-1.5 cursor-pointer group/eicv">
                    <img 
                      src="/eicv_cert_hd.jpg" 
                      alt="Sertifikat E-ICV Kemenkes RI SatuSehat Resmi" 
                      className="w-11 sm:w-20 lg:w-24 h-auto object-contain rounded-xl border border-sky-100/90 shadow-xl"
                    />
                  </div>

                  {/* Layer B: Paspor Resmi Republik Indonesia Baru (Gambar No. 4) */}
                  <div className="relative z-10 transform -rotate-3 hover:rotate-0 hover:scale-105 transition-all duration-300 drop-shadow-[0_18px_30px_rgba(15,23,42,0.40)] -mr-4 sm:-mr-6 mb-1 cursor-pointer group/passport">
                    <img 
                      src="/passport_indonesia_3d.png" 
                      alt="Paspor Baru Resmi Republik Indonesia Biometrik" 
                      className="w-13 sm:w-22 lg:w-26 h-auto object-contain drop-shadow-lg"
                    />
                  </div>

                  {/* Layer C: Buku Kuning ICV HD (Gambar No. 2 Resmi Kemenkes RI) */}
                  <div className="relative z-20 transform rotate-6 hover:rotate-0 hover:scale-105 transition-all duration-300 drop-shadow-[0_22px_38px_rgba(15,23,42,0.45)] drop-shadow-[0_0_18px_rgba(234,179,8,0.35)] cursor-pointer group/book">
                    <img 
                      src="/buku_kuning_hd.jpg" 
                      alt="Buku Kuning Vaksinasi Internasional Republik Indonesia HD" 
                      className="w-14 sm:w-26 lg:w-30 h-auto object-contain rounded-xl border-2 border-yellow-300/80 shadow-2xl"
                    />
                  </div>

                </div>

                {/* =============================================================== */}
                {/* 3. 3D VAKSIN RESMI: BOTOL MENINGITIS & POLIO + SPUIT MEDIS      */}
                {/* =============================================================== */}
                <div className="absolute -bottom-3 sm:-bottom-7 -right-1 sm:-right-6 z-30 pointer-events-none transition-transform duration-500 group-hover:scale-105">
                  <img 
                    src="/vaccine_meningitis_polio_3d.png" 
                    alt="3D Vaksin Meningitis & Polio Resmi Bersama Spuit" 
                    className="w-32 sm:w-52 lg:w-60 h-auto object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.35)]"
                  />
                </div>

                {/* =============================================================== */}
                {/* Badge 1: Legalitas Resmi Kemenkes RI - Melayang Turun Naik di Kiri */}
                <div 
                  className="absolute top-20 sm:top-24 lg:top-28 -left-8 sm:-left-12 lg:-left-16 bg-white/95 backdrop-blur-md px-2.5 py-2 rounded-xl shadow-[0_14px_30px_rgba(15,23,42,0.18)] border border-white text-slate-800 flex items-center gap-2 z-40 hidden sm:flex transition-transform select-none"
                  style={{ animation: 'sivaksinFloat 3.5s ease-in-out infinite' }}
                >
                  <img 
                    src="/kemenkes_logo_tight.png" 
                    alt="Logo Resmi Kemenkes RI" 
                    className="h-6 sm:h-7 w-auto object-contain shrink-0"
                  />
                  <div className="flex flex-col justify-center">
                    <span className="text-[8.5px] font-bold text-[#0038D1] uppercase tracking-wider block leading-tight">Legalitas Resmi</span>
                    <span className="text-[11px] sm:text-xs font-black text-slate-800 leading-tight mt-0.5">Kemenkes RI SatuSehat</span>
                  </div>
                </div>

                {/* Badge 2: Sertifikat Digital E-ICV Terintegrasi APIIK - Melayang di Kanan di Atas Botol Vaksin */}
                <div 
                  className="absolute bottom-32 sm:bottom-36 lg:bottom-42 -right-4 sm:-right-8 lg:-right-10 bg-white/95 backdrop-blur-md px-2.5 py-2 rounded-xl shadow-[0_14px_30px_rgba(15,23,42,0.18)] border border-white text-slate-800 flex items-center gap-2 z-40 hidden sm:flex transition-transform select-none"
                  style={{ animation: 'sivaksinFloat 3.8s ease-in-out infinite 0.9s' }}
                >
                  <div className="w-6 h-6 rounded-lg bg-[#A7FF00] text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                    <QrCode size={14} strokeWidth={2.4} />
                  </div>
                  <div className="flex flex-col justify-center">
                    <span className="text-[8.5px] font-bold text-[#0038D1] uppercase tracking-wider block leading-tight">SERTIFIKAT DIGITAL</span>
                    <span className="text-[11px] sm:text-xs font-black text-slate-800 leading-tight mt-0.5">E-ICV Terintegrasi APIIK</span>
                  </div>
                </div>

              </div>

            </div>

          </div>
        </div>

        {/* Subtle Floating Scroll Down Indicator */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-1 text-white/70 pointer-events-none select-none animate-bounce">
          <span className="text-[10px] tracking-widest uppercase font-bold text-sky-100">Scroll ke bawah</span>
          <ChevronDown size={16} className="text-white" />
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. KETERSEDIAAN STOK REALTIME WIDGET                                      */}
      {/* ========================================================================= */}
      <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-0">
        
        {/* Floating Card Outer Wrapper */}
        <div className="bg-white rounded-[28px] sm:rounded-[36px] shadow-[0_24px_60px_rgba(15,23,42,0.12),0_4px_16px_rgba(2,132,199,0.06)] border border-slate-100 p-3 sm:p-4 relative">
          
          {/* Real-Time Ketersediaan Stok E-ICV & Stok Vaksin Saat Ini */}
          <div className="relative overflow-visible rounded-[22px] sm:rounded-[26px] bg-gradient-to-r from-[#0038D1] via-[#0052FF] to-[#38BDF8] p-3.5 sm:p-5 shadow-[0_14px_34px_rgba(0,56,209,0.22)]">
            {/* Soft Atmospheric Glow Layers Matching Daftar Harga Vaksin */}
            <div className="absolute inset-0 rounded-[22px] sm:rounded-[26px] overflow-hidden pointer-events-none select-none z-0">
              <div className="absolute -top-16 -right-16 w-56 h-56 bg-[#A7FF00]/15 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-16 left-1/4 w-48 h-48 bg-sky-300/20 rounded-full blur-3xl"></div>
            </div>

            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6 sm:mb-7">
                <div className="inline-flex items-center gap-2 bg-[#A7FF00] text-slate-950 px-3.5 sm:px-4 py-2 rounded-full shadow-md shadow-[#A7FF00]/30">
                  <span className="inline-flex items-center justify-center shrink-0" style={{ animation: 'vaccineMove 1.8s ease-in-out infinite' }}>
                    <Syringe size={16} strokeWidth={2.5} className="text-slate-950" />
                  </span>
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-wide text-slate-950">
                    Ketersediaan Stok E-ICV &amp; Vaksin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchLiveStocks(true)}
                  disabled={isRefreshingStock}
                  className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-[#0038D1] hover:text-blue-800 hover:bg-sky-50 bg-white px-3 py-1.5 rounded-full border border-white/80 shadow-xs cursor-pointer disabled:opacity-60 transition-colors"
                  title="Perbarui stok sekarang"
                >
                  <RefreshCw size={12} className={isRefreshingStock ? 'animate-spin' : ''} />
                  <span>{stockUpdatedAt ? `Update ${stockUpdatedAt}` : 'Perbarui Stok'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-2.5 gap-y-6 sm:gap-3.5">
                {/* Kartu Stok Buku / Sertifikat E-ICV dengan 3D Pop-Up Sertifikat Asli & Efek Neumorphism */}
                {(() => {
                  const qty = Number(liveEicvStock) || 0;
                  const dotColor = qty <= 0 ? 'bg-rose-500' : qty <= 10 ? 'bg-amber-500' : 'bg-emerald-500';
                  const badgeStyle = qty <= 0
                    ? 'text-rose-700 bg-rose-50/95'
                    : qty <= 10
                      ? 'text-amber-700 bg-amber-50/95'
                      : 'text-emerald-700 bg-emerald-50/95';
                  return (
                    <div className="relative overflow-visible group/stock rounded-2xl bg-gradient-to-br from-white via-[#F7FAFF] to-[#EDF3FF] border border-white/95 px-3 py-3 sm:px-5 sm:py-4 min-h-[112px] sm:min-h-[126px] flex flex-col justify-between min-w-0 shadow-[inset_3px_3px_7px_rgba(255,255,255,0.96),inset_-4px_-4px_10px_rgba(148,176,220,0.30),0_12px_26px_-4px_rgba(0,25,110,0.24),0_4px_10px_rgba(0,40,150,0.12)] hover:-translate-y-1 hover:shadow-[inset_3px_3px_8px_rgba(255,255,255,1),inset_-4px_-4px_10px_rgba(148,176,220,0.34),0_16px_32px_-4px_rgba(0,25,110,0.28),0_6px_14px_rgba(0,40,150,0.14)] transition-all duration-300">
                      {/* 3D Pop-Up Sertifikat E-ICV Asli (Melayang Halus seperti Hero Section) */}
                      <div
                        className="absolute -top-3.5 right-1.5 sm:-top-4 sm:right-3 z-20 pointer-events-none select-none flex flex-col items-center"
                        style={{ animation: 'sivaksinFloat 3.6s ease-in-out infinite' }}
                      >
                        <div className="relative flex items-end">
                          <img
                            src="/buku_kuning_hd.jpg"
                            alt="Buku Kuning ICV Resmi"
                            className="w-[20px] sm:w-[30px] h-auto object-contain rounded-[4px] sm:rounded-[5px] border border-yellow-300/90 shadow-[0_6px_12px_rgba(15,23,42,0.26)] transform -rotate-[10deg] -mr-2.5 sm:-mr-3 mb-0.5 transition-transform duration-300 group-hover/stock:-rotate-[14deg]"
                          />
                          <img
                            src="/eicv_cert_hd.jpg"
                            alt="Sertifikat E-ICV Kemenkes RI"
                            className="relative z-10 w-[26px] sm:w-[40px] h-auto object-contain rounded-[5px] sm:rounded-[6px] border border-amber-200/90 shadow-[0_10px_18px_rgba(15,23,42,0.32)] transform rotate-[7deg] transition-transform duration-300 group-hover/stock:rotate-0 group-hover/stock:scale-110"
                          />
                        </div>
                        <div className="w-7 sm:w-10 h-1.5 mt-0.5 rounded-full bg-slate-900/20 blur-[3px]"></div>
                      </div>

                      <div className="pr-10 sm:pr-16">
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-tight sm:tracking-wide text-slate-700 leading-snug block">
                          E-ICV{' '}
                          <span className="font-bold normal-case tracking-normal text-[9px] sm:text-[11px] text-slate-500 block sm:inline leading-tight mt-0.5 sm:mt-0">
                            (Sertifikat Vaksinasi)
                          </span>
                        </span>
                      </div>
                      <div className="mt-2 flex items-baseline gap-1 sm:gap-1.5">
                        <span className="text-xl sm:text-3xl font-black leading-none text-slate-900">{qty}</span>
                        <span className="text-[10.5px] sm:text-xs font-bold text-slate-500">Unit</span>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full text-[9.5px] sm:text-[11px] font-bold mt-2 leading-tight shadow-[inset_1px_1px_2px_rgba(15,23,42,0.06),0_1px_2px_rgba(255,255,255,0.95)] ${badgeStyle}`}>
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}></span>
                        <span>{qty <= 0 ? 'Stok Habis' : qty <= 10 ? 'Menipis' : 'Tersedia'}</span>
                      </span>
                    </div>
                  );
                })()}

                {/* Kartu Stok Setiap Vaksin dengan Botol 3D Pop-Up Banner Seragam & Efek Neumorphism */}
                {displayVaccines.map((v) => {
                  const qty = Number(v.stock) || 0;
                  const lowerName = (v.name || '').toLowerCase();
                  const isMeningitis = v.id === 'v1' || lowerName.includes('meningitis');
                  const isPolio = v.id === 'v2' || lowerName.includes('polio') || lowerName.includes('ipv');
                  const isInfluenza = v.id === 'v3' || lowerName.includes('influenza') || lowerName.includes('flu');
                  const shortName = isMeningitis
                    ? 'Vaksin Meningitis'
                    : isPolio
                      ? 'Vaksin Polio (IPV)'
                      : isInfluenza
                        ? 'Vaksin Influenza'
                        : (lowerName.startsWith('vaksin') ? v.name : `Vaksin ${v.name}`);
                  const unitLabel = isPolio ? 'dosis' : 'vial';
                  const vialImgSrc = isPolio
                    ? '/assets/aistudio/Vaksin_Polio_Glossy_3D_Vial_12252e7e.png'
                    : isInfluenza
                      ? '/assets/aistudio/Vaksin_Influenza_Glossy_3D_Vial.png'
                      : '/assets/aistudio/Glossy_3D_Meningitis_Vaccine_Vial_d0ffed8a.png';
                  const tiltClass = isPolio ? '-rotate-[7deg]' : isInfluenza ? 'rotate-[6deg]' : 'rotate-[7deg]';
                  const floatAnim = isPolio
                    ? 'sivaksinFloat 3.8s ease-in-out infinite 0.55s'
                    : isInfluenza
                      ? 'sivaksinFloat 3.6s ease-in-out infinite 0.85s'
                      : 'sivaksinFloat 3.5s ease-in-out infinite 0.25s';
                  const badgeStyle = qty <= 0
                    ? 'text-rose-700 bg-rose-50/95'
                    : qty <= (isPolio ? 10 : 5)
                      ? 'text-amber-700 bg-amber-50/95'
                      : 'text-emerald-700 bg-emerald-50/95';
                  const dotColor = qty <= 0
                    ? 'bg-rose-500'
                    : qty <= (isPolio ? 10 : 5)
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                  return (
                    <div key={v.id} className="relative overflow-visible group/stock rounded-2xl bg-gradient-to-br from-white via-[#F7FAFF] to-[#EDF3FF] border border-white/95 px-3 py-3 sm:px-5 sm:py-4 min-h-[112px] sm:min-h-[126px] flex flex-col justify-between min-w-0 shadow-[inset_3px_3px_7px_rgba(255,255,255,0.96),inset_-4px_-4px_10px_rgba(148,176,220,0.30),0_12px_26px_-4px_rgba(0,25,110,0.24),0_4px_10px_rgba(0,40,150,0.12)] hover:-translate-y-1 hover:shadow-[inset_3px_3px_8px_rgba(255,255,255,1),inset_-4px_-4px_10px_rgba(148,176,220,0.34),0_16px_32px_-4px_rgba(0,25,110,0.28),0_6px_14px_rgba(0,40,150,0.14)] transition-all duration-300">
                      {/* 3D Pop-Up Glossy Vaccine Vial (Ukuran Seragam 1024x1536 untuk Meningitis, Polio, Influenza) */}
                      <div
                        className="absolute -top-4 right-1.5 sm:-top-5 sm:right-3 z-20 pointer-events-none select-none flex flex-col items-center"
                        style={{ animation: floatAnim }}
                      >
                        <img
                          src={vialImgSrc}
                          alt={`Botol 3D ${shortName}`}
                          className={`w-[34px] sm:w-[44px] h-auto object-contain transform ${tiltClass} group-hover/stock:rotate-0 group-hover/stock:scale-110 transition-all duration-300 drop-shadow-[0_12px_18px_rgba(15,23,42,0.30)]`}
                        />
                        <div className="w-6 sm:w-9 h-1.5 -mt-1 rounded-full bg-slate-900/20 blur-[3px]"></div>
                      </div>

                      <div className="pr-8 sm:pr-12">
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-tight sm:tracking-wide text-slate-700 leading-snug block" title={v.name}>
                          {shortName}
                        </span>
                      </div>
                      <div className="mt-2 flex items-baseline gap-1 sm:gap-1.5">
                        <span className="text-xl sm:text-3xl font-black leading-none text-slate-900">{qty}</span>
                        <span className="text-[10.5px] sm:text-xs font-bold text-slate-500">{unitLabel}</span>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full text-[9.5px] sm:text-[11px] font-bold mt-2 leading-tight shadow-[inset_1px_1px_2px_rgba(15,23,42,0.06),0_1px_2px_rgba(255,255,255,0.95)] ${badgeStyle}`}>
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}></span>
                        <span>{qty <= 0 ? 'Stok Habis' : qty <= (isPolio ? 10 : 5) ? 'Menipis' : 'Tersedia'}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Notifikasi Peringatan Otomatis Bila Stok Vaksin / E-ICV Kosong */}
          {(isRegistrationBlocked || outOfStockVaccines.length > 0) && (
            <div className="mt-3">
              <div
                className={`rounded-2xl border px-3.5 py-2.5 flex items-start gap-2.5 text-xs font-semibold ${
                  isRegistrationBlocked
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <AlertCircle
                  size={16}
                  className={`shrink-0 mt-0.5 ${isRegistrationBlocked ? 'text-rose-600' : 'text-amber-600'}`}
                />
                <div className="leading-snug">
                  {isRegistrationBlocked ? (
                    <span>
                      <strong>Pendaftaran Ditutup Sementara — Stok Sedang Kosong:</strong>{' '}
                      {getBlockedMessage()}
                    </span>
                  ) : (
                    <span>
                      <strong>Perhatian Stok Kosong:</strong>{' '}
                      {outOfStockVaccines.map(v => v.name).join(', ')} saat ini sedang habis dan sementara tidak dapat didaftarkan.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* Modal Notifikasi Stok Sedang Kosong */}
      {stockAlertModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-rose-100 overflow-hidden">
            <div className="bg-gradient-to-r from-rose-600 to-red-600 px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/20 rounded-xl">
                  <AlertCircle size={18} />
                </div>
                <h3 className="font-black text-sm">Stok Sedang Kosong</h3>
              </div>
              <button
                type="button"
                onClick={() => setStockAlertModal(null)}
                className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                {stockAlertModal}
              </p>
              <button
                type="button"
                onClick={() => setStockAlertModal(null)}
                className="w-full py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. VALUE PROPOSITION: 4 FEATURE CARDS                                     */}
      {/* Tema: Card Biru, Tulisan Putih, Card Icon Hijau, Isi Icon Hitam           */}
      {/* ========================================================================= */}
      <section id="value-propositions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-8">
        {/* Section Heading untuk 4 Card Layanan Unggulan */}
        <div className="flex flex-col items-center text-center mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-wide uppercase">
            KEUNGGULAN LAYANAN KAMI
          </h2>
          <div className="w-16 h-1 bg-[#A7FF00] rounded-full mt-2"></div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-3 max-w-3xl leading-relaxed">
            Standar pelayanan vaksinasi internasional yang aman, terjadwal, dan terintegrasi resmi
            <br className="hidden sm:inline" />{' '}
            di RSUD Al-Mulk Kota Sukabumi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          
          {/* Feature 1: Layanan Vaksinasi Internasional */}
          <div className="bg-[#0038D1] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,56,209,0.25)] border border-white/10 flex flex-col items-start gap-4 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-15 h-15 rounded-2xl bg-[#A7FF00] flex items-center justify-center shadow-md shadow-[#A7FF00]/25 group-hover:scale-110 transition-transform">
              <Syringe size={32} strokeWidth={2.5} className="text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-tight">Layanan Vaksinasi Internasional</h3>
              <p className="text-xs text-blue-100 font-medium mt-1 leading-relaxed">
                Melayani vaksinasi Meningitis, Polio, dan Influenza sesuai kebutuhan perjalanan serta indikasi medis.
              </p>
            </div>
          </div>

          {/* Feature 2: Skrining Medis & Keselamatan */}
          <div className="bg-[#0038D1] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,56,209,0.25)] border border-white/10 flex flex-col items-start gap-4 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-15 h-15 rounded-2xl bg-[#A7FF00] flex items-center justify-center shadow-md shadow-[#A7FF00]/25 group-hover:scale-110 transition-transform">
              <Stethoscope size={32} strokeWidth={2.5} className="text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-tight">Skrining Medis & Keselamatan</h3>
              <p className="text-xs text-blue-100 font-medium mt-1 leading-relaxed">
                Pemeriksaan kesehatan oleh dokter sebelum vaksinasi untuk memastikan kelayakan dan keamanan peserta.
              </p>
            </div>
          </div>

          {/* Feature 3: Pendaftaran & Jadwal Online */}
          <div className="bg-[#0038D1] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,56,209,0.25)] border border-white/10 flex flex-col items-start gap-4 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-15 h-15 rounded-2xl bg-[#A7FF00] flex items-center justify-center shadow-md shadow-[#A7FF00]/25 group-hover:scale-110 transition-transform">
              <CalendarCheck size={32} strokeWidth={2.5} className="text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-tight">Pendaftaran & Jadwal Online</h3>
              <p className="text-xs text-blue-100 font-medium mt-1 leading-relaxed">
                Pendaftaran melalui SIPRAJA untuk memudahkan peserta mengakses layanan dan menentukan jadwal vaksinasi.
              </p>
            </div>
          </div>

          {/* Feature 4: Sertifikat Vaksinasi E-ICV */}
          <div className="bg-[#0038D1] rounded-3xl p-6 shadow-[0_16px_36px_rgba(0,56,209,0.25)] border border-white/10 flex flex-col items-start gap-4 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="w-15 h-15 rounded-2xl bg-[#A7FF00] flex items-center justify-center shadow-md shadow-[#A7FF00]/25 group-hover:scale-110 transition-transform">
              <FileCheck2 size={32} strokeWidth={2.5} className="text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-tight">Sertifikat Vaksinasi E-ICV</h3>
              <p className="text-xs text-blue-100 font-medium mt-1 leading-relaxed">
                Penerbitan sertifikat vaksinasi internasional elektronik melalui sistem APIIK sesuai ketentuan yang berlaku.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. POPULAR PACKAGES SECTION                                               */}
      {/* ========================================================================= */}
      <section id="popular-packages" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Section Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase">
              POPULAR PACKAGES
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Pilihan paket vaksinasi perjalanan internasional terpopuler jamaah Sukabumi.
            </p>
          </div>
          
          <button 
            onClick={() => navigate('/register')}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0038D1] hover:text-[#002DB3] transition-colors cursor-pointer group"
          >
            <span>View All Packages</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* 4 Popular Package Cards Grid matching Image */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Card 1: Greek Islands Escape (Segera Hadir) */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-[0_16px_36px_rgba(2,132,199,0.06)] border border-slate-100 flex flex-col justify-between transition-all duration-300 group">
            <div>
              <div className="h-72 sm:h-80 w-full overflow-hidden relative bg-slate-100">
                <img
                  src="https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=800&q=80"
                  alt="Greek Islands Escape"
                  className="w-full h-full object-cover brightness-[0.82] grayscale-[25%] group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-slate-900/10 to-transparent pointer-events-none"></div>
                <span className="absolute top-3 left-3 bg-white/90 text-slate-800 px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Eropa & Mediterania
                </span>
                <span className="absolute top-3 right-3 bg-slate-900/80 text-white border border-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Segera Hadir
                </span>
              </div>

              <div className="p-5">
                <h3 className="text-base font-black text-slate-700">
                  Greek Islands Escape
                </h3>

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mt-1.5">
                  <span className="flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" />
                    Greece
                  </span>
                  <span>Layanan Segera Hadir</span>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2.5 border-t border-slate-100/80 flex items-center justify-between gap-2">
              <div>
                <div className="text-base sm:text-lg font-black text-slate-500 leading-tight">Segera Hadir</div>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Belum tersedia saat ini</span>
              </div>

              <button
                type="button"
                disabled
                className="w-9 h-9 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center cursor-not-allowed shrink-0"
                title="Segera Hadir — layanan belum tersedia"
                aria-label="Segera Hadir"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* Card 2: Paket Bundling Umroh (Poster Makkah & Umrah Air Penuh Rapi) */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-[0_18px_42px_rgba(0,56,209,0.14)] border-2 border-[#0038D1]/20 ring-2 ring-[#A7FF00]/50 flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
            <div>
              <div className="h-72 sm:h-80 w-full overflow-hidden relative bg-white">
                <img
                  src="/makkah_umrah_poster.jpg"
                  alt="Paket Umroh Makkah - Umrah Air"
                  className="w-full h-full object-cover object-[center_45%] scale-[1.06] group-hover:scale-110 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 bg-[#A7FF00] text-slate-950 px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Paket Bundling Umroh
                </span>
                <span className="absolute top-3 right-3 bg-emerald-600 text-white px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Tersedia
                </span>
              </div>

              <div className="p-5">
                <h3 className="text-base font-black text-slate-900 group-hover:text-[#0038D1] transition-colors">
                  Paket Umroh Makkah
                </h3>

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mt-1.5">
                  <span className="flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" />
                    Makkah, Arab Saudi
                  </span>
                  <span>✈ Meningitis + Polio</span>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2 border-t border-slate-100/80 flex items-center justify-between">
              <div>
                <div className="text-xl font-black text-[#0038D1]">Rp 525.000</div>
                <span className="text-[10px] text-slate-400 font-semibold block -mt-0.5 whitespace-nowrap">Per Peserta (ICV & e-ICV)</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs font-black text-amber-500 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200/50">
                  <Star size={12} fill="#F59E0B" className="text-amber-500" />
                  <span>4.9</span>
                </div>

                <button
                  onClick={() => handleSelectPackage('Paket Umroh Makkah / Bundling Meningitis + Polio')}
                  className="w-9 h-9 rounded-full bg-[#A7FF00] text-slate-950 hover:bg-[#97ea00] hover:scale-105 transition-all flex items-center justify-center cursor-pointer shadow-xs"
                  title="Pilih Paket Ini"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Canadian Rockies (Segera Hadir) */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-[0_16px_36px_rgba(2,132,199,0.06)] border border-slate-100 flex flex-col justify-between transition-all duration-300 group">
            <div>
              <div className="h-72 sm:h-80 w-full overflow-hidden relative bg-slate-100">
                <img
                  src="https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=800&q=80"
                  alt="Canadian Rockies"
                  className="w-full h-full object-cover brightness-[0.82] grayscale-[25%] group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-slate-900/10 to-transparent pointer-events-none"></div>
                <span className="absolute top-3 left-3 bg-white/90 text-slate-800 px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Komplit Umroh & Haji
                </span>
                <span className="absolute top-3 right-3 bg-slate-900/80 text-white border border-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Segera Hadir
                </span>
              </div>

              <div className="p-5">
                <h3 className="text-base font-black text-slate-700">
                  Canadian Rockies
                </h3>

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mt-1.5">
                  <span className="flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" />
                    Canada
                  </span>
                  <span>Layanan Segera Hadir</span>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2.5 border-t border-slate-100/80 flex items-center justify-between gap-2">
              <div>
                <div className="text-base sm:text-lg font-black text-slate-500 leading-tight">Segera Hadir</div>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Belum tersedia saat ini</span>
              </div>

              <button
                type="button"
                disabled
                className="w-9 h-9 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center cursor-not-allowed shrink-0"
                title="Segera Hadir — layanan belum tersedia"
                aria-label="Segera Hadir"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* Card 4: Japan Discovery (Segera Hadir) */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-[0_16px_36px_rgba(2,132,199,0.06)] border border-slate-100 flex flex-col justify-between transition-all duration-300 group">
            <div>
              <div className="h-72 sm:h-80 w-full overflow-hidden relative bg-slate-100">
                <img
                  src="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80"
                  alt="Japan Discovery"
                  className="w-full h-full object-cover brightness-[0.82] grayscale-[25%] group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-slate-900/10 to-transparent pointer-events-none"></div>
                <span className="absolute top-3 left-3 bg-white/90 text-slate-800 px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Asia Timur & Flubio
                </span>
                <span className="absolute top-3 right-3 bg-slate-900/80 text-white border border-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-black shadow-xs">
                  Segera Hadir
                </span>
              </div>

              <div className="p-5">
                <h3 className="text-base font-black text-slate-700">
                  Japan Discovery
                </h3>

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mt-1.5">
                  <span className="flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" />
                    Japan
                  </span>
                  <span>Layanan Segera Hadir</span>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2.5 border-t border-slate-100/80 flex items-center justify-between gap-2">
              <div>
                <div className="text-base sm:text-lg font-black text-slate-500 leading-tight">Segera Hadir</div>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Belum tersedia saat ini</span>
              </div>

              <button
                type="button"
                disabled
                className="w-9 h-9 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center cursor-not-allowed shrink-0"
                title="Segera Hadir — layanan belum tersedia"
                aria-label="Segera Hadir"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. DAFTAR HARGA VAKSIN SECTION                                           */}
      {/* Sesuai Permintaan User: 3 Vaksin (Meningitis, Polio, Influenza)          */}
      {/* ========================================================================= */}
      <section id="pricing-details" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-0">
        
        {/* Outer Container with Blue Gradient and 4 Vaccine Cards (overflow-visible for 3D Pop-Out effect) */}
        <div className="bg-gradient-to-r from-[#0038D1] via-[#0052FF] to-[#38BDF8] rounded-[36px] p-6 lg:p-10 shadow-[0_24px_60px_rgba(2,132,199,0.20)] relative overflow-visible">
          
          {/* Clipped inner atmospheric glow layer matching Hero Banner depth */}
          <div className="absolute inset-0 rounded-[36px] overflow-hidden pointer-events-none select-none z-0">
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#A7FF00]/15 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-24 left-1/3 w-72 h-72 bg-sky-300/20 rounded-full blur-3xl"></div>
          </div>

          {/* Header row inside the card */}
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6 text-white">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-wider">
                DAFTAR HARGA VAKSIN
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 font-medium">
                Tarif resmi pelayanan vaksinasi internasional & penerbitan sertifikat E-ICV RSUD Al-Mulk Kota Sukabumi.
              </p>
            </div>
          </div>

          {/* 4 Vaccine Pricing Cards (Sleek, Compact, & Perfectly Aligned) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
            
            {/* 1. Vaksin Meningitis */}
            <div className="bg-white rounded-[24px] p-5 text-slate-800 shadow-xl flex flex-col justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div>
                <div className="h-6 flex items-center">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#A7FF00] text-slate-950 shadow-xs">
                    Wajib Umroh & Haji
                  </span>
                </div>

                <div className="mt-2 h-12 flex flex-col justify-start">
                  <h3 className="text-lg font-black text-slate-900 leading-tight">Vaksin Meningitis</h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">Meningokokus ACWY (Menivax ACWY / Quadrivalent)</p>
                </div>

                <div className="my-3 pb-2.5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1 h-9">
                    <span className="text-sm font-bold text-slate-500">Rp</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{priceMeningitis.toLocaleString('id-ID')}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium block mt-0.5 h-4 leading-tight truncate">Per Dosis / Peserta (Termasuk ICV)</span>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-600 font-medium">
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Perlindungan radang selaput otak (Meningokokus A, C, W135, Y)</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Masa berlaku kekebalan 3 hingga 5 tahun</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Termasuk Buku Kuning Fisik (ICV) & E-ICV SatuSehat</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Wajib bagi seluruh jamaah Umroh & Haji</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => navigate('/register?vaccine=Meningitis')}
                  className="w-full py-2.5 rounded-full bg-[#A7FF00] text-slate-950 hover:bg-[#97ea00] transition-all text-xs font-black shadow-md shadow-[#A7FF00]/30 hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Pilih Vaksin Meningitis</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {/* 2. Vaksin Polio */}
            <div className="bg-white rounded-[24px] p-5 text-slate-800 shadow-xl flex flex-col justify-between relative hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border border-slate-200">
              <div>
                <div className="h-6 flex items-center">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#A7FF00] text-slate-950 shadow-xs">
                    Regulasi WHO & RI
                  </span>
                </div>

                <div className="mt-2 h-12 flex flex-col justify-start">
                  <h3 className="text-lg font-black text-slate-900 leading-tight">Vaksin Polio</h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">Inactivated Poliovirus Vaccine (IPV Suntik)</p>
                </div>

                <div className="my-3 pb-2.5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1 h-9">
                    <span className="text-sm font-bold text-slate-500">Rp</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{pricePolio.toLocaleString('id-ID')}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium block mt-0.5 h-4 leading-tight truncate">Per Dosis / Peserta</span>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-600 font-medium">
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Mencegah kelumpuhan & penularan virus polio liar</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Dosis tunggal suntik IPV, aman tanpa efek samping oral</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Sesuai Surat Edaran Kemenkes RI & Regulasi Arab Saudi</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Pencatatan langsung pada Buku Kuning & SatuSehat</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => navigate('/register?vaccine=Polio')}
                  className="w-full py-2.5 rounded-full bg-[#A7FF00] text-slate-950 hover:bg-[#97ea00] transition-all text-xs font-black shadow-md shadow-[#A7FF00]/30 hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Pilih Vaksin Polio</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {/* 3. Vaksin Influenza (Trivalen) */}
            <div className="bg-white rounded-[24px] p-5 text-slate-800 shadow-xl flex flex-col justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div>
                <div className="h-6 flex items-center">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#A7FF00] text-slate-950 shadow-xs">
                    Sangat Dianjurkan
                  </span>
                </div>

                <div className="mt-2 h-12 flex flex-col justify-start">
                  <h3 className="text-lg font-black text-slate-900 leading-tight">Vaksin Influenza</h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">Trivalen (Flubio / Bio Farma)</p>
                </div>

                <div className="my-3 pb-2.5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1 h-9">
                    <span className="text-sm font-bold text-slate-500">Rp</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{priceInfluenza.toLocaleString('id-ID')}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium block mt-0.5 h-4 leading-tight truncate">Per Dosis / Peserta (Proteksi 1 Tahun)</span>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-600 font-medium">
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Melindungi dari 3 strain virus influenza (Trivalen A & B)</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Mencegah batuk pilek ekstrem & ISPA cuaca ekstrem</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Sangat direkomendasikan bagi lansia & jamaah risiko tinggi</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Menjaga stamina ibadah optimal tanpa demam</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => navigate('/register?vaccine=Influenza')}
                  className="w-full py-2.5 rounded-full bg-[#A7FF00] text-slate-950 hover:bg-[#97ea00] transition-all text-xs font-black shadow-md shadow-[#A7FF00]/30 hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Pilih Vaksin Influenza</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {/* 4. Paket Bundling Meningitis + Polio (POPULAR & HEMAT) */}
            <div className="bg-white rounded-[24px] p-5 text-slate-800 shadow-2xl flex flex-col justify-between relative z-10 border-2 border-[#A7FF00] hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 mt-10 sm:mt-8 lg:mt-0 group/bundling">
              <div className="absolute -top-3 left-5 lg:left-1/2 lg:-translate-x-1/2 bg-[#A7FF00] text-slate-950 px-3.5 py-1 rounded-full text-[9.5px] font-black tracking-wider uppercase shadow-md whitespace-nowrap z-20">
                Paling Hemat & Populer
              </div>

              {/* 3D Pop-Out Hero Banner Floating Dual Vaccine Vials (Polio Kiri Nyerong Kiri + Meningitis Kanan Nyerong Kanan) */}
              <div className="absolute -top-14 right-1 sm:-top-16 sm:right-2 lg:-top-[182px] lg:-right-4 xl:-top-[194px] xl:-right-6 z-30 flex items-end pointer-events-auto select-none">
                {/* Soft Atmospheric 3D Glow Behind Vials (Tanpa Card Glassmorphism) */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#38BDF8]/35 via-white/25 to-[#A7FF00]/35 blur-2xl pointer-events-none"></div>

                {/* Botol 1 (Kiri): Vaksin Polio 3D - Agak Nyerong ke Kiri & Melayang */}
                <div
                  className="relative z-10 flex flex-col items-center -mr-3 sm:-mr-4 lg:-mr-5 group/polio"
                  style={{ animation: 'sivaksinFloat 3.8s ease-in-out infinite 0.55s' }}
                >
                  <img
                    src="/assets/aistudio/Vaksin_Polio_Glossy_3D_Vial_12252e7e.png"
                    alt="Botol 3D Vaksin Polio Resmi"
                    className="w-[58px] sm:w-[68px] lg:w-[92px] xl:w-[100px] h-auto object-contain transform -rotate-[8deg] group-hover/polio:rotate-0 group-hover/polio:scale-105 transition-all duration-500 drop-shadow-[0_18px_28px_rgba(15,23,42,0.40)]"
                  />
                  <div className="w-10 sm:w-12 lg:w-16 h-2 -mt-1.5 rounded-full bg-slate-950/25 blur-sm pointer-events-none"></div>
                </div>

                {/* Botol 2 (Kanan): Vaksin Meningitis 3D - Agak Nyerong ke Kanan & Melayang */}
                <div
                  className="relative z-20 flex flex-col items-center group/meningitis"
                  style={{ animation: 'sivaksinFloat 3.5s ease-in-out infinite' }}
                >
                  <img
                    src="/assets/aistudio/Glossy_3D_Meningitis_Vaccine_Vial_d0ffed8a.png"
                    alt="Botol 3D Vaksin Meningitis Resmi"
                    className="w-[64px] sm:w-[74px] lg:w-[102px] xl:w-[112px] h-auto object-contain transform rotate-[7deg] group-hover/meningitis:rotate-0 group-hover/meningitis:scale-105 transition-all duration-500 drop-shadow-[0_22px_32px_rgba(15,23,42,0.45)]"
                  />
                  <div className="w-11 sm:w-13 lg:w-18 h-2.5 -mt-1.5 rounded-full bg-slate-950/30 blur-sm pointer-events-none"></div>
                </div>
              </div>

              <div>
                <div className="h-6 flex items-center pr-28 lg:pr-0">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold shadow-xs">
                    Hemat Rp {bundlingDiscount.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="mt-2 h-12 flex flex-col justify-start pr-28 lg:pr-0">
                  <h3 className="text-lg font-black text-slate-900 leading-tight">Bundling Umroh</h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">Meningitis ACWY + Polio IPV Lengkap</p>
                </div>

                <div className="my-3 pb-2.5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1.5 h-9">
                    <span className="text-sm font-bold text-[#0038D1]">Rp</span>
                    <span className="text-3xl font-black text-[#0038D1] tracking-tight">{priceBundling.toLocaleString('id-ID')}</span>
                    <span className="text-[11px] text-slate-400 line-through font-semibold ml-1">Rp {normalBundlingTotal.toLocaleString('id-ID')}</span>
                  </div>
                  <span className="text-[11px] text-slate-600 font-bold block mt-0.5 h-4 leading-tight truncate">Paket Komplit (Buku Kuning / E-ICV)</span>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-600 font-medium">
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">2 Vaksin resmi sekaligus dalam 1 kali kunjungan</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Terbit sertifikat vaksinasi internasional / E-ICV yang terintegrasi dengan Satu Sehat</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Konsultasi & skrining dokter vaksinator gratis</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check size={14} className="text-[#0038D1] shrink-0 mt-0.5" />
                    <span className="leading-snug">Solusi lengkap & hemat persiapan Umroh & Haji</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => navigate('/register?package=Bundling%20Wajib')}
                  className="w-full py-2.5 rounded-full bg-[#A7FF00] text-slate-950 hover:bg-[#97ea00] transition-all text-xs font-black shadow-lg shadow-[#A7FF00]/40 hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Pilih Paket Bundling</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. ALUR PELAYANAN VAKSINASI (HOW TO BOOK REPLACEMENT)                     */}
      {/* ========================================================================= */}
      <section id="how-to-book" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-16">
        
        <div className="flex flex-col items-center text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-wide uppercase">
            ALUR PELAYANAN VAKSINASI
          </h2>
          <div className="w-16 h-1 bg-[#A7FF00] rounded-full mt-2"></div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-3">
            Mudah, terjadwal, dan terintegrasi secara digital
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          
          {/* Step 1: Pendaftaran Online */}
          <div className="flex flex-col items-center text-center relative group">
            <div className="w-20 h-20 rounded-3xl bg-sky-50 flex items-center justify-center border border-sky-100 shadow-sm group-hover:scale-110 transition-transform mb-4 text-[#0038D1]">
              <CalendarCheck size={42} strokeWidth={2.2} />
            </div>
            <h4 className="text-sm font-black text-slate-900">1. Pendaftaran Online</h4>
            <p className="text-xs text-slate-500 font-medium mt-1.5 max-w-[220px] leading-relaxed">
              Daftarkan diri melalui SIPRAJA dan pilih jadwal pelayanan vaksinasi.
            </p>
          </div>

          {/* Step 2: Skrining Kesehatan */}
          <div className="flex flex-col items-center text-center relative group">
            <div className="w-20 h-20 rounded-3xl bg-sky-50 flex items-center justify-center border border-sky-100 shadow-sm group-hover:scale-110 transition-transform mb-4 text-[#0038D1]">
              <Stethoscope size={42} strokeWidth={2.2} />
            </div>
            <h4 className="text-sm font-black text-slate-900">2. Skrining Kesehatan</h4>
            <p className="text-xs text-slate-500 font-medium mt-1.5 max-w-[220px] leading-relaxed">
              Lakukan pemeriksaan dan penilaian kelayakan vaksinasi oleh dokter.
            </p>
          </div>

          {/* Step 3: Pelayanan Vaksinasi */}
          <div className="flex flex-col items-center text-center relative group">
            <div className="w-20 h-20 rounded-3xl bg-sky-50 flex items-center justify-center border border-sky-100 shadow-sm group-hover:scale-110 transition-transform mb-4 text-[#0038D1]">
              <Syringe size={42} strokeWidth={2.2} />
            </div>
            <h4 className="text-sm font-black text-slate-900">3. Pelayanan Vaksinasi</h4>
            <p className="text-xs text-slate-500 font-medium mt-1.5 max-w-[220px] leading-relaxed">
              Terima vaksin sesuai indikasi medis setelah persetujuan tindakan.
            </p>
          </div>

          {/* Step 4: Sertifikat Vaksinasi */}
          <div className="flex flex-col items-center text-center relative group">
            <div className="w-20 h-20 rounded-3xl bg-sky-50 flex items-center justify-center border border-sky-100 shadow-sm group-hover:scale-110 transition-transform mb-4 text-[#0038D1]">
              <FileCheck2 size={42} strokeWidth={2.2} />
            </div>
            <h4 className="text-sm font-black text-slate-900">4. Sertifikat Vaksinasi</h4>
            <p className="text-xs text-slate-500 font-medium mt-1.5 max-w-[220px] leading-relaxed">
              Dapatkan E-ICV sesuai ketentuan atau dokumen vaksinasi yang berlaku.
            </p>
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. BOTTOM STATS BAR & TESTIMONIAL SECTION                                 */}
      {/* ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Left Stats Bar: Informasi Layanan Vaksinasi (Gambar 4) */}
          <div className="lg:col-span-6 bg-[#0038D1] rounded-[32px] p-7 sm:p-8 text-white shadow-xl flex flex-col justify-between">
            <div>
              <h4 className="text-sm sm:text-base font-black text-white tracking-wide">
                Informasi Layanan Vaksinasi
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 items-center text-center mt-6">
              <div className="flex flex-col items-center">
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-white">03</div>
                <span className="text-xs text-blue-100 font-semibold mt-1">Jenis Vaksin</span>
              </div>

              <div className="flex flex-col items-center">
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-white">Online</div>
                <span className="text-xs text-blue-100 font-semibold mt-1">Pendaftaran</span>
              </div>

              <div className="flex flex-col items-center">
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-white">E-ICV</div>
                <span className="text-xs text-blue-100 font-semibold mt-1">Sertifikat Digital</span>
              </div>

              <div className="flex flex-col items-center">
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-white">Dokter</div>
                <span className="text-xs text-blue-100 font-semibold mt-1">Skrining Medis</span>
              </div>
            </div>
          </div>

          {/* Right Testimonial Card (Gambar 5) */}
          <div className="lg:col-span-6 bg-[#0038D1] rounded-[32px] p-7 sm:p-8 text-white shadow-xl flex flex-col justify-between relative overflow-hidden">
            <div>
              <Quote size={26} className="fill-white text-white mb-2" />
              <p className="text-xs sm:text-sm font-semibold text-white leading-relaxed">
                "Pendaftaran vaksinasi lebih mudah dengan sistem online. Alur pelayanan jelas, petugas memberikan penjelasan dengan baik, dan proses penerimaan dokumen vaksinasi menjadi lebih praktis."
              </p>
            </div>

            <div className="flex items-center gap-2.5 mt-5 pt-3">
              <div className="w-8 h-8 rounded-full border border-white/60 flex items-center justify-center shrink-0">
                <User size={18} className="text-white" />
              </div>
              <div>
                <h5 className="text-xs sm:text-sm font-bold text-white leading-tight">
                  Contoh Testimoni Peserta
                </h5>
                <p className="text-[11px] text-blue-100 font-medium leading-tight mt-0.5">
                  Ilustrasi konten — belum merupakan ulasan pasien nyata
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. FOOTER SECTION                                                         */}
      {/* ========================================================================= */}
      <footer id="contact-section" className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-600 flex items-center justify-center text-white">
              <Plane size={18} />
            </div>
            <div>
              <p className="text-white font-black text-sm">SIVAKSIN • RSUD AL-MULK KOTA SUKABUMI</p>
              <p className="text-[11px] text-slate-500">Poli MCU Vaksinasi Internasional</p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs font-semibold">
            <button onClick={() => navigate('/history')} className="hover:text-white transition-colors cursor-pointer">
              Buku Register
            </button>
            <button onClick={() => navigate('/certificate')} className="hover:text-white transition-colors cursor-pointer">
              E-ICV Sertifikat
            </button>
            <button onClick={() => navigate('/anafilaktik')} className="hover:text-white transition-colors cursor-pointer">
              Anafilaktik Kit
            </button>
            <button onClick={() => navigate('/profile')} className="hover:text-white transition-colors cursor-pointer">
              Profil & Akun
            </button>
          </div>

          <div className="text-slate-500 text-[11px]">
            &copy; 2026 SIVAKSIN. All rights reserved.
          </div>
        </div>
      </footer>

    </div>
  );
}
