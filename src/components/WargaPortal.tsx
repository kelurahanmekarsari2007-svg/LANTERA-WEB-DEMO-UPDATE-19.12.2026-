import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Clock,
  FilePlus2,
  MessageCircle,
  Search,
} from 'lucide-react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { OFFICE_INFO, SERVICES_CATALOG } from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  formatDateTimeId,
  getStatusLabel,
  playNotificationChime,
  toDate,
} from '../lib/formatters';
import { ServiceCategory, ServiceDef, SubmissionRecord } from '../types';
import { StatusBadge } from './StatusBadge';
import { SubmissionDetailModal } from './SubmissionDetailModal';
import { SubmissionFormModal } from './SubmissionFormModal';

export interface NotificationItem {
  id: string;
  trackingCode: string;
  title: string;
  status: string;
  at: string;
  read: boolean;
}

interface WargaPortalProps {
  activeTab: 'beranda' | 'layanan' | 'riwayat';
  onChangeTab: (tab: 'beranda' | 'layanan' | 'riwayat') => void;
  onOpenTera: () => void;
  onPushNotification: (item: NotificationItem) => void;
}

const CATEGORIES: ServiceCategory[] = [
  'Semua',
  'Domisili',
  'Kependudukan',
  'Ekonomi',
  'Sosial',
];

