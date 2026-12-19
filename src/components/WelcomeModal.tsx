import { CheckCircle2, Clock, ShieldCheck, X } from 'lucide-react';
import { OFFICE_INFO } from '../config/officialData';

interface WelcomeModalProps {
  open: boolean;
  onClose: () => void;
  userName?: string;
}

export function WelcomeModal({ open, onClose, userName }: WelcomeModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081936]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl overflow-hidden shadow-2xl">
        <div className="relative px-6 pt-7 pb-6 bg-[#102A54] text-white">
          <button
            onClick={onClose}
            aria-label="Tutup sambutan"
            className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 mb-4">
            <img
              src="/src/assets/images/lantera_emblem_mark_1797656768260.jpg"
              alt="Lambang LANTERA MEKARSARI"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg bg-white object-contain p-1 shrink-0"
            />
            <div>
              <p className="text-xs font-medium text-[#F4A800]">{OFFICE_INFO.appName}</p>
              <p className="text-xs text-white/75">{OFFICE_INFO.kota}, {OFFICE_INFO.provinsi}</p>
            </div>
          </div>
          <h2 id="welcome-modal-title" className="text-2xl font-bold tracking-tight text-balance">
            Pelayanan Administrasi Dalam Genggaman
          </h2>
          <p className="mt-2 text-sm text-white/80 leading-relaxed">
            {userName ? `Selamat datang, ${userName}. ` : ''}
            {OFFICE_INFO.tagline} Ajukan dan pantau surat keterangan Kelurahan Mekarsari langsung dari ponsel maupun komputer Anda.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] text-center">
              <Clock className="w-5 h-5 text-[#102A54] dark:text-[#F4A800] mx-auto mb-1.5" />
              <p className="text-xs font-bold text-[#111B2B] dark:text-[#EDF2F9]">Cepat</p>
              <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5">Isi formulir digital</p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] text-center">
              <CheckCircle2 className="w-5 h-5 text-[#0E7C5B] dark:text-[#56D6AE] mx-auto mb-1.5" />
              <p className="text-xs font-bold text-[#111B2B] dark:text-[#EDF2F9]">Transparan</p>
              <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5">Lacak tiap tahap</p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] text-center">
              <ShieldCheck className="w-5 h-5 text-[#B87100] dark:text-[#F4A800] mx-auto mb-1.5" />
              <p className="text-xs font-bold text-[#111B2B] dark:text-[#EDF2F9]">Terpercaya</p>
              <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5">Terverifikasi resmi</p>
            </div>
          </div>

          <div className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] space-y-1 border-t border-[#CFD8E5] dark:border-[#23385B] pt-4">
            <p className="font-semibold text-[#111B2B] dark:text-[#EDF2F9]">Jam Pelayanan Kantor:</p>
            <p>{OFFICE_INFO.hoursMonThu}</p>
            <p>{OFFICE_INFO.hoursFri}</p>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-[#102A54] text-white text-sm font-semibold hover:bg-[#1C3F78] transition-colors"
          >
            Mulai Menggunakan Layanan
          </button>
        </div>
      </div>
    </div>
  );
}
