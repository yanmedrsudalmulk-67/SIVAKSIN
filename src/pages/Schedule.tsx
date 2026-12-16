import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/AppContext';
import {
  Calendar as CalendarIcon, ChevronLeft,
  Globe, Search, FileCheck2
} from '../components/TravelStickerIcons';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export default function Schedule() {
  const navigate = useNavigate();
  const { bookings, vaccines } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'today' | 'upcoming'>('all');

  // Parse booking date helper
  const getBookingDate = (b: any): Date | null => {
    if (!b?.date) return null;
    const d = new Date(b.date);
    if (!isNaN(d.getTime())) return d;
    const match = b.date.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (match) {
      return new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
    }
    return null;
  };

  const getVaccineNames = (b: any): string => {
    const ids: string[] = Array.isArray(b.vaccineIds) && b.vaccineIds.length > 0
      ? b.vaccineIds
      : (Array.isArray(b.patient?.selectedVaccines) && b.patient.selectedVaccines.length > 0)
        ? b.patient.selectedVaccines
        : (b.vaccineId ? [b.vaccineId] : []);

    const matched = vaccines.filter(v => ids.includes(v.id));
    if (matched.length > 0) return matched.map(v => v.name).join(', ');
    return b.patient?.selectedVaccineNames || b.patient?.selectedVaccine || 'Vaksinasi Internasional';
  };

  // Filter and sort bookings by date and time
  const processedBookings = useMemo(() => {
    const list = bookings.filter((b) => {
      const bDate = getBookingDate(b);
      if (!bDate) return false;

      // Filter query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const pName = (b.patient?.name || b.patient?.fullName || '').toLowerCase();
        const vName = getVaccineNames(b).toLowerCase();
        const country = (b.patient?.targetCountry || '').toLowerCase();
        if (!pName.includes(q) && !vName.includes(q) && !country.includes(q)) {
          return false;
        }
      }

      // Filter period
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const bDay = new Date(bDate);
      bDay.setHours(0, 0, 0, 0);

      if (filterPeriod === 'today') {
        return bDay.getTime() === today.getTime();
      }
      if (filterPeriod === 'upcoming') {
        return bDay.getTime() >= today.getTime();
      }

      return true;
    });

    // Sort: untuk menu 'Semua' (all), urutkan dari tanggal TERBARU di paling atas ke TERLAMA di paling bawah
    return list.sort((a, b) => {
      const dateA = getBookingDate(a)?.getTime() || 0;
      const dateB = getBookingDate(b)?.getTime() || 0;
      if (dateA !== dateB) {
        return filterPeriod === 'all' ? dateB - dateA : dateA - dateB;
      }
      const timeA = a.time || '';
      const timeB = b.time || '';
      return timeA.localeCompare(timeB);
    });
  }, [bookings, searchQuery, filterPeriod, vaccines]);

  // Group bookings by date for Agenda View
  const agendaGroups = useMemo(() => {
    const groups: { [dateStr: string]: { date: Date; items: any[] } } = {};

    processedBookings.forEach((b) => {
      const bDate = getBookingDate(b);
      if (!bDate) return;
      const key = format(bDate, 'yyyy-MM-dd');
      if (!groups[key]) {
        groups[key] = { date: bDate, items: [] };
      }
      groups[key].items.push(b);
    });

    return Object.values(groups).sort((a, b) =>
      filterPeriod === 'all'
        ? b.date.getTime() - a.date.getTime()
        : a.date.getTime() - b.date.getTime()
    );
  }, [processedBookings, filterPeriod]);

  return (
    <div className="font-sans pb-24 max-w-5xl mx-auto px-0 sm:px-4 space-y-5">
      {/* Header Card (Rounded & Centered Title — Tanpa Toggle Agenda/Kalender) */}
      <div className="bg-gradient-to-r from-[#0038D1] via-[#1D4ED8] to-[#1E40AF] text-white rounded-3xl px-4 sm:px-7 py-5 sm:py-6 shadow-[0_12px_35px_-5px_rgba(0,56,209,0.28)] border border-white/15">
        <div className="relative flex items-center justify-center min-h-[44px]">
          {/* Left: Back Button */}
          <button
            onClick={() => navigate('/home')}
            title="Kembali ke Beranda"
            className="absolute left-0 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center text-white active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ChevronLeft size={22} strokeWidth={2.5} />
          </button>

          {/* Center: Title & Subtitle Centered Vertically and Horizontally */}
          <div className="flex flex-col items-center justify-center text-center px-12 sm:px-14">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white leading-none">
                JADWAL VAKSINASI
              </h1>
              <span className="text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-blue-100 border border-white/20">
                Senin - Jum&apos;at
              </span>
            </div>
            <p className="text-xs text-blue-100/95 font-medium mt-1.5 leading-snug">
              08.00 - 14.00 WIB • RSUD Al-Mulk Kota Sukabumi
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {/* Search & Filter Bar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_-4px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pasien, vaksin, atau negara tujuan..."
              className="w-full h-11 pl-10 pr-4 text-xs sm:text-[13px] font-semibold text-slate-800 bg-slate-50/80 rounded-2xl border border-slate-200/90 focus:border-blue-500 focus:bg-white outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto bg-slate-100/80 p-1 rounded-2xl border border-slate-200/60">
            {(['all', 'upcoming', 'today'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setFilterPeriod(period)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex-1 sm:flex-initial text-center ${
                  filterPeriod === period
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {period === 'all' ? 'Semua' : period === 'upcoming' ? 'Mendatang' : 'Hari Ini'}
              </button>
            ))}
          </div>
        </div>

        {/* DAFTAR JADWAL (Desain Card Kalender Kiri + Detail Kanan) */}
        <div className="space-y-5">
          {agendaGroups.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-[0_8px_30px_-4px_rgba(15,23,42,0.06)]">
              <CalendarIcon size={36} className="text-slate-300 mx-auto mb-2" />
              <h3 className="font-bold text-slate-700 text-sm">Tidak Ada Jadwal Vaksinasi</h3>
              <p className="text-xs text-slate-400 mt-1">
                {searchQuery ? 'Coba ubah kata kunci pencarian Anda.' : 'Belum ada pendaftaran vaksinasi yang dijadwalkan.'}
              </p>
            </div>
          ) : (
            agendaGroups.map((group) => {
              const dateHeader = format(group.date, 'dd MMMM yyyy', { locale: id });
              const dayName = format(group.date, 'EEEE', { locale: id });
              const monthUpper = format(group.date, 'MMMM', { locale: id }).toUpperCase();
              const dayNumber = format(group.date, 'dd');

              return (
                <div key={dateHeader} className="space-y-3">
                  {/* Date Group Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pt-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-blue-100 shrink-0"></div>
                      <h2 className="font-black text-slate-900 text-sm sm:text-base tracking-tight">
                        {dateHeader}
                      </h2>
                      <span className="text-[11px] sm:text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100 shrink-0">
                        {dayName}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 bg-white/90 px-2.5 py-1 rounded-full border border-slate-200/70 shrink-0">
                      {group.items.length} Pasien Terjadwal
                    </span>
                  </div>

                  {/* Schedule Cards matching Reference Design */}
                  <div className="space-y-3">
                    {group.items.map((item) => {
                      const vName = getVaccineNames(item);
                      const pName = (item.patient?.name || item.patient?.fullName || 'Pasien').trim();
                      const country = item.patient?.targetCountry || item.patient?.purpose || 'Umroh';
                      const rawTime = (item.time || '08:00').replace(/\s*WIB$/i, '').trim();
                      const timeDisplay = `${rawTime} WIB`;

                      // Adaptive font sizing on mobile so long names and vaccine lists stay proportional
                      const nameSizeClass =
                        pName.length > 28
                          ? 'text-[12.5px] sm:text-lg'
                          : pName.length > 20
                            ? 'text-[13.5px] sm:text-lg'
                            : 'text-[15px] sm:text-[19px]';

                      const vaccineSizeClass =
                        vName.length > 38
                          ? 'text-[11px] sm:text-[14.5px]'
                          : vName.length > 24
                            ? 'text-[11.5px] sm:text-[15px]'
                            : 'text-[13px] sm:text-[15.5px]';

                      return (
                        <div
                          key={item.id}
                          className="bg-[#F7F9FC] hover:bg-white p-3.5 sm:p-5 rounded-[24px] sm:rounded-[28px] border border-slate-200/80 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.07)] hover:border-blue-300/90 hover:shadow-[0_12px_30px_-6px_rgba(37,99,235,0.12)] transition-all flex items-center gap-3.5 sm:gap-5"
                        >
                          {/* Kiri: Kotak Tanggal & Jam Mengambang (Persis Referensi) */}
                          <div className="w-[80px] h-[80px] sm:w-[96px] sm:h-[96px] rounded-[20px] sm:rounded-[22px] bg-white shadow-[0_10px_24px_-4px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.06)] border border-slate-100 flex flex-col items-center justify-center text-center px-1.5 py-2 shrink-0 select-none">
                            <span className="text-[9.5px] sm:text-[11px] font-black uppercase tracking-wide text-[#F97316] leading-none">
                              {monthUpper}
                            </span>
                            <span className="text-[30px] sm:text-[36px] font-black text-slate-900 leading-none my-1 tracking-tight">
                              {dayNumber}
                            </span>
                            <span className="text-[9px] sm:text-[10.5px] font-bold text-slate-600 leading-none whitespace-nowrap">
                              {timeDisplay}
                            </span>
                          </div>

                          {/* Kanan: Baris 1 Nama Peserta, Baris 2 Jenis Vaksin, Baris 3 Badge Negara Tujuan & Tombol Informed Consent */}
                          <div className="min-w-0 flex-1 flex flex-col justify-center">
                            {/* Baris 1: Nama Peserta */}
                            <h3 className={`${nameSizeClass} font-black uppercase tracking-tight text-slate-900 leading-snug break-words`}>
                              {pName}
                            </h3>

                            {/* Baris 2: Jenis Vaksin (proporsional 1 baris bila cukup, seimbang bila terbungkus di HP) */}
                            <p className={`${vaccineSizeClass} font-semibold text-slate-600 leading-snug mt-0.5 [text-wrap:balance]`}>
                              {vName}
                            </p>

                            {/* Baris 3: Badge Negara Tujuan (Oranye) + Tombol Informed Consent (Pill Putih) */}
                            <div className="flex flex-wrap items-center justify-between gap-2 mt-2 sm:mt-2.5">
                              <span className="inline-flex items-center gap-1 bg-[#F97316] text-white px-2.5 sm:px-3 py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide shadow-[0_3px_10px_rgba(249,115,22,0.28)] max-w-full">
                                <Globe size={11} className="shrink-0 text-white" />
                                <span className="truncate">{country}</span>
                              </span>

                              <button
                                type="button"
                                onClick={() => navigate(`/informed-consent?id=${item.id}`)}
                                className="inline-flex items-center gap-1.5 bg-white hover:bg-blue-50 active:scale-95 text-[#0038D1] border border-slate-200/90 hover:border-blue-300 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-extrabold shadow-xs transition-all cursor-pointer shrink-0"
                                title="Buka Dokumen Resmi & Informed Consent"
                              >
                                <FileCheck2 size={13} className="shrink-0 text-[#0038D1]" />
                                <span>Informed Consent</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Tombol WhatsApp Chat Admin (Pojok Kanan Bawah) */}
      <a
        href="https://wa.me/6285864344464?text=Halo%20Admin%20SIVAKSIN%20RSUD%20Al-Mulk%2C%20saya%20ingin%20memperbaiki%20data%20pendaftaran%20vaksinasi."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat Admin melalui WhatsApp (085864344464)"
        title="Hubungi Admin via WhatsApp: 085864344464"
        className="fixed bottom-[calc(92px+env(safe-area-inset-bottom))] right-4 lg:bottom-6 lg:right-6 z-40 flex flex-col items-center gap-1.5 group print:hidden"
      >
        <span className="bg-slate-900/90 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-md tracking-wide whitespace-nowrap group-hover:bg-[#128C7E] transition-colors">
          Chat Admin
        </span>
        <span className="w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-white shadow-[0_10px_28px_rgba(37,211,102,0.45)] flex items-center justify-center transition-all group-hover:scale-105 active:scale-95 border-2 border-white">
          <svg
            viewBox="0 0 32 32"
            fill="currentColor"
            className="w-7 h-7"
            aria-hidden="true"
          >
            <path d="M16.004 3C8.832 3 3 8.832 3 16.004c0 2.292.6 4.53 1.74 6.504L3 29l6.684-1.712a12.94 12.94 0 0 0 6.32 1.624h.005C23.172 28.912 29 23.08 29 15.908 29 8.832 23.172 3 16.004 3zm7.604 18.36c-.324.91-1.61 1.668-2.634 1.888-.7.148-1.614.266-4.692-1.01-3.938-1.632-6.472-5.636-6.67-5.898-.19-.26-1.592-2.12-1.592-4.044 0-1.924 1.008-2.87 1.366-3.262.324-.356.86-.518 1.372-.518.166 0 .316.008.45.016.394.016.592.04.852.662.324.78 1.114 2.716 1.21 2.914.098.198.196.466.066.726-.122.268-.23.386-.428.616-.198.23-.386.406-.584.654-.18.214-.384.442-.158.83.226.386 1.006 1.66 2.162 2.69 1.486 1.324 2.738 1.734 3.126 1.926.388.19.616.16.842-.098.23-.26.976-1.138 1.236-1.528.258-.39.518-.324.872-.194.356.13 2.262 1.066 2.65 1.26.388.194.646.292.742.454.096.162.096.938-.228 1.848z" />
          </svg>
        </span>
      </a>
    </div>
  );
}