export function WargaPortal({
  activeTab,
  onChangeTab,
  onOpenTera,
  onPushNotification,
}: WargaPortalProps) {
  const { firebaseUser, userProfile } = useAuth();
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [category, setCategory] = useState<ServiceCategory>('Semua');
  const [serviceQuery, setServiceQuery] = useState('');
  const [historyQuery, setHistoryQuery] = useState('');
  const [selectedService, setSelectedService] = useState<ServiceDef | null>(null);
  const [selectedSub, setSelectedSub] = useState<SubmissionRecord | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const prevStatusMap = useRef<Map<string, string>>(new Map());
  const initialLoaded = useRef(false);

  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!uid) return;
    setLoadingSubs(true);
    const q = query(
      collection(db, 'submissions'),
      where('createdByUid', '==', uid),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as SubmissionRecord) }))
          .sort((a, b) => {
            const ta = toDate(a.createdAt)?.getTime() || 0;
            const tb = toDate(b.createdAt)?.getTime() || 0;
            return tb - ta;
          });

        if (initialLoaded.current) {
          rows.forEach((row) => {
            if (!row.id) return;
            const prev = prevStatusMap.current.get(row.id);
            if (prev && prev !== row.status) {
              onPushNotification({
                id: `${row.id}_${Date.now()}`,
                trackingCode: row.trackingCode,
                title: `${row.serviceName} kini berstatus ${getStatusLabel(row.status)}`,
                status: row.status,
                at: new Date().toISOString(),
                read: false,
              });
              if (userProfile?.soundEnabled !== false) {
                playNotificationChime();
              }
            }
          });
        }

        const nextMap = new Map<string, string>();
        rows.forEach((r) => {
          if (r.id) nextMap.set(r.id, r.status);
        });
        prevStatusMap.current = nextMap;
        initialLoaded.current = true;

        setSubmissions(rows);
        setLoadingSubs(false);
      },
      (err) => {
        setLoadingSubs(false);
        handleFirestoreError(err, OperationType.LIST, 'submissions');
      }
    );
    return unsubscribe;
  }, [uid, onPushNotification, userProfile?.soundEnabled]);

  const filteredServices = useMemo(() => {
    return SERVICES_CATALOG.filter((s) => {
      const catOk = category === 'Semua' || s.category === category;
      const q = serviceQuery.trim().toLowerCase();
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, serviceQuery]);

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return submissions;
    return submissions.filter(
      (s) =>
        s.trackingCode.toLowerCase().includes(q) ||
        s.serviceName.toLowerCase().includes(q) ||
        s.serviceCode.toLowerCase().includes(q)
    );
  }, [historyQuery, submissions]);

  const stats = useMemo(() => {
    const total = submissions.length;
    const active = submissions.filter((s) =>
      ['MENUNGGU_RT', 'MENUNGGU_RW', 'MENUNGGU', 'MENUNGGU_SUPERVISOR', 'DIPROSES'].includes(
        s.status
      )
    ).length;
    const done = submissions.filter((s) => ['DISETUJUI', 'SELESAI'].includes(s.status)).length;
    return { total, active, done };
  }, [submissions]);

  return (
    <div className="space-y-6">
      {successBanner && (
        <div className="p-4 rounded-xl bg-[#CCF2E3] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE] text-sm font-medium flex items-center justify-between gap-3">
          <span>
            Permohonan berhasil dikirim! Kode Tracking Anda:{' '}
            <strong className="font-mono">{successBanner}</strong>
          </span>
          <button
            onClick={() => setSuccessBanner(null)}
            className="text-xs font-bold underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* TAB: BERANDA */}
      {activeTab === 'beranda' && (
        <div className="space-y-6">
          {/* Editorial Hero Card */}
          <div className="relative rounded-2xl overflow-hidden bg-[#102A54] text-white p-6 sm:p-8">
            <img
              src="/src/assets/images/lantera_login_backdrop_1797656766993.jpg"
              alt="Suasana Lantera Mekarsari"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#081936]/95 via-[#102A54]/80 to-[#102A54]/50" />
            <div className="relative z-10 max-w-xl space-y-3">
              <p className="text-xs font-semibold text-[#F4A800]">
                {OFFICE_INFO.officeName} · {OFFICE_INFO.kota}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Halo, {userProfile?.displayName?.split(' ')[0] || 'Warga'}
              </h1>
              <p className="text-sm text-white/80 leading-relaxed">
                {OFFICE_INFO.tagline} Ajukan surat keterangan dengan mudah, pantau verifikasi RT/RW hingga selesai, atau tanyakan syarat kepada asisten Tera.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  onClick={() => onChangeTab('layanan')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4A800] text-[#081936] text-xs font-bold hover:opacity-95"
                >
                  <FilePlus2 className="w-4 h-4" />
                  Ajukan Layanan
                </button>
                <button
                  onClick={onOpenTera}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  Tanya Tera
                </button>
              </div>
            </div>
          </div>

          {/* Quick Actions & Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={() => onChangeTab('layanan')}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] hover:border-[#102A54] dark:hover:border-[#F4A800] transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Layanan Surat</p>
                <p className="text-base font-bold text-[#102A54] dark:text-white mt-0.5">
                  Ajukan Layanan
                </p>
                <p className="text-xs text-[#0E7C5B] dark:text-[#56D6AE] mt-1 tabular-nums">
                  12 jenis formulir resmi
                </p>
              </div>
              <FilePlus2 className="w-7 h-7 text-[#102A54] dark:text-[#F4A800] shrink-0" />
            </button>

            <button
              onClick={() => onChangeTab('riwayat')}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] hover:border-[#102A54] dark:hover:border-[#F4A800] transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Pemantauan Berkas</p>
                <p className="text-base font-bold text-[#102A54] dark:text-white mt-0.5">
                  Lacak Berkas
                </p>
                <p className="text-xs text-[#155EEF] dark:text-[#75A3FF] mt-1 tabular-nums">
                  {stats.active} berjalan · {stats.done} selesai
                </p>
              </div>
              <Clock className="w-7 h-7 text-[#155EEF] dark:text-[#75A3FF] shrink-0" />
            </button>

            <button
              onClick={onOpenTera}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] hover:border-[#0E7C5B] transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Asisten AI</p>
                <p className="text-base font-bold text-[#102A54] dark:text-white mt-0.5">
                  Live Chat (Tera)
                </p>
                <p className="text-xs text-[#0E7C5B] dark:text-[#56D6AE] mt-1">
                  Tanya syarat & jam kantor
                </p>
              </div>
              <img
                src="/src/assets/images/lantera_tera_avatar_1797656766235.jpg"
                alt="Tera"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0"
              />
            </button>
          </div>

          {/* Recent Submissions */}
          <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#CFD8E5] dark:border-[#23385B] flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#102A54] dark:text-white">
                Pengajuan Terbaru
              </h2>
              <button
                onClick={() => onChangeTab('riwayat')}
                className="text-xs font-semibold text-[#102A54] dark:text-[#F4A800] hover:underline whitespace-nowrap"
              >
                Lihat Semua
              </button>
            </div>
            {loadingSubs ? (
              <div className="p-6 text-sm text-[#4B5B71] dark:text-[#9DB0CA]">
                Memuat pengajuan Anda...
              </div>
            ) : submissions.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  Belum ada pengajuan surat
                </p>
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
                  Pilih salah satu dari 12 layanan surat untuk memulai permohonan pertama Anda.
                </p>
                <button
                  onClick={() => onChangeTab('layanan')}
                  className="px-4 py-2.5 rounded-xl bg-[#102A54] text-white text-xs font-semibold"
                >
                  Pilih Layanan Surat
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#CFD8E5]/70 dark:divide-[#23385B]">
                {submissions.slice(0, 5).map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSub(sub)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-[#F6F8FB] dark:hover:bg-[#142544] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111B2B] dark:text-[#EDF2F9] truncate">
                        {sub.serviceName}
                      </p>
                      <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5 tabular-nums">
                        {sub.trackingCode} · {sub.serviceCode} · {formatDateTimeId(sub.createdAt)}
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
          </div>
        </div>
      )}

      {/* TAB: KATALOG 12 LAYANAN */}
      {activeTab === 'layanan' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
              Katalog 12 Layanan Surat
            </h1>
            <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
              Pilih jenis surat keterangan yang Anda butuhkan untuk mengisi formulir digital.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#4B5B71] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={serviceQuery}
                onChange={(e) => setServiceQuery(e.target.value)}
                placeholder="Cari kode atau nama surat (mis. SKU, F.24, Domisili)..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none focus:border-[#102A54]"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F0F4F9] dark:bg-[#142544] rounded-xl overflow-x-auto">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    category === cat
                      ? 'bg-white dark:bg-[#0E1C36] text-[#102A54] dark:text-white shadow-sm'
                      : 'text-[#4B5B71] dark:text-[#9DB0CA] hover:text-[#111B2B] dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredServices.map((srv) => {
              const reqCount = srv.attachments.filter((a) => a.required).length;
              return (
                <div
                  key={srv.code}
                  className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#102A54] dark:hover:border-[#F4A800] transition-colors"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#0E7C5B] dark:text-[#56D6AE]">
                      {srv.code} · {srv.category} · {srv.letterPrefix}
                    </p>
                    <h3 className="text-base font-bold text-[#102A54] dark:text-white leading-snug">
                      {srv.name}
                    </h3>
                    <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] leading-relaxed">
                      {srv.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#CFD8E5]/60 dark:border-[#23385B]">
                    <span className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                      {reqCount} berkas wajib
                    </span>
                    <button
                      onClick={() => setSelectedService(srv)}
                      className="px-3.5 py-2 rounded-lg bg-[#102A54] text-white text-xs font-semibold hover:bg-[#1C3F78] whitespace-nowrap"
                    >
                      Ajukan
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: RIWAYAT / LACAK BERKAS */}
      {activeTab === 'riwayat' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
              Riwayat & Lacak Berkas
            </h1>
            <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
              Pantau status verifikasi RT/RW hingga penerbitan surat resmi Anda.
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#4B5B71] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Cari kode tracking (LM-2026-...) atau nama layanan..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none"
            />
          </div>

          <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden">
            {loadingSubs ? (
              <div className="p-6 text-sm text-[#4B5B71]">Memuat riwayat...</div>
            ) : filteredHistory.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4B5B71] dark:text-[#9DB0CA]">
                Tidak ada berkas yang cocok dengan pencarian Anda.
              </div>
            ) : (
              <div className="divide-y divide-[#CFD8E5]/70 dark:divide-[#23385B]">
                {filteredHistory.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSub(sub)}
                    className="w-full p-5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F6F8FB] dark:hover:bg-[#142544] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                        <span className="font-mono font-bold text-[#102A54] dark:text-[#F4A800]">
                          {sub.trackingCode}
                        </span>
                        <span>·</span>
                        <span>{sub.serviceCode}</span>
                        <span>·</span>
                        <span>{formatDateTimeId(sub.createdAt)}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#111B2B] dark:text-[#EDF2F9]">
                        {sub.serviceName}
                      </h3>
                      <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
                        {sub.statusNote || '-'}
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
          </div>
        </div>
      )}

      {selectedService && (
        <SubmissionFormModal
          service={selectedService}
          inputRole="warga"
          onClose={() => setSelectedService(null)}
          onSubmitted={(code) => {
            setSelectedService(null);
            setSuccessBanner(code);
            onChangeTab('riwayat');
          }}
        />
      )}

      {selectedSub && (
        <SubmissionDetailModal
          submission={selectedSub}
          onClose={() => setSelectedSub(null)}
          onUpdated={() => setSelectedSub(null)}
        />
      )}
    </div>
  );
}
