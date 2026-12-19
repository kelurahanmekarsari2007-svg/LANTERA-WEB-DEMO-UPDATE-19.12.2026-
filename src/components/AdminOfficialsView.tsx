import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  KeyRound,
  RefreshCw,
  Search,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { LINGKUNGAN_LIST, buildFullTerritoryRoster } from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { exportOfficialsLoginExcel } from '../lib/excelExport';
import { OperationType, computeInviteId, db, handleFirestoreError } from '../lib/firebase';
import { formatDateTimeId, isFriendlyFirestoreError } from '../lib/formatters';
import { OfficialRecord, StaffRoleDoc } from '../types';

export function AdminOfficialsView() {
  const { firebaseUser } = useAuth();
  const [officials, setOfficials] = useState<OfficialRecord[]>([]);
  const [staffRoles, setStaffRoles] = useState<StaffRoleDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [lingFilter, setLingFilter] = useState('Semua');
  const [jenisFilter, setJenisFilter] = useState<'semua' | 'rw' | 'rt'>('semua');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [inviteModal, setInviteModal] = useState<OfficialRecord | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [pejabatName, setPejabatName] = useState('');
  const [pejabatPhone, setPejabatPhone] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPassword, setBulkPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [offSnap, staffSnap] = await Promise.all([
        getDocs(collection(db, 'officials')),
        getDocs(collection(db, 'staffRoles')),
      ]);
      const staffList = staffSnap.docs.map((d) => d.data() as StaffRoleDoc);
      setStaffRoles(staffList);

      const staffByCode = new Map<string, StaffRoleDoc>();
      staffList.forEach((s) => staffByCode.set(s.kodeWilayah, s));

      const rawOfficials = offSnap.docs.map((d) => d.data() as OfficialRecord);
      const merged = rawOfficials
        .map((o) => {
          const linked = staffByCode.get(o.kodeWilayah);
          if (linked) {
            return {
              ...o,
              status: 'aktif' as const,
              linkedUid: linked.uid,
              linkedEmail: linked.email,
              firstLoginAt: linked.firstLoginAt,
              lastLoginAt: linked.lastLoginAt,
              loginCount: linked.loginCount,
            };
          }
          return o;
        })
        .sort((a, b) => a.kodeWilayah.localeCompare(b.kodeWilayah));

      setOfficials(merged);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'officials');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleInitRoster = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const roster = buildFullTerritoryRoster();
      const batchSize = 400;
      for (let i = 0; i < roster.length; i += batchSize) {
        const chunk = roster.slice(i, i + batchSize);
        const batch = writeBatch(db);
        chunk.forEach((item) => {
          batch.set(
            doc(db, 'officials', item.kodeWilayah),
            {
              ...item,
              status: 'belum_diatur',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        });
        await batch.commit();
      }
      setMsg({ type: 'ok', text: `Berhasil menyiapkan ${roster.length} direktori wilayah (25 RW & 99 RT).` });
      await loadData();
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSetSinglePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteModal || !firebaseUser) return;
    if (newPassword.length < 4) {
      setMsg({ type: 'err', text: 'Password minimal 4 karakter.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const inviteId = await computeInviteId(inviteModal.username, newPassword);
      const batch = writeBatch(db);
      batch.set(doc(db, 'officialInvites', inviteId), {
        inviteId,
        kodeWilayah: inviteModal.kodeWilayah,
        jenis: inviteModal.jenis,
        lingkungan: inviteModal.lingkungan,
        rw: inviteModal.rw,
        rt: inviteModal.rt,
        username: inviteModal.username,
        used: false,
        createdBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'officials', inviteModal.kodeWilayah), {
        namaPejabat: pejabatName.trim().slice(0, 120),
        noHp: pejabatPhone.trim().slice(0, 25),
        activeInviteId: inviteId,
        status: inviteModal.linkedUid ? 'aktif' : 'menunggu_aktivasi',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setMsg({
        type: 'ok',
        text: `Invite aktivasi untuk ${inviteModal.username} berhasil dibuat (SHA-256 single-use).`,
      });
      setInviteModal(null);
      setNewPassword('');
      await loadData();
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleBulkPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || bulkPassword.length < 4) {
      setMsg({ type: 'err', text: 'Password massal minimal 4 karakter.' });
      return;
    }
    const targets = filtered.filter((o) => !o.linkedUid);
    if (targets.length === 0) {
      setMsg({ type: 'err', text: 'Semua pejabat pada filter ini sudah aktif.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      for (const item of targets) {
        const inviteId = await computeInviteId(item.username, bulkPassword);
        await setDoc(doc(db, 'officialInvites', inviteId), {
          inviteId,
          kodeWilayah: item.kodeWilayah,
          jenis: item.jenis,
          lingkungan: item.lingkungan,
          rw: item.rw,
          rt: item.rt,
          username: item.username,
          used: false,
          createdBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'officials', item.kodeWilayah), {
          activeInviteId: inviteId,
          status: 'menunggu_aktivasi',
          updatedAt: serverTimestamp(),
        });
      }
      setMsg({
        type: 'ok',
        text: `Berhasil membuat invite aktivasi untuk ${targets.length} wilayah yang belum aktif.`,
      });
      setBulkOpen(false);
      setBulkPassword('');
      await loadData();
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async (o: OfficialRecord) => {
    if (!o.linkedUid) return;
    if (!window.confirm(`Cabut akses Akun Google (${o.linkedEmail}) dari ${o.kodeWilayah}?`)) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'staffRoles', o.linkedUid));
      await updateDoc(doc(db, 'officials', o.kodeWilayah), {
        status: 'dicabut',
        linkedUid: '',
        linkedEmail: '',
        updatedAt: serverTimestamp(),
      });
      setMsg({ type: 'ok', text: `Akses ${o.kodeWilayah} berhasil dicabut.` });
      await loadData();
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return officials.filter((o) => {
      const lOk = lingFilter === 'Semua' || o.lingkungan === lingFilter;
      const jOk = jenisFilter === 'semua' || o.jenis === jenisFilter;
      const sOk =
        !q ||
        o.kodeWilayah.toLowerCase().includes(q) ||
        (o.namaPejabat || '').toLowerCase().includes(q) ||
        (o.linkedEmail || '').toLowerCase().includes(q);
      return lOk && jOk && sOk;
    });
  }, [jenisFilter, lingFilter, officials, search]);

  const activeCount = staffRoles.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
            Kelola Pejabat RT / RW
          </h1>
          <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1 tabular-nums">
            {officials.length} wilayah terdaftar · {activeCount} pejabat aktif tertaut Akun Google
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {officials.length === 0 && (
            <button
              onClick={handleInitRoster}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E7C5B] text-white text-xs font-semibold"
            >
              <Users className="w-4 h-4" />
              Inisialisasi 25 RW & 99 RT
            </button>
          )}
          <button
            onClick={() => setBulkOpen(true)}
            disabled={officials.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#B87100] text-white text-xs font-semibold disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4" />
            Atur Sandi Massal
          </button>
          <button
            onClick={() => exportOfficialsLoginExcel(officials)}
            disabled={officials.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#102A54] text-white text-xs font-semibold disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Ekspor Excel
          </button>
          <button
            onClick={loadData}
            aria-label="Muat ulang"
            className="h-10 w-10 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] bg-white dark:bg-[#0E1C36] flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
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

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4B5B71] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode wilayah, nama pejabat, atau email..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm"
          />
        </div>
        <select
          value={lingFilter}
          onChange={(e) => setLingFilter(e.target.value)}
          className="h-11 px-3 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold"
        >
          <option value="Semua">Semua Lingkungan</option>
          {LINGKUNGAN_LIST.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <div className="flex items-center gap-1 p-1 bg-[#F0F4F9] dark:bg-[#142544] rounded-xl">
          {(['semua', 'rw', 'rt'] as const).map((j) => (
            <button
              key={j}
              onClick={() => setJenisFilter(j)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold uppercase ${
                jenisFilter === j ? 'bg-white dark:bg-[#0E1C36] text-[#102A54] dark:text-white shadow-sm' : 'text-[#4B5B71]'
              }`}
            >
              {j}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F0F4F9] dark:bg-[#142544] text-xs font-bold text-[#4B5B71] dark:text-[#9DB0CA]">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Lingkungan</th>
                <th className="px-4 py-3">Pejabat / Akun Google</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Login Terakhir</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CFD8E5]/70 dark:divide-[#23385B]">
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center text-[#4B5B71]">Memuat direktori pejabat...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#4B5B71]">
                    {officials.length === 0
                      ? 'Direktori kosong. Klik "Inisialisasi 25 RW & 99 RT" di atas.'
                      : 'Tidak ada data yang cocok.'}
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.kodeWilayah} className="hover:bg-[#F6F8FB] dark:hover:bg-[#142544]">
                    <td className="px-4 py-3 font-mono font-bold text-xs">{o.kodeWilayah}</td>
                    <td className="px-4 py-3 text-xs">{o.lingkungan}</td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-[#111B2B] dark:text-[#EDF2F9]">{o.namaPejabat || '-'}</p>
                      <p className="text-[#4B5B71] dark:text-[#9DB0CA]">{o.linkedEmail || 'Belum tertaut Google'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          o.status === 'aktif'
                            ? 'text-[#0E7C5B] dark:text-[#56D6AE]'
                            : o.status === 'menunggu_aktivasi'
                            ? 'text-[#B46900] dark:text-[#F6C453]'
                            : o.status === 'dicabut'
                            ? 'text-[#C0262D] dark:text-[#FF7D82]'
                            : 'text-[#4B5B71] dark:text-[#9DB0CA]'
                        }
                      >
                        {o.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {formatDateTimeId(o.lastLoginAt)} ({o.loginCount || 0}x)
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => {
                          setInviteModal(o);
                          setPejabatName(o.namaPejabat || '');
                          setPejabatPhone(o.noHp || '');
                          setNewPassword('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#102A54] text-white text-xs font-semibold"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Sandi
                      </button>
                      {o.linkedUid && (
                        <button
                          onClick={() => handleRevoke(o)}
                          aria-label={`Cabut akses ${o.kodeWilayah}`}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg text-[#C0262D] hover:bg-[#FDE0E1]"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Single Password Invite Modal */}
      {inviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081936]/60 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form onSubmit={handleSetSinglePassword} className="w-full max-w-md bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#102A54] dark:text-white">
                Atur Invite {inviteModal.kodeWilayah}
              </h3>
              <button type="button" onClick={() => setInviteModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
              Password di-hash dengan SHA-256 (<code>UPPER(username):password</code>) menjadi invite single-use untuk aktivasi Google pertama kali.
            </p>
            <input placeholder="Nama Pejabat" value={pejabatName} onChange={(e) => setPejabatName(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
            <input placeholder="No. HP / WhatsApp" value={pejabatPhone} onChange={(e) => setPejabatPhone(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
            <input required placeholder="Password Aktivasi Baru *" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setInviteModal(null)} className="px-4 py-2 rounded-xl border border-[#CFD8E5] text-xs font-semibold">Batal</button>
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#102A54] text-white text-xs font-semibold">Simpan Invite</button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Password Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081936]/60 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form onSubmit={handleBulkPassword} className="w-full max-w-md bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#102A54] dark:text-white">Atur Sandi Massal</h3>
              <button type="button" onClick={() => setBulkOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
              Membuat invite aktivasi seragam untuk semua pejabat RT/RW pada filter saat ini yang belum tertaut Akun Google.
            </p>
            <input required placeholder="Password Massal (min. 4 karakter)" value={bulkPassword} onChange={(e) => setBulkPassword(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-xl border border-[#CFD8E5] text-xs font-semibold">Batal</button>
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#B87100] text-white text-xs font-semibold">Terapkan Massal</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
