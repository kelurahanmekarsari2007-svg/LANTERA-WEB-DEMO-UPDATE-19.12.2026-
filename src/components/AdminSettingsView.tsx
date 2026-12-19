import React, { useCallback, useEffect, useState } from 'react';
import { Save, Shield, Trash2, UserPlus } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import { isFriendlyFirestoreError } from '../lib/formatters';
import { RoleGrant } from '../types';

export function AdminSettingsView() {
  const { firebaseUser, isPrimaryAdmin, officeSettings, refreshOfficeSettings } = useAuth();

  const [officeName, setOfficeName] = useState(officeSettings.officeName);
  const [address, setAddress] = useState(officeSettings.address);
  const [phone, setPhone] = useState(officeSettings.phone);
  const [whatsapp, setWhatsapp] = useState(officeSettings.whatsapp);
  const [hoursMonThu, setHoursMonThu] = useState(officeSettings.hoursMonThu);
  const [hoursFri, setHoursFri] = useState(officeSettings.hoursFri);
  const [defaultSignerId, setDefaultSignerId] = useState(officeSettings.defaultSignerId);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [roleType, setRoleType] = useState<'admins' | 'supervisors' | 'frontOffices'>('supervisors');
  const [grantUid, setGrantUid] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantName, setGrantName] = useState('');
  const [grants, setGrants] = useState<{ admins: RoleGrant[]; supervisors: RoleGrant[]; frontOffices: RoleGrant[] }>({
    admins: [],
    supervisors: [],
    frontOffices: [],
  });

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

  useEffect(() => {
    loadGrants();
  }, [loadGrants]);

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

  const handleGrantRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isPrimaryAdmin) return;
    if (!grantUid.trim() || !grantEmail.trim()) {
      setMsg({ type: 'err', text: 'UID Firebase dan email wajib diisi.' });
      return;
    }
    setMsg(null);
    try {
      await setDoc(doc(db, roleType, grantUid.trim()), {
        uid: grantUid.trim(),
        email: grantEmail.trim().toLowerCase(),
        displayName: grantName.trim() || grantEmail.trim().split('@')[0],
        grantedBy: firebaseUser.uid,
        grantedAt: serverTimestamp(),
      });
      setGrantUid('');
      setGrantEmail('');
      setGrantName('');
      setMsg({ type: 'ok', text: 'Hak akses peran staff berhasil ditambahkan.' });
      await loadGrants();
    } catch (err) {
      setMsg({ type: 'err', text: isFriendlyFirestoreError(err) });
    }
  };

  const handleRevokeGrant = async (colName: 'admins' | 'supervisors' | 'frontOffices', uid: string) => {
    if (!isPrimaryAdmin) return;
    if (!window.confirm('Cabut hak akses staff ini?')) return;
    try {
      await deleteDoc(doc(db, colName, uid));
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
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102A54] text-white text-xs font-semibold">
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>

      {/* Role Grants (Primary Admin Only) */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
          <Shield className="w-4 h-4 text-[#0E7C5B]" />
          <h2 className="text-sm font-bold text-[#102A54] dark:text-white">
            Manajemen Hak Akses Staff (Khusus Primary Admin)
          </h2>
        </div>

        {isPrimaryAdmin ? (
          <form onSubmit={handleGrantRole} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <select value={roleType} onChange={(e) => setRoleType(e.target.value as 'admins' | 'supervisors' | 'frontOffices')} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]">
              <option value="supervisors">Supervisor</option>
              <option value="frontOffices">Front Office</option>
              <option value="admins">Admin Delegasi</option>
            </select>
            <input placeholder="Nama Lengkap" value={grantName} onChange={(e) => setGrantName(e.target.value)} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
            <input required placeholder="Firebase UID *" value={grantUid} onChange={(e) => setGrantUid(e.target.value)} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] font-mono text-xs" />
            <input required type="email" placeholder="Email Google *" value={grantEmail} onChange={(e) => setGrantEmail(e.target.value)} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0E7C5B] text-white text-xs font-semibold">
                <UserPlus className="w-4 h-4" />
                Berikan Peran
              </button>
            </div>
          </form>
        ) : (
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
            Hanya Primary Admin (<code>kelurahan.mekarsari2007@gmail.com</code>) yang dapat menambah atau mencabut hak akses staff.
          </p>
        )}

        <div className="space-y-3">
          {(
            [
              ['admins', 'Admin Delegasi', grants.admins],
              ['supervisors', 'Supervisor', grants.supervisors],
              ['frontOffices', 'Front Office Tambahan', grants.frontOffices],
            ] as const
          ).map(([colKey, label, list]) => (
            <div key={colKey} className="space-y-1.5">
              <p className="text-xs font-bold text-[#4B5B71] dark:text-[#9DB0CA]">{label} ({list.length})</p>
              {list.length === 0 ? (
                <p className="text-xs text-[#4B5B71]/80 dark:text-[#9DB0CA]/80">Belum ada akun tambahan.</p>
              ) : (
                <div className="divide-y divide-[#CFD8E5]/60 dark:divide-[#23385B] rounded-xl border border-[#CFD8E5] dark:border-[#23385B] overflow-hidden">
                  {list.map((g) => (
                    <div key={g.uid} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{g.displayName} ({g.email})</p>
                        <p className="font-mono text-[11px] text-[#4B5B71] truncate">{g.uid}</p>
                      </div>
                      {isPrimaryAdmin && (
                        <button onClick={() => handleRevokeGrant(colKey, g.uid)} className="p-1.5 rounded-lg text-[#C0262D] hover:bg-[#FDE0E1]">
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
    </div>
  );
}
