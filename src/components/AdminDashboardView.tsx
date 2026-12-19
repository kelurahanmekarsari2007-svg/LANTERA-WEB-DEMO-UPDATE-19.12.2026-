import { useEffect, useState } from 'react';
import {
  FileText,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { OFFICE_INFO } from '../config/officialData';
import { db } from '../lib/firebase';
import { SubmissionRecord } from '../types';

interface AdminDashboardViewProps {
  onNavigate: (tab: string) => void;
}

export function AdminDashboardView({ onNavigate }: AdminDashboardViewProps) {
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({
    totalSubs: 0,
    menunggu: 0,
    diproses: 0,
    disetujui: 0,
    selesai: 0,
    ditolak: 0,
    totalCitizens: 0,
    activeOfficials: 0,
  });

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      setLoading(true);
      try {
        const [subSnap, citSnap, staffSnap] = await Promise.all([
          getDocs(query(collection(db, 'submissions'), limit(500))),
          getDocs(query(collection(db, 'citizens'), limit(500))),
          getDocs(collection(db, 'staffRoles')),
        ]);
        if (!active) return;

        const subs = subSnap.docs.map((d) => d.data() as SubmissionRecord);
        setCounts({
          totalSubs: subs.length,
          menunggu: subs.filter((s) =>
            ['MENUNGGU_RT', 'MENUNGGU_RW', 'MENUNGGU', 'MENUNGGU_SUPERVISOR'].includes(s.status)
          ).length,
          diproses: subs.filter((s) => s.status === 'DIPROSES').length,
          disetujui: subs.filter((s) => s.status === 'DISETUJUI').length,
          selesai: subs.filter((s) => s.status === 'SELESAI').length,
          ditolak: subs.filter((s) => s.status === 'DITOLAK').length,
          totalCitizens: citSnap.size,
          activeOfficials: staffSnap.size,
        });
      } catch (err) {
        console.error('Admin dashboard stats error:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl overflow-hidden bg-[#102A54] text-white p-6 sm:p-7">
        <img
          src="/src/assets/images/lantera_login_backdrop_1797656766993.jpg"
          alt="Dashboard Admin Kelurahan Mekarsari"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="relative z-10 max-w-xl space-y-2">
          <p className="text-xs font-semibold text-[#F4A800]">Panel Kendali Admin</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {OFFICE_INFO.officeName}
          </h1>
          <p className="text-sm text-white/80">
            Ringkasan statistik permohonan layanan, database warga, dan status keaktifan Ketua RT/RW se-Kelurahan Mekarsari.
          </p>
        </div>
      </div>

      {/* Main Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Pengajuan', val: counts.totalSubs, accent: 'text-[#102A54] dark:text-white' },
          { label: 'Antrean Perlu Tindakan', val: counts.menunggu, accent: 'text-[#B46900] dark:text-[#F6C453]' },
          { label: 'Diproses / Disetujui', val: counts.diproses + counts.disetujui, accent: 'text-[#155EEF] dark:text-[#75A3FF]' },
          { label: 'Surat Selesai', val: counts.selesai, accent: 'text-[#0B6B7C] dark:text-[#5ACCE0]' },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5"
          >
            <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">{card.label}</p>
            <p className={`text-3xl font-bold mt-2 tabular-nums ${card.accent}`}>
              {loading ? '—' : card.val}
            </p>
          </div>
        ))}
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5">
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Permohonan Ditolak</p>
          <p className="text-2xl font-bold text-[#C0262D] dark:text-[#FF7D82] mt-1 tabular-nums">
            {loading ? '—' : counts.ditolak}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5">
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Total Warga Terdaftar</p>
          <p className="text-2xl font-bold text-[#0E7C5B] dark:text-[#56D6AE] mt-1 tabular-nums">
            {loading ? '—' : counts.totalCitizens}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5">
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Pejabat RT/RW Aktif</p>
          <p className="text-2xl font-bold text-[#102A54] dark:text-[#F4A800] mt-1 tabular-nums">
            {loading ? '—' : counts.activeOfficials}{' '}
            <span className="text-sm font-medium text-[#4B5B71] dark:text-[#9DB0CA]">/ 124</span>
          </p>
        </div>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { id: 'permohonan', label: 'Kelola Permohonan', desc: 'Verifikasi, bypass, cetak PDF & ekspor', icon: FileText },
          { id: 'warga', label: 'Database Warga', desc: 'CRUD kependudukan & pencarian NIK', icon: Users },
          { id: 'pejabat', label: 'Pejabat RT / RW', desc: 'Invite SHA-256 & rekap login', icon: ShieldCheck },
          { id: 'pengaturan', label: 'Pengaturan Kantor', desc: 'Kop surat, penandatangan & akses', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] hover:border-[#102A54] dark:hover:border-[#F4A800] transition-colors space-y-2"
            >
              <Icon className="w-6 h-6 text-[#102A54] dark:text-[#F4A800]" />
              <p className="text-sm font-bold text-[#102A54] dark:text-white">{item.label}</p>
              <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">{item.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
