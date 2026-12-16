import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { EyeOff } from 'lucide-react';
import { ShieldCheck, Lock, Eye, AlertCircle, ArrowLeft, Loader2 } from './TravelStickerIcons';

const ADMIN_UNLOCK_KEY = 'sivaksin_admin_pin_unlocked';
const ADMIN_UNLOCK_EVENT = 'sivaksin:admin-lock-changed';

export function isAdminPinUnlocked(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminPinUnlocked(unlocked: boolean) {
  try {
    if (unlocked) {
      sessionStorage.setItem(ADMIN_UNLOCK_KEY, '1');
    } else {
      sessionStorage.removeItem(ADMIN_UNLOCK_KEY);
    }
    window.dispatchEvent(new Event(ADMIN_UNLOCK_EVENT));
  } catch {
    // Ignore storage errors
  }
}

interface AdminPasswordGateProps {
  menuName: string;
  children: React.ReactNode;
}

export default function AdminPasswordGate({ menuName, children }: AdminPasswordGateProps) {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState<boolean>(() => isAdminPinUnlocked());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncLock = () => {
      setUnlocked(isAdminPinUnlocked());
    };
    window.addEventListener(ADMIN_UNLOCK_EVENT, syncLock);
    return () => window.removeEventListener(ADMIN_UNLOCK_EVENT, syncLock);
  }, []);

  useEffect(() => {
    if (!unlocked) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [unlocked]);

  if (unlocked) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || isVerifying) return;

    setIsVerifying(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setAdminPinUnlocked(true);
        setPassword('');
        setUnlocked(true);
      } else {
        setErrorMsg(data.error || 'Password admin salah. Silakan coba lagi.');
        setPassword('');
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server untuk memverifikasi password.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-3 sm:px-4 py-8">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16)] border border-slate-200/80 overflow-hidden">
        <div className="bg-gradient-to-br from-[#0038D1] to-[#0284C7] px-6 py-6 text-white text-center relative">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mb-3 shadow-inner">
            <Lock size={26} className="text-[#A7FF00]" />
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-white/15 px-3 py-1 rounded-full border border-white/20 mb-2">
            <ShieldCheck size={12} className="text-[#A7FF00]" />
            <span>Hak Akses Admin</span>
          </span>
          <h2 className="text-lg font-black tracking-tight leading-snug">
            Menu {menuName}
          </h2>
          <p className="text-xs text-sky-100 mt-1 leading-relaxed">
            Masukkan password admin untuk mengakses halaman <strong>{menuName}</strong>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2 leading-snug">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Password Admin
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type={showPassword ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Masukkan password admin..."
                className="w-full h-12 rounded-2xl bg-slate-50 border border-slate-200 focus:border-[#0038D1] focus:ring-4 focus:ring-blue-500/10 px-4 pr-12 text-base font-black tracking-[0.22em] text-slate-900 placeholder:text-xs placeholder:font-semibold placeholder:tracking-normal placeholder:text-slate-400 outline-none transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              disabled={!password.trim() || isVerifying}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#0038D1] to-[#0284C7] hover:from-[#002eb0] hover:to-[#0369A1] text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isVerifying ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={17} />
                  <span>Masuk ke {menuName}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/home')}
              className="w-full h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
