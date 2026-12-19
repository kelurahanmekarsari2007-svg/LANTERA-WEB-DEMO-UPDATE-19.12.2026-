import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  FilePlus2,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  QueryDocumentSnapshot,
  collection,
  getDocs,
  limit,
  query,
  startAfter,
  where,
} from 'firebase/firestore';
import { ROLE_LABELS, SERVICES_CATALOG } from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { exportSubmissionsExcel } from '../lib/excelExport';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { formatDateTimeId, toDate } from '../lib/formatters';
import { ServiceDef, SubmissionRecord } from '../types';
import { StatusBadge } from './StatusBadge';
import { SubmissionDetailModal } from './SubmissionDetailModal';
import { SubmissionFormModal } from './SubmissionFormModal';

type QueueFilter = 'semua' | 'menunggu' | 'diproses' | 'selesai' | 'ditolak';

export function StaffQueuePortal() {
  const { role, staffRole } = useAuth();
  const [rows, setRows] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [filter, setFilter] = useState<QueueFilter>('menunggu');
  const [search, setSearch] = useState('');
  const [exportPeriod, setExportPeriod] = useState<'semua' | 'bulan' | 'tahun'>('bulan');
  const [selectedSub, setSelectedSub] = useState<SubmissionRecord | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newService, setNewService] = useState<ServiceDef | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const buildBaseQuery = useCallback(
    (cursor?: QueryDocumentSnapshot | null) => {
      const col = collection(db, 'submissions');
      const constraints = [];

      if (role === 'rt' && staffRole) {
        constraints.push(where('rw', '==', staffRole.rw));
        constraints.push(where('rt', '==', staffRole.rt));
      } else if (role === 'rw' && staffRole) {
        constraints.push(where('rw', '==', staffRole.rw));
        constraints.push(where('rtVerified', '==', true));
      } else if (role === 'supervisor') {
        constraints.push(where('createdByRole', '==', 'front_office'));
      }

      if (cursor) {
        constraints.push(startAfter(cursor));
      }
      constraints.push(limit(50));
      return query(col, ...constraints);
    },
    [role, staffRole]
  );

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(buildBaseQuery(null));
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as SubmissionRecord) }))
        .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
      setRows(items);
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === 50);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'submissions');
    } finally {
      setLoading(false);
    }
  }, [buildBaseQuery]);

  const loadMore = async () => {
    if (!lastDoc || loadingMore) return;
    setLoadingMore(true);
    try {
      const snap = await getDocs(buildBaseQuery(lastDoc));
      const more = snap.docs.map((d) => ({ id: d.id, ...(d.data() as SubmissionRecord) }));
      setRows((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...more.filter((m) => !seen.has(m.id))].sort(
          (a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0)
        );
      });
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === 50);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'submissions');
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const metrics = useMemo(() => {
    const menunggu = rows.filter((r) => {
      if (role === 'rt') return r.status === 'MENUNGGU_RT';
      if (role === 'rw') return r.status === 'MENUNGGU_RW';
      if (role === 'supervisor') return r.status === 'MENUNGGU_SUPERVISOR';
      return ['MENUNGGU_RT', 'MENUNGGU_RW', 'MENUNGGU', 'MENUNGGU_SUPERVISOR'].includes(r.status);
    }).length;
    const diproses = rows.filter((r) => ['DIPROSES', 'DISETUJUI'].includes(r.status)).length;
    const selesai = rows.filter((r) => r.status === 'SELESAI').length;
    const ditolak = rows.filter((r) => r.status === 'DITOLAK').length;
    return { total: rows.length, menunggu, diproses, selesai, ditolak };
  }, [role, rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      let statusOk = true;
      if (filter === 'menunggu') {
        if (role === 'rt') statusOk = r.status === 'MENUNGGU_RT';
        else if (role === 'rw') statusOk = r.status === 'MENUNGGU_RW';
        else if (role === 'supervisor') statusOk = r.status === 'MENUNGGU_SUPERVISOR';
        else statusOk = ['MENUNGGU_RT', 'MENUNGGU_RW', 'MENUNGGU', 'MENUNGGU_SUPERVISOR'].includes(r.status);
      } else if (filter === 'diproses') {
        statusOk = ['DIPROSES', 'DISETUJUI'].includes(r.status);
      } else if (filter === 'selesai') {
        statusOk = r.status === 'SELESAI';
      } else if (filter === 'ditolak') {
        statusOk = r.status === 'DITOLAK';
      }

      const searchOk =
        !q ||
        r.trackingCode.toLowerCase().includes(q) ||
        r.applicantName.toLowerCase().includes(q) ||
        r.applicantNik.includes(q) ||
        r.serviceName.toLowerCase().includes(q) ||
        r.serviceCode.toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [filter, role, rows, search]);

  const handleExport = () => {
    const now = new Date();
    const subset = rows.filter((r) => {
      const d = toDate(r.createdAt);
      if (!d) return exportPeriod === 'semua';
      if (exportPeriod === 'bulan') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      if (exportPeriod === 'tahun') {
        return d.getFullYear() === now.getFullYear();
      }
      return true;
    });
    const label =
      exportPeriod === 'bulan'
        ? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
        : exportPeriod === 'tahun'
        ? `${now.getFullYear()}`
        : 'Semua_Periode';
    exportSubmissionsExcel(subset, label);
  };

  const title =
    role === 'rt'
      ? `Portal Ketua RT (${staffRole?.kodeWilayah || ''})`
      : role === 'rw'
      ? `Portal Ketua RW (${staffRole?.kodeWilayah || ''})`
      : role === 'front_office'
      ? 'Portal Front Office'
      : role === 'supervisor'
      ? 'Portal Supervisor Front Office'
      : 'Manajemen Permohonan';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
            {role === 'rt' || role === 'rw'
              ? `Antrean verifikasi wilayah ${staffRole?.lingkungan || ''} · RW ${staffRole?.rw || ''}${role === 'rt' ? ` / RT ${staffRole?.rt || ''}` : ''}`
              : role === 'supervisor'
              ? 'Verifikasi dan setujui permohonan yang dibuat oleh petugas Front Office.'
              : role === 'front_office'
              ? 'Proses permohonan warga terverifikasi RT/RW atau buat input baru atas nama warga.'
              : 'Kelola seluruh permohonan layanan warga dan Front Office Kelurahan Mekarsari.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(role === 'front_office' || role === 'admin') && (
            <button
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E7C5B] text-white text-xs font-semibold hover:opacity-95"
            >
              <FilePlus2 className="w-4 h-4" />
              {role === 'front_office' ? 'Input Atas Nama Warga' : 'Buat Permohonan'}
            </button>
          )}
          {role === 'admin' && (
            <div className="flex items-center gap-1.5">
              <select
                value={exportPeriod}
                onChange={(e) => setExportPeriod(e.target.value as 'semua' | 'bulan' | 'tahun')}
                className="h-10 px-3 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold"
              >
                <option value="bulan">Bulan Ini</option>
                <option value="tahun">Tahun Ini</option>
                <option value="semua">Semua Periode</option>
              </select>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#102A54] text-white text-xs font-semibold hover:bg-[#1C3F78]"
              >
                <Download className="w-4 h-4" />
                Ekspor .xlsx
              </button>
            </div>
          )}
          <button
            onClick={loadInitial}
            aria-label="Muat ulang daftar"
            className="h-10 w-10 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] flex items-center justify-center hover:border-[#102A54]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {banner && (
        <div className="p-3.5 rounded-xl bg-[#CCF2E3] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE] text-xs font-semibold flex items-center justify-between gap-2">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline">Tutup</button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Perlu Tindakan', val: metrics.menunggu, color: 'text-[#B46900] dark:text-[#F6C453]' },
          { label: 'Diproses / Disetujui', val: metrics.diproses, color: 'text-[#155EEF] dark:text-[#75A3FF]' },
          { label: 'Selesai', val: metrics.selesai, color: 'text-[#0B6B7C] dark:text-[#5ACCE0]' },
          { label: 'Ditolak', val: metrics.ditolak, color: 'text-[#C0262D] dark:text-[#FF7D82]' },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-4"
          >
            <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">{item.label}</p>
            <p className={`text-2xl font-bold mt-1 tabular-nums ${item.color}`}>{item.val}</p>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4B5B71] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pemohon, NIK, kode tracking, atau layanan..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F0F4F9] dark:bg-[#142544] rounded-xl overflow-x-auto">
          {(
            [
              ['menunggu', 'Menunggu'],
              ['diproses', 'Diproses'],
              ['selesai', 'Selesai'],
              ['ditolak', 'Ditolak'],
              ['semua', 'Semua'],
            ] as [QueueFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                filter === id
                  ? 'bg-white dark:bg-[#0E1C36] text-[#102A54] dark:text-white shadow-sm'
                  : 'text-[#4B5B71] dark:text-[#9DB0CA]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-[#4B5B71]">Memuat antrean permohonan...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B5B71] dark:text-[#9DB0CA]">
            Tidak ada permohonan pada filter ini.
          </div>
        ) : (
          <div className="divide-y divide-[#CFD8E5]/70 dark:divide-[#23385B]">
            {filtered.map((sub) => (
              <button
                key={sub.id}
                onClick={() => setSelectedSub(sub)}
                className="w-full p-4 sm:p-5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F6F8FB] dark:hover:bg-[#142544] transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                    <span className="font-mono font-bold text-[#102A54] dark:text-[#F4A800]">
                      {sub.trackingCode}
                    </span>
                    <span>·</span>
                    <span>{sub.serviceCode}</span>
                    <span>·</span>
                    <span>RW {sub.rw} / RT {sub.rt}</span>
                    <span>·</span>
                    <span>{ROLE_LABELS[sub.createdByRole] || sub.createdByRole}</span>
                  </div>
                  <p className="text-sm font-bold text-[#111B2B] dark:text-[#EDF2F9]">
                    {sub.applicantName} — {sub.serviceName}
                  </p>
                  <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                    NIK: {sub.applicantNik} · {formatDateTimeId(sub.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={sub.status} />
                  <ChevronRight className="w-4 h-4 text-[#4B5B71]" />
                </div>
              </button>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="p-4 border-t border-[#CFD8E5] dark:border-[#23385B] text-center">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="px-4 py-2 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
            >
              {loadingMore ? 'Memuat...' : 'Muat Lebih Banyak'}
            </button>
          </div>
        )}
      </div>

      {/* Service Picker for FO/Admin */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081936]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[#102A54] text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Pilih Jenis Layanan Surat</h3>
              <button onClick={() => setPickerOpen(false)} className="text-xs font-semibold underline">
                Tutup
              </button>
            </div>
            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SERVICES_CATALOG.map((srv) => (
                <button
                  key={srv.code}
                  onClick={() => {
                    setPickerOpen(false);
                    setNewService(srv);
                  }}
                  className="text-left p-4 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] hover:border-[#102A54] dark:hover:border-[#F4A800]"
                >
                  <p className="text-xs font-semibold text-[#0E7C5B] dark:text-[#56D6AE]">
                    {srv.code} · {srv.category}
                  </p>
                  <p className="text-sm font-bold mt-0.5">{srv.name}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {newService && (role === 'front_office' || role === 'admin') && (
        <SubmissionFormModal
          service={newService}
          inputRole={role}
          onClose={() => setNewService(null)}
          onSubmitted={(code) => {
            setNewService(null);
            setBanner(
              role === 'front_office'
                ? `Permohonan ${code} dibuat dan menunggu persetujuan Supervisor.`
                : `Permohonan ${code} berhasil dibuat.`
            );
            loadInitial();
          }}
        />
      )}

      {selectedSub && (
        <SubmissionDetailModal
          submission={selectedSub}
          onClose={() => setSelectedSub(null)}
          onUpdated={() => {
            setSelectedSub(null);
            loadInitial();
          }}
          onDeleted={() => {
            setSelectedSub(null);
            loadInitial();
          }}
        />
      )}
    </div>
  );
}
