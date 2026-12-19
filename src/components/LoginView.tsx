import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { OFFICE_INFO } from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { openDefaultAdminWa } from '../lib/formatters';

const REMEMBER_KEY = 'lantera_remember_username';

export function LoginView() {
  const { signInWithGoogle, activateOfficialWithGoogle, authError, clearAuthError } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_KEY));
    } catch {
      return false;
    }
  });
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    if (rememberMe && username.trim()) {
      try {
        localStorage.setItem(REMEMBER_KEY, username.trim().toUpperCase());
      } catch {
        // ignore
      }
    } else {
      try {
        localStorage.removeItem(REMEMBER_KEY);
      } catch {
        // ignore
      }
    }

    setSubmitting(true);
    try {
      await activateOfficialWithGoogle(username, password);
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearAuthError();
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch {
      // Error surfaced via authError
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F8FB] dark:bg-[#081224] text-[#111B2B] dark:text-[#EDF2F9]">
      {/* Left Brand Showcase Panel */}
      <div className="relative lg:w-[46%] min-h-[260px] lg:min-h-screen bg-[#081936] text-white overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12">
        <img
          src="/src/assets/images/lantera_login_backdrop_1797656766993.jpg"
          alt="Lantera Mekarsari Kota Banjar"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081936]/95 via-[#102A54]/70 to-[#081936]/60" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/lantera_emblem_mark_1797656768260.jpg"
              alt="Lambang Lantera Mekarsari"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl bg-white object-contain p-1 shrink-0"
            />
            <div>
              <p className="font-display font-bold text-base tracking-tight leading-tight">
                {OFFICE_INFO.appName}
              </p>
              <p className="text-xs text-white/75">{OFFICE_INFO.kota}, {OFFICE_INFO.provinsi}</p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            aria-label="Ubah tema warna"
            className="lg:hidden w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F4A800]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="relative z-10 mt-8 lg:mt-0 space-y-4">
          <p className="text-xs font-semibold text-[#F4A800] tracking-wide">
            {OFFICE_INFO.officeName}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-balance">
            {OFFICE_INFO.tagline}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-md leading-relaxed">
            Layanan Administrasi Terpadu Kelurahan Mekarsari untuk pengajuan 12 jenis surat resmi, verifikasi RT & RW, dan pemantauan berkas secara langsung.
          </p>

          <div className="hidden lg:grid grid-cols-3 gap-4 pt-6 border-t border-white/15 text-xs">
            <div>
              <p className="text-xl font-bold text-[#F4A800] tabular-nums">12</p>
              <p className="text-white/75 mt-0.5">Layanan Surat</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white tabular-nums">25 RW</p>
              <p className="text-white/75 mt-0.5">5 Lingkungan</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white tabular-nums">99 RT</p>
              <p className="text-white/75 mt-0.5">Terintegrasi</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden lg:block text-xs text-white/65 space-y-1">
          <p>{OFFICE_INFO.address}</p>
          <p>{OFFICE_INFO.hoursMonThu} · {OFFICE_INFO.hoursFri}</p>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-16 relative">
        <div className="hidden lg:flex justify-end absolute top-6 right-8">
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#CFD8E5] dark:border-[#23385B] bg-white dark:bg-[#0E1C36] text-xs font-medium text-[#4B5B71] dark:text-[#9DB0CA] hover:text-[#102A54] dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F4A800]" /> : <Moon className="w-4 h-4" />}
            {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
              Masuk ke Portal Layanan
            </h2>
            <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
              Aktivasi pertama Ketua RT/RW atau masuk langsung menggunakan Akun Google Anda.
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82] text-xs leading-relaxed">
              {authError}
            </div>
          )}

          {/* Unified RT/RW Activation Form */}
          <form
            onSubmit={handleActivate}
            className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#102A54] dark:text-[#D8E4F8]">
              <KeyRound className="w-4 h-4 text-[#B87100] dark:text-[#F4A800]" />
              <span>Aktivasi Pertama Pejabat RT / RW</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="kode-wilayah" className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                Username (Kode Wilayah)
              </label>
              <input
                id="kode-wilayah"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toUpperCase())}
                placeholder="Contoh: RW08-RT05 atau RW01"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] focus:border-[#102A54] dark:focus:border-[#F4A800] text-sm text-[#111B2B] dark:text-[#EDF2F9] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="official-pass" className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                Password dari Admin Kelurahan
              </label>
              <div className="relative">
                <input
                  id="official-pass"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan sandi aktivasi"
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] focus:border-[#102A54] dark:focus:border-[#F4A800] text-sm text-[#111B2B] dark:text-[#EDF2F9] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#4B5B71] dark:text-[#9DB0CA] hover:text-[#102A54] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#4B5B71] dark:text-[#9DB0CA]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#102A54]"
                />
                <span>Ingat saya</span>
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="font-semibold text-[#102A54] dark:text-[#F4A800] hover:underline"
              >
                Lupa Sandi?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || !username.trim() || !password}
              className="w-full h-11 rounded-xl bg-[#102A54] text-white text-sm font-semibold hover:bg-[#1C3F78] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Memverifikasi & Membuka Google...' : 'Aktivasi & Kaitkan Akun Google'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3 text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
            <span className="flex-1 h-px bg-[#CFD8E5] dark:bg-[#23385B]" />
            <span>atau</span>
            <span className="flex-1 h-px bg-[#CFD8E5] dark:bg-[#23385B]" />
          </div>

          {/* Google Sign-In Button */}
          <button
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="w-full h-12 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] hover:border-[#102A54] dark:hover:border-[#F4A800] flex items-center justify-center gap-3 text-sm font-semibold text-[#111B2B] dark:text-[#EDF2F9] transition-colors disabled:opacity-60"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{googleLoading ? 'Menghubungkan Google...' : 'Masuk dengan Akun Google'}</span>
          </button>

          <p className="mt-4 text-center text-xs text-[#4B5B71] dark:text-[#9DB0CA] leading-relaxed">
            Untuk <strong className="text-[#111B2B] dark:text-[#EDF2F9]">Warga</strong>,{' '}
            <strong className="text-[#111B2B] dark:text-[#EDF2F9]">Admin</strong>,{' '}
            <strong className="text-[#111B2B] dark:text-[#EDF2F9]">Supervisor</strong>,{' '}
            <strong className="text-[#111B2B] dark:text-[#EDF2F9]">Front Office</strong>, serta Ketua RT/RW yang sudah aktif.
          </p>

          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[#4B5B71] dark:text-[#9DB0CA]">
            <ShieldCheck className="w-4 h-4 text-[#0E7C5B] shrink-0" />
            <span>Terlindungi Firebase Auth & Verifikasi Peran Wilayah</span>
          </div>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081936]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-bold text-[#102A54] dark:text-white">Lupa Sandi RT / RW</h3>
              <button
                onClick={() => setForgotOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4B5B71] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] leading-relaxed">
              Demi keamanan akun wilayah, reset password Ketua RT dan RW dilakukan langsung oleh Admin Kelurahan Mekarsari. Jika Anda sudah pernah mengaktifkan akun, cukup klik <strong>Masuk dengan Akun Google</strong>.
            </p>
            <a
              href={openDefaultAdminWa(
                `Halo Admin ${OFFICE_INFO.officeName}, saya membutuhkan bantuan reset password akun Ketua RT/RW (${username || 'Kode Wilayah'}).`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 rounded-xl bg-[#128C4A] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              Hubungi Admin WA ({OFFICE_INFO.whatsappDisplay})
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
