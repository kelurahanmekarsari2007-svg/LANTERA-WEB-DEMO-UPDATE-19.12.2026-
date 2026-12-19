import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LogOut,
  RefreshCw,
  Save,
  Search,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import {
  PRIMARY_ADMIN_EMAIL,
  PRIMARY_FRONT_OFFICE_EMAIL,
  ROLE_LABELS,
} from '../config/officialData';
import { db } from '../lib/firebase';
import { isFriendlyFirestoreError } from '../lib/formatters';
import { RoleGrant, UserProfile } from '../types';

type StaffGrantCollection = 'frontOffices' | 'supervisors' | 'admins';

const ROLE_OPTIONS: Array<{
  key: StaffGrantCollection;
  label: string;
  buttonLabel: string;
  badgeLabel: string;
}> = [
  {
    key: 'frontOffices',
    label: 'Front Office',
    buttonLabel: 'Jadikan Front Office',
    badgeLabel: 'Front Office',
  },
  {
    key: 'supervisors',
    label: 'Supervisor',
    buttonLabel: 'Jadikan Supervisor',
    badgeLabel: 'Supervisor',
  },
  {
    key: 'admins',
    label: 'Admin Delegasi',
    buttonLabel: 'Jadikan Admin',
    badgeLabel: 'Admin Delegasi',
  },
];

