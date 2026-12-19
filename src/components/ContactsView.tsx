import { AlertTriangle, Clock, Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { EMERGENCY_CONTACTS, OFFICE_INFO } from '../config/officialData';
import { buildWaLink } from '../lib/formatters';

export function ContactsView() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A54] dark:text-white tracking-tight">
          Kontak Resmi & Darurat
        </h1>
        <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
          Hubungi Kantor Kelurahan Mekarsari maupun layanan tanggap darurat Kota Banjar.
        </p>
      </div>

      {/* Office Info Card */}
      <div className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#102A54] dark:text-white">{OFFICE_INFO.officeName}</h2>
            <p className="text-sm text-[#4B5B71] dark:text-[#9DB0CA] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0E7C5B] shrink-0" />
              {OFFICE_INFO.address}
            </p>
          </div>
          <a
            href={buildWaLink(OFFICE_INFO.whatsappNumber, `Halo Admin ${OFFICE_INFO.officeName}, saya ingin bertanya mengenai layanan administrasi.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#128C4A] text-white text-xs font-semibold hover:opacity-90"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp Admin ({OFFICE_INFO.whatsappDisplay})
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#CFD8E5] dark:border-[#23385B] text-xs">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#B87100] dark:text-[#F4A800] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#111B2B] dark:text-[#EDF2F9]">Jam Pelayanan</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5">{OFFICE_INFO.hoursMonThu}</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA]">{OFFICE_INFO.hoursFri}</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA]">{OFFICE_INFO.hoursNote}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-[#102A54] dark:text-[#75A3FF] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#111B2B] dark:text-[#EDF2F9]">Pos-el Resmi</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5 break-all">{OFFICE_INFO.email}</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA] break-all">{OFFICE_INFO.frontOfficeEmail}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Globe className="w-4 h-4 text-[#0E7C5B] dark:text-[#56D6AE] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#111B2B] dark:text-[#EDF2F9]">Website Resmi</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA] mt-0.5 break-all">{OFFICE_INFO.website}</p>
              <p className="text-[#4B5B71] dark:text-[#9DB0CA]">Telp. {OFFICE_INFO.phone}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Contacts List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EMERGENCY_CONTACTS.map((c) => (
          <div
            key={c.id}
            className="bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                {c.urgent && <AlertTriangle className="w-4 h-4 text-[#C0262D] shrink-0" />}
                <h3 className="text-sm font-bold text-[#111B2B] dark:text-[#EDF2F9] truncate">
                  {c.name}
                </h3>
              </div>
              <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">{c.role}</p>
              <p className={`text-sm font-bold tabular-nums ${c.urgent ? 'text-[#C0262D] dark:text-[#FF7D82]' : 'text-[#102A54] dark:text-[#D8E4F8]'}`}>
                {c.phoneDisplay}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={c.telHref}
                aria-label={`Telepon ${c.name}`}
                className={`h-10 px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-white ${
                  c.urgent ? 'bg-[#C0262D]' : 'bg-[#102A54]'
                }`}
              >
                <Phone className="w-4 h-4" />
                <span className="hidden sm:inline">Telp</span>
              </a>
              {c.waNumber && (
                <a
                  href={buildWaLink(c.waNumber, `Halo ${c.name}, saya warga Kelurahan Mekarsari.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`WhatsApp ${c.name}`}
                  className="h-10 px-3 rounded-xl bg-[#128C4A] text-white flex items-center gap-1.5 text-xs font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="hidden sm:inline">WA</span>
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
