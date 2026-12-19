import React, { useEffect, useState } from 'react';
import { Bell, LogOut, Moon, Save, Sun } from 'lucide-react';
import {
  LINGKUNGAN_LIST,
  ROLE_LABELS,
  TERRITORY_MAP,
  getRtListForRw,
} from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isFriendlyFirestoreError } from '../lib/formatters';

export function ProfileView() {
  const { firebaseUser, userProfile, role, staffRole, saveUserProfile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [nik, setNik] = useState(userProfile?.nik || '');
  const [noKk, setNoKk] = useState(userProfile?.noKk || '');
  const [noHp, setNoHp] = useState(userProfile?.noHp || '');
  const [alamat, setAlamat] = useState(userProfile?.alamat || '');
  const [lingkungan, setLingkungan] = useState(userProfile?.lingkungan || LINGKUNGAN_LIST[0]);
  const [rw, setRw] = useState(userProfile?.rw || '001');
  const [rt, setRt] = useState(userProfile?.rt || '001');
  const [soundEnabled, setSoundEnabled] = useState(userProfile?.soundEnabled ?? true);
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const rwOptions = TERRITORY_MAP[lingkungan] || TERRITORY_MAP[LINGKUNGAN_LIST[0]];
  const rtOptions = getRtListForRw(rw);

  useEffect(() => {
    if (!rwOptions.includes(rw)) {
      const next = rwOptions[0];
      setRw(next);
      setRt(getRtListForRw(next)[0]);
    }
  }, [lingkungan, rw, rwOptions]);

  useEffect(() => {
    if (!rtOptions.includes(rt)) setRt(rtOptions[0]);
  }, [rt, rtOptions]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await saveUserProfile({
        displayName,
        nik,
        noKk,
        noHp,
        alamat,
        lingkungan,
        rw,
        rt,
        soundEnabled,
      });
      setMsg({ type: 'ok', text: 'Profil & biodata autofill berhasil disimpan.' });
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
          Profil Akun
        </h1>
        <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
          Lengkapi biodata untuk pengisian otomatis formulir permohonan surat.
        </p>
      </div>

      {/* Account Header Card */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {firebaseUser?.photoURL ? (
            <img
              src={firebaseUser.photoURL}
              alt="Foto profil"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-[#CFD8E5] dark:border-[#23385B] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#102A54] text-white font-bold flex items-center justify-center shrink-0">
              {(userProfile?.displayName || 'W').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-bold truncate">{userProfile?.displayName || firebaseUser?.displayName}</h2>
            <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] truncate">{firebaseUser?.email}</p>
            <p className="text-xs font-semibold text-[#0E7C5B] dark:text-[#56D6AE] mt-0.5">
              {ROLE_LABELS[role]} {staffRole ? `· ${staffRole.kodeWilayah}` : ''}
            </p>
          </div>
        </div>
        {confirmLogout ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => setConfirmLogout(false)}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={loggingOut}
              onClick={async () => {
                setLoggingOut(true);
                try {
                  await signOut();
                } finally {
                  setLoggingOut(false);
                }
              }}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#C0262D] hover:bg-[#A31E24] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              {loggingOut ? 'Keluar...' : 'Ya, Keluar'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#C0262D]/40 text-[#C0262D] dark:text-[#FF7D82] text-xs font-semibold hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216] whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Keluar (Logout)
          </button>
        )}
      </div>

      {/* Preferences */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3 cursor-pointer text-sm">
          <Bell className="w-4 h-4 text-[#B87100] dark:text-[#F4A800]" />
          <span className="font-medium">Suara notifikasi status surat</span>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#102A54]"
          />
        </label>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] text-xs font-semibold"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F4A800]" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
        </button>
      </div>

      {/* Biodata Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
          Biodata Autofill
        </h3>

        {msg && (
          <p
            className={`p-3 rounded-xl text-xs font-medium ${
              msg.type === 'ok'
                ? 'bg-[#CCF2E3] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE]'
                : 'bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82]'
            }`}
          >
            {msg.text}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Nama Lengkap</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">NIK</label>
            <input maxLength={16} value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">No. Kartu Keluarga (KK)</label>
            <input maxLength={16} value={noKk} onChange={(e) => setNoKk(e.target.value.replace(/\D/g, ''))} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">No. HP / WhatsApp</label>
            <input value={noHp} onChange={(e) => setNoHp(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Lingkungan</label>
            <select value={lingkungan} onChange={(e) => setLingkungan(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm">
              {LINGKUNGAN_LIST.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">RW</label>
            <select value={rw} onChange={(e) => setRw(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums">
              {rwOptions.map((r) => <option key={r} value={r}>RW {r}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">RT</label>
            <select value={rt} onChange={(e) => setRt(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums">
              {rtOptions.map((t) => <option key={t} value={t}>RT {t}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold">Alamat Lengkap</label>
          <textarea rows={2} value={alamat} onChange={(e) => setAlamat(e.target.value)} className="w-full p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102A54] text-white text-sm font-semibold hover:bg-[#1C3F78] disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
