import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  QueryDocumentSnapshot,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
} from 'firebase/firestore';
import {
  LINGKUNGAN_LIST,
  TERRITORY_MAP,
  getRtListForRw,
} from '../config/officialData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { isFriendlyFirestoreError } from '../lib/formatters';
import { CitizenRecord } from '../types';

export function AdminCitizensView() {
  const [rows, setRows] = useState<CitizenRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<CitizenRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [form, setForm] = useState<CitizenRecord>({
    nik: '',
    noKk: '',
    nama: '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    pekerjaan: '',
    statusPerkawinan: 'Belum Kawin',
    alamat: '',
    lingkungan: LINGKUNGAN_LIST[0],
    rw: '001',
    rt: '001',
    noHp: '',
  });

  const rwOptions = TERRITORY_MAP[form.lingkungan] || TERRITORY_MAP[LINGKUNGAN_LIST[0]];
  const rtOptions = getRtListForRw(form.rw);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'citizens'), limit(50));
      const snap = await getDocs(q);
      setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as CitizenRecord) })));
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === 50);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'citizens');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = async () => {
    if (!lastDoc) return;
    try {
      const q = query(collection(db, 'citizens'), startAfter(lastDoc), limit(50));
      const snap = await getDocs(q);
      setRows((prev) => [...prev, ...snap.docs.map((d) => ({ id: d.id, ...(d.data() as CitizenRecord) }))]);
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === 50);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'citizens');
    }
  };

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.nik.includes(q) ||
        r.lingkungan.toLowerCase().includes(q) ||
        `rw ${r.rw} rt ${r.rt}`.includes(q)
    );
  }, [rows, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nik: '',
      noKk: '',
      nama: '',
      tempatLahir: '',
      tanggalLahir: '',
      jenisKelamin: 'Laki-laki',
      agama: 'Islam',
      pekerjaan: '',
      statusPerkawinan: 'Belum Kawin',
      alamat: '',
      lingkungan: LINGKUNGAN_LIST[0],
      rw: '001',
      rt: '001',
      noHp: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: CitizenRecord) => {
    setEditing(c);
    setForm({ ...c });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (form.nik.trim().length < 8 || !form.nama.trim()) {
      setMsg('NIK (min 8 digit) dan nama wajib diisi.');
      return;
    }
    try {
      const payload = {
        nik: form.nik.trim().slice(0, 20),
        noKk: (form.noKk || '').trim().slice(0, 20),
        nama: form.nama.trim().slice(0, 120),
        tempatLahir: (form.tempatLahir || '').trim().slice(0, 80),
        tanggalLahir: (form.tanggalLahir || '').trim().slice(0, 20),
        jenisKelamin: (form.jenisKelamin || '').slice(0, 20),
        agama: (form.agama || '').slice(0, 30),
        pekerjaan: (form.pekerjaan || '').trim().slice(0, 80),
        statusPerkawinan: (form.statusPerkawinan || '').slice(0, 40),
        alamat: (form.alamat || '').trim().slice(0, 240),
        lingkungan: form.lingkungan,
        rw: form.rw,
        rt: form.rt,
        noHp: (form.noHp || '').trim().slice(0, 25),
        updatedAt: serverTimestamp(),
      };
      if (editing?.id) {
        await updateDoc(doc(db, 'citizens', editing.id), payload);
      } else {
        await addDoc(collection(db, 'citizens'), { ...payload, createdAt: serverTimestamp() });
      }
      setModalOpen(false);
      await loadInitial();
    } catch (err) {
      setMsg(isFriendlyFirestoreError(err));
    }
  };

  const handleDelete = async (c: CitizenRecord) => {
    if (!c.id) return;
    if (!window.confirm(`Hapus data warga ${c.nama}?`)) return;
    try {
      await deleteDoc(doc(db, 'citizens', c.id));
      await loadInitial();
    } catch (err) {
      setMsg(isFriendlyFirestoreError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
            Database Warga
          </h1>
          <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
            Data kependudukan Kelurahan Mekarsari (khusus Admin Kelurahan).
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E7C5B] text-white text-xs font-semibold hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          Tambah Warga
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82] text-xs font-medium">
          {msg}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-[#4B5B71] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari NIK, nama, atau lingkungan..."
          className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm"
        />
      </div>

      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F0F4F9] dark:bg-[#142544] text-xs font-bold text-[#4B5B71] dark:text-[#9DB0CA]">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">NIK</th>
                <th className="px-4 py-3">Wilayah</th>
                <th className="px-4 py-3">No. HP</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CFD8E5]/70 dark:divide-[#23385B]">
              {loading ? (
                <tr><td colSpan={5} className="p-6 text-center text-[#4B5B71]">Memuat data warga...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-[#4B5B71]">Belum ada data warga.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F6F8FB] dark:hover:bg-[#142544]">
                    <td className="px-4 py-3 font-semibold">{c.nama}</td>
                    <td className="px-4 py-3 tabular-nums font-mono text-xs">{c.nik}</td>
                    <td className="px-4 py-3 text-xs">{c.lingkungan} · RW {c.rw}/RT {c.rt}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{c.noHp || '-'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(c)} className="p-2 rounded-lg text-[#102A54] dark:text-[#F4A800] hover:bg-[#D8E4F8]/40"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(c)} className="p-2 rounded-lg text-[#C0262D] hover:bg-[#FDE0E1]/60"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {hasMore && (
          <div className="p-3 border-t border-[#CFD8E5] dark:border-[#23385B] text-center">
            <button onClick={loadMore} className="px-4 py-2 rounded-lg border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold">
              Muat Lebih Banyak
            </button>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081936]/60 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#102A54] dark:text-white">
                {editing ? 'Edit Data Warga' : 'Tambah Data Warga'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-[#F0F4F9]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input required placeholder="Nama Lengkap *" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
              <input required maxLength={16} placeholder="NIK *" value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, '') })} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] tabular-nums" />
              <input maxLength={16} placeholder="No. KK" value={form.noKk || ''} onChange={(e) => setForm({ ...form, noKk: e.target.value.replace(/\D/g, '') })} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] tabular-nums" />
              <input placeholder="No. HP / WA" value={form.noHp || ''} onChange={(e) => setForm({ ...form, noHp: e.target.value })} className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
              <select
                value={form.lingkungan}
                onChange={(e) => {
                  const nextLing = e.target.value;
                  const nextRw = TERRITORY_MAP[nextLing][0];
                  setForm({ ...form, lingkungan: nextLing, rw: nextRw, rt: getRtListForRw(nextRw)[0] });
                }}
                className="h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]"
              >
                {LINGKUNGAN_LIST.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <div className="flex gap-2">
                <select
                  value={form.rw}
                  onChange={(e) => {
                    const nextRw = e.target.value;
                    setForm({ ...form, rw: nextRw, rt: getRtListForRw(nextRw)[0] });
                  }}
                  className="flex-1 h-10 px-2 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]"
                >
                  {rwOptions.map((r) => <option key={r} value={r}>RW {r}</option>)}
                </select>
                <select
                  value={form.rt}
                  onChange={(e) => setForm({ ...form, rt: e.target.value })}
                  className="flex-1 h-10 px-2 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]"
                >
                  {rtOptions.map((t) => <option key={t} value={t}>RT {t}</option>)}
                </select>
              </div>
              <textarea rows={2} placeholder="Alamat Lengkap" value={form.alamat || ''} onChange={(e) => setForm({ ...form, alamat: e.target.value })} className="sm:col-span-2 p-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B]" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#102A54] text-white text-xs font-semibold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