export function AdminSettingsView() {
  const {
    firebaseUser,
    userProfile,
    role,
    isPrimaryAdmin,
    officeSettings,
    refreshOfficeSettings,
    signOut,
  } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [officeName, setOfficeName] = useState(officeSettings.officeName);
  const [address, setAddress] = useState(officeSettings.address);
  const [phone, setPhone] = useState(officeSettings.phone);
  const [whatsapp, setWhatsapp] = useState(officeSettings.whatsapp);
  const [hoursMonThu, setHoursMonThu] = useState(officeSettings.hoursMonThu);
  const [hoursFri, setHoursFri] = useState(officeSettings.hoursFri);
  const [defaultSignerId, setDefaultSignerId] = useState(officeSettings.defaultSignerId);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [roleType, setRoleType] = useState<StaffGrantCollection>('frontOffices');
  const [grantUid, setGrantUid] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantName, setGrantName] = useState('');
  const [grants, setGrants] = useState<{
    admins: RoleGrant[];
    supervisors: RoleGrant[];
    frontOffices: RoleGrant[];
  }>({
    admins: [],
    supervisors: [],
    frontOffices: [],
  });

  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [showManualForm, setShowManualForm] = useState(false);
  const [grantBusyUid, setGrantBusyUid] = useState<string | null>(null);

  const loadGrants = useCallback(async () => {
    try {
      const [a, s, f] = await Promise.all([
        getDocs(collection(db, 'admins')),
        getDocs(collection(db, 'supervisors')),
        getDocs(collection(db, 'frontOffices')),
      ]);
      setGrants({
        admins: a.docs.map((d) => d.data() as RoleGrant),
        supervisors: s.docs.map((d) => d.data() as RoleGrant),
        frontOffices: f.docs.map((d) => d.data() as RoleGrant),
      });
    } catch {
      // Ignore if non-primary
    }
  }, []);

  const loadRegisteredUsers = useCallback(async () => {
    if (!isPrimaryAdmin) return;
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(200)));
      const list = snap.docs
        .map((d) => {
          const data = d.data() as Partial<UserProfile>;
          return {
            ...data,
            uid: data.uid || d.id,
            email: data.email || '',
            displayName: data.displayName || (data.email ? data.email.split('@')[0] : 'Pengguna'),
          } as UserProfile;
        })
        .filter((u) => u.uid && u.email);
      list.sort((a, b) => a.displayName.localeCompare(b.displayName, 'id'));
      setRegisteredUsers(list);
      if (list.length === 0) {
        setShowManualForm(true);
      }
    } catch {
      setUsersError(
        'Daftar akun otomatis belum dapat dimuat dari database. Anda tetap dapat menggunakan Input UID Manual di bawah.'
      );
      setShowManualForm(true);
    } finally {
      setLoadingUsers(false);
    }
  }, [isPrimaryAdmin]);

  useEffect(() => {
    loadGrants();
  }, [loadGrants]);

  useEffect(() => {
    if (isPrimaryAdmin) {
      loadRegisteredUsers();
    }
  }, [isPrimaryAdmin, loadRegisteredUsers]);

  const existingRoleByUid = useMemo(() => {
    const map = new Map<string, StaffGrantCollection>();
    for (const g of grants.frontOffices) map.set(g.uid, 'frontOffices');
    for (const g of grants.supervisors) map.set(g.uid, 'supervisors');
    for (const g of grants.admins) map.set(g.uid, 'admins');
    return map;
  }, [grants]);

  const filteredUsers = useMemo(() => {
    const keyword = userSearch.trim().toLowerCase();
    const primaryAdminLower = PRIMARY_ADMIN_EMAIL.toLowerCase();
    const primaryFoLower = PRIMARY_FRONT_OFFICE_EMAIL.toLowerCase();

    return registeredUsers
      .filter((u) => {
        const emailLower = u.email.toLowerCase();
        if (emailLower === primaryAdminLower || emailLower === primaryFoLower) {
          return false;
        }
        if (!keyword) return true;
        return (
          u.displayName.toLowerCase().includes(keyword) ||
          emailLower.includes(keyword) ||
          u.uid.toLowerCase().includes(keyword)
        );
      })
      .sort((a, b) => {
        const aRole = existingRoleByUid.get(a.uid) ? 1 : 0;
        const bRole = existingRoleByUid.get(b.uid) ? 1 : 0;
        if (aRole !== bRole) return aRole - bRole;
        return a.displayName.localeCompare(b.displayName, 'id');
      });
  }, [registeredUsers, userSearch, existingRoleByUid]);

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.key === roleType) || ROLE_OPTIONS[0];

  const getRoleLabel = (colKey: StaffGrantCollection) =>
    ROLE_OPTIONS.find((r) => r.key === colKey)?.badgeLabel || colKey;

  const handleSaveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await setDoc(
        doc(db, 'settings', 'office'),
        {
          ...officeSettings,
          officeName: officeName.trim().slice(0, 120),
          address: address.trim().slice(0, 240),
          phone: phone.trim().slice(0, 40),
          whatsapp: whatsapp.trim().slice(0, 30),
          hoursMonThu: hoursMonThu.trim().slice(0, 80),
          hoursFri: hoursFri.trim().slice(0, 80),
          defaultSignerId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await refreshOfficeSettings();
      setMsg({ type: 'ok', text: 'Pengaturan kantor dan penandatangan default berhasil disimpan.' });
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setSaving(false);
    }
  };

  const grantRoleDirectly = async (
    targetRole: StaffGrantCollection,
    rawUid: string,
    rawEmail: string,
    rawDisplayName: string
  ): Promise<boolean> => {
    if (!firebaseUser || !isPrimaryAdmin) return false;
    const uid = rawUid.trim();
    const email = rawEmail.trim().toLowerCase();
    const displayName = (rawDisplayName.trim() || email.split('@')[0] || 'Petugas').slice(0, 120);

    if (!uid || !email) {
      setMsg({ type: 'err', text: 'UID Firebase dan email wajib diisi.' });
      return false;
    }

    if (email === PRIMARY_ADMIN_EMAIL.toLowerCase() || email === PRIMARY_FRONT_OFFICE_EMAIL.toLowerCase()) {
      setMsg({
        type: 'err',
        text: 'Akun utama sudah aktif secara otomatis dan tidak perlu ditambahkan ulang.',
      });
      return false;
    }

    const existingRole = existingRoleByUid.get(uid);
    if (existingRole && existingRole !== targetRole) {
      setMsg({
        type: 'err',
        text: `Akun ${email} sudah terdaftar sebagai ${getRoleLabel(existingRole)}. Cabut peran sebelumnya terlebih dahulu jika ingin memindahkan peran.`,
      });
      return false;
    }
    if (existingRole === targetRole) {
      setMsg({
        type: 'ok',
        text: `Akun ${email} sudah aktif sebagai ${getRoleLabel(targetRole)}.`,
      });
      return true;
    }

    setMsg(null);
    setGrantBusyUid(uid);
    try {
      await setDoc(doc(db, targetRole, uid), {
        uid,
        email: email.slice(0, 160),
        displayName,
        grantedBy: firebaseUser.uid,
        grantedAt: serverTimestamp(),
      });
      setMsg({
        type: 'ok',
        text: `${displayName} berhasil ditambahkan sebagai ${getRoleLabel(targetRole)}.`,
      });
      await loadGrants();
      return true;
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
      return false;
    } finally {
      setGrantBusyUid(null);
    }
  };

  const handleGrantRoleManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await grantRoleDirectly(roleType, grantUid, grantEmail, grantName);
    if (ok) {
      setGrantUid('');
      setGrantEmail('');
      setGrantName('');
    }
  };

  const handleRevokeGrant = async (colName: StaffGrantCollection, uid: string) => {
    if (!isPrimaryAdmin) return;
    if (!window.confirm('Cabut hak akses staff ini?')) return;
    try {
      await deleteDoc(doc(db, colName, uid));
      setMsg({ type: 'ok', text: 'Hak akses staff berhasil dicabut.' });
      await loadGrants();
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
          Pengaturan Kantor & Hak Akses
        </h1>
        <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
          Atur identitas kop surat, jam pelayanan, pejabat penandatangan default, dan delegasi peran staff.
        </p>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium ${
            msg.type === 'ok'
              ? 'bg-[#CCF2E3] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE]'
              : 'bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82]'
          }`}
        >
          {msg.text}
        </div>
      )}

      <form
        onSubmit={handleSaveOffice}
        className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
          Metadata Kantor Kelurahan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Nama Kantor</label>
            <input value={officeName} onChange={(e) => setOfficeName(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Telepon</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold">Alamat</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">WhatsApp Admin</label>
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Penandatangan Default</label>
            <select value={defaultSignerId} onChange={(e) => setDefaultSignerId(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]">
              {officeSettings.signers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.jabatan} — {s.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Jam Senin–Kamis</label>
            <input value={hoursMonThu} onChange={(e) => setHoursMonThu(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Jam Jum'at</label>
            <input value={hoursFri} onChange={(e) => setHoursFri(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102A54] text-white text-xs font-semibold whitespace-nowrap shrink-0">
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>

      {/* Role Grants (Primary Admin Only) */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
          <Shield className="w-4 h-4 text-[#0E7C5B] shrink-0" />
          <h2 className="text-sm font-bold text-[#102A54] dark:text-white">
            Manajemen Hak Akses Staff (Khusus Primary Admin)
          </h2>
        </div>

        {isPrimaryAdmin ? (
          <div className="space-y-4">
            {/* Role Selector (defaults to Front Office) */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">
                Pilih Peran yang Akan Diberikan
              </p>
              <div className="flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((opt) => {
                  const selected = roleType === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRoleType(opt.key)}
                      className={`flex-1 min-w-[100px] min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#0E7C5B] border-[#0E7C5B] text-white'
                          : 'bg-[#F0F4F9] dark:bg-[#142544] border-[#CFD8E5] dark:border-[#23385B] text-[#102A54] dark:text-[#DCE6F5] hover:border-[#0E7C5B]/60'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Automatic Account Picker */}
            <div className="space-y-3 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] bg-[#F7F9FC] dark:bg-[#0A162B] p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#102A54] dark:text-white">
                    Pilih Akun Otomatis ({activeRoleMeta.label})
                  </p>
                  <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5">
                    Minta petugas login Google sekali di aplikasi, lalu klik namanya di bawah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadRegisteredUsers}
                  disabled={loadingUsers}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-[11px] font-semibold text-[#102A54] dark:text-[#DCE6F5] hover:bg-[#F0F4F9] dark:hover:bg-[#1B3159] whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
                  Muat Ulang
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#4B5B71] dark:text-[#9DB0CA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Cari nama atau email akun yang sudah login..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-white dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-xs text-[#102A54] dark:text-white placeholder:text-[#4B5B71]/70 dark:placeholder:text-[#9DB0CA]/70"
                />
              </div>

              {usersError ? (
                <p className="text-xs text-[#9A5B00] dark:text-[#F5C56B] bg-[#FFF4DC] dark:bg-[#3A2908] rounded-lg px-3 py-2">
                  {usersError}
                </p>
              ) : loadingUsers ? (
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] py-2">
                  Memuat daftar akun Google yang sudah terdaftar...
                </p>
              ) : filteredUsers.length === 0 ? (
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] py-2">
                  {userSearch.trim()
                    ? 'Tidak ada akun yang cocok dengan pencarian tersebut.'
                    : 'Belum ada akun Google tambahan yang login. Setelah petugas login sekali, klik Muat Ulang atau gunakan Input UID Manual.'}
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-[#CFD8E5]/70 dark:divide-[#23385B] rounded-xl border border-[#CFD8E5] dark:border-[#23385B] bg-white dark:bg-[#0E1C36]">
                  {filteredUsers.map((user) => {
                    const currentRole = existingRoleByUid.get(user.uid);
                    const isSameRole = currentRole === roleType;
                    const isBusy = grantBusyUid === user.uid;
                    return (
                      <div
                        key={user.uid}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs font-semibold text-[#102A54] dark:text-white truncate">
                              {user.displayName}
                            </p>
                            {currentRole && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#CCF2E3] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE] whitespace-nowrap">
                                {getRoleLabel(currentRole)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] truncate">
                            {user.email}
                          </p>
                          <p className="font-mono tabular-nums text-[10px] text-[#4B5B71]/80 dark:text-[#9DB0CA]/75 truncate">
                            UID: {user.uid.slice(0, 12)}…
                          </p>
                        </div>

                        {isSameRole ? (
                          <span className="inline-flex items-center justify-center gap-1 min-h-[36px] px-3 rounded-lg bg-[#CCF2E3]/70 dark:bg-[#0B3529]/70 text-[#0E7C5B] dark:text-[#56D6AE] text-[11px] font-semibold whitespace-nowrap shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aktif
                          </span>
                        ) : currentRole ? (
                          <span className="text-[11px] font-medium text-[#4B5B71] dark:text-[#9DB0CA] whitespace-nowrap shrink-0">
                            Cabut dulu untuk ubah
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              grantRoleDirectly(roleType, user.uid, user.email, user.displayName)
                            }
                            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3.5 rounded-lg bg-[#0E7C5B] hover:bg-[#0B664B] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            {isBusy ? 'Menyimpan...' : activeRoleMeta.buttonLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Collapsible Manual Fallback Form */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowManualForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A54] dark:text-[#9DB0CA] hover:text-[#0E7C5B] dark:hover:text-[#56D6AE]"
              >
                {showManualForm ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
                Input UID Manual (Cadangan)
              </button>

              {showManualForm && (
                <form
                  onSubmit={handleGrantRoleManual}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1"
                >
                  <input
                    placeholder="Nama Lengkap"
                    value={grantName}
                    onChange={(e) => setGrantName(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Google *"
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]"
                  />
                  <input
                    required
                    placeholder="Firebase UID *"
                    value={grantUid}
                    onChange={(e) => setGrantUid(e.target.value)}
                    className="sm:col-span-2 h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] font-mono text-xs"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={Boolean(grantBusyUid)}
                      className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#0E7C5B] hover:bg-[#0B664B] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="w-4 h-4" />
                      {activeRoleMeta.buttonLabel}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
            Hanya Primary Admin (<code>{PRIMARY_ADMIN_EMAIL}</code>) yang dapat menambah atau mencabut hak akses staff.
          </p>
        )}

        <div className="space-y-4 pt-1 border-t border-[#CFD8E5]/70 dark:border-[#23385B]">
          {(
            [
              [
                'frontOffices',
                'Front Office',
                grants.frontOffices,
                PRIMARY_FRONT_OFFICE_EMAIL,
                'Akun utama otomatis aktif',
              ],
              ['supervisors', 'Supervisor', grants.supervisors, null, null],
              [
                'admins',
                'Admin Delegasi',
                grants.admins,
                PRIMARY_ADMIN_EMAIL,
                'Primary Admin otomatis aktif',
              ],
            ] as const
          ).map(([colKey, label, list, primaryEmail, primaryNote]) => (
            <div key={colKey} className="space-y-1.5">
              <p className="text-xs font-bold text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                {label} ({list.length + (primaryEmail ? 1 : 0)})
              </p>
              {!primaryEmail && list.length === 0 ? (
                <p className="text-xs text-[#4B5B71]/80 dark:text-[#9DB0CA]/80">
                  Belum ada akun tambahan.
                </p>
              ) : (
                <div className="divide-y divide-[#CFD8E5]/60 dark:divide-[#23385B] rounded-xl border border-[#CFD8E5] dark:border-[#23385B] overflow-hidden">
                  {primaryEmail && (
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs bg-[#F7F9FC] dark:bg-[#0A162B]">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#102A54] dark:text-white truncate">
                          {primaryEmail}
                        </p>
                        <p className="text-[11px] text-[#0E7C5B] dark:text-[#56D6AE]">
                          {primaryNote}
                        </p>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-[#0E7C5B] dark:text-[#56D6AE] shrink-0" />
                    </div>
                  )}
                  {list.map((g) => (
                    <div
                      key={g.uid}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#102A54] dark:text-white truncate">
                          {g.displayName} ({g.email})
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] truncate">
                          {g.uid}
                        </p>
                      </div>
                      {isPrimaryAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRevokeGrant(colKey, g.uid)}
                          className="p-2 rounded-lg text-[#C0262D] hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216] shrink-0"
                          title="Cabut hak akses"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Account & Logout Card */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#102A54] dark:text-white">
            Akun & Sesi Aktif
          </h2>
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] mt-1 truncate">
            {userProfile?.displayName || firebaseUser?.displayName || 'Petugas'} ·{' '}
            {firebaseUser?.email}
          </p>
          <p className="text-[11px] font-semibold text-[#0E7C5B] dark:text-[#56D6AE] mt-0.5">
            {ROLE_LABELS[role]}
          </p>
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
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-[#C0262D]/40 text-[#C0262D] dark:text-[#FF7D82] text-xs font-semibold hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Keluar (Logout)
          </button>
        )}
      </div>
    </div>
  );
}
