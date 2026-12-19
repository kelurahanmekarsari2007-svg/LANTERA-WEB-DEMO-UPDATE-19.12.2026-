import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, FileText, Trash2, Upload, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  LEGAL_STATEMENT_TEXT,
  LINGKUNGAN_LIST,
  TERRITORY_MAP,
  getRtListForRw,
} from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { buildTrackingCode, formatBytes, isFriendlyFirestoreError } from '../lib/formatters';
import { CompressedImageResult, compressImageToBase64 } from '../lib/imageUtils';
import { ServiceDef, SubmissionRecord } from '../types';

interface SubmissionFormModalProps {
  service: ServiceDef;
  onClose: () => void;
  onSubmitted: (trackingCode: string) => void;
  inputRole: 'warga' | 'front_office' | 'admin';
}

export function SubmissionFormModal({
  service,
  onClose,
  onSubmitted,
  inputRole,
}: SubmissionFormModalProps) {
  const { firebaseUser, userProfile, officeSettings } = useAuth();

  const shouldAutofill = inputRole === 'warga';
  const defaultLingkungan =
    (shouldAutofill && userProfile?.lingkungan) || LINGKUNGAN_LIST[0];
  const defaultRw =
    (shouldAutofill && userProfile?.rw) ||
    TERRITORY_MAP[defaultLingkungan]?.[0] ||
    '001';
  const defaultRt =
    (shouldAutofill && userProfile?.rt) ||
    getRtListForRw(defaultRw)[0] ||
    '001';

  const [subType, setSubType] = useState(service.subTypes?.[0] || '');
  const [applicantName, setApplicantName] = useState(
    shouldAutofill ? userProfile?.displayName || '' : ''
  );
  const [applicantNik, setApplicantNik] = useState(
    shouldAutofill ? userProfile?.nik || '' : ''
  );
  const [applicantKk, setApplicantKk] = useState(
    shouldAutofill ? userProfile?.noKk || '' : ''
  );
  const [applicantPhone, setApplicantPhone] = useState(
    shouldAutofill ? userProfile?.noHp || '' : ''
  );
  const [applicantAddress, setApplicantAddress] = useState(
    shouldAutofill ? userProfile?.alamat || '' : ''
  );
  const [lingkungan, setLingkungan] = useState(defaultLingkungan);
  const [rw, setRw] = useState(defaultRw);
  const [rt, setRt] = useState(defaultRt);
  const [extraData, setExtraData] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<Record<string, CompressedImageResult>>({});
  const [compressingSlot, setCompressingSlot] = useState<string | null>(null);
  const [statementAccepted, setStatementAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const rwOptions = TERRITORY_MAP[lingkungan] || TERRITORY_MAP[LINGKUNGAN_LIST[0]];
  const rtOptions = getRtListForRw(rw);

  useEffect(() => {
    if (!rwOptions.includes(rw)) {
      const nextRw = rwOptions[0];
      setRw(nextRw);
      setRt(getRtListForRw(nextRw)[0]);
    }
  }, [lingkungan, rw, rwOptions]);

  useEffect(() => {
    if (!rtOptions.includes(rt)) {
      setRt(rtOptions[0]);
    }
  }, [rt, rtOptions]);

  const handleFileChange = async (slotId: string, file?: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setCompressingSlot(slotId);
    try {
      const compressed = await compressImageToBase64(file);
      setAttachments((prev) => ({ ...prev, [slotId]: compressed }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setCompressingSlot(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);

    if (!applicantName.trim() || applicantNik.trim().length < 8) {
      setErrorMsg('Nama lengkap dan NIK minimal 8 digit wajib diisi.');
      return;
    }

    for (const field of service.extraFields) {
      if (field.required && !extraData[field.key]?.trim()) {
        const lbl =
          (subType && field.dynamicLabelBySubType?.[subType]) || field.label;
        setErrorMsg(`Kolom "${lbl}" wajib diisi.`);
        return;
      }
    }

    for (const slot of service.attachments) {
      if (slot.required && !attachments[slot.slotId]) {
        setErrorMsg(`Lampiran wajib "${slot.label}" belum diunggah.`);
        return;
      }
    }

    if (!statementAccepted) {
      setErrorMsg('Anda wajib menyetujui pernyataan kebenaran data dan hukum.');
      return;
    }

    setSubmitting(true);
    try {
      const submissionId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const trackingCode = buildTrackingCode();
      const initialStatus =
        inputRole === 'front_office'
          ? 'MENUNGGU_SUPERVISOR'
          : inputRole === 'admin'
          ? 'MENUNGGU'
          : 'MENUNGGU_RT';

      const formDataPayload: Record<string, string> = { ...extraData };
      if (subType) formDataPayload.subJenis = subType;

      const uploadedSlots = Object.keys(attachments);
      const actorName = userProfile?.displayName || firebaseUser.displayName || firebaseUser.email || 'Pengguna';

      const payload: SubmissionRecord = {
        trackingCode,
        serviceCode: service.code,
        serviceName: service.name,
        category: service.category,
        letterPrefix: service.letterPrefix,
        signerId: officeSettings.defaultSignerId || 'lurah',
        status: initialStatus,
        createdByUid: firebaseUser.uid,
        createdByEmail: firebaseUser.email || '',
        createdByName: actorName,
        createdByRole: inputRole,
        lingkungan,
        rw,
        rt,
        applicantName: applicantName.trim().slice(0, 120),
        applicantNik: applicantNik.trim().slice(0, 20),
        applicantKk: applicantKk.trim().slice(0, 20),
        applicantPhone: applicantPhone.trim().slice(0, 25),
        applicantAddress: applicantAddress.trim().slice(0, 240),
        formData: formDataPayload,
        statementAccepted: true,
        rtVerified: false,
        rwVerified: false,
        bypassed: false,
        statusNote:
          inputRole === 'front_office'
            ? 'Dibuat Front Office, menunggu verifikasi Supervisor.'
            : inputRole === 'admin'
            ? 'Dibuat langsung oleh Admin Kelurahan.'
            : 'Permohonan baru menunggu verifikasi Ketua RT.',
        attachmentSlots: uploadedSlots,
        statusHistory: [
          {
            status: initialStatus,
            actorUid: firebaseUser.uid,
            actorName,
            actorRole: inputRole,
            note: 'Permohonan diajukan.',
            at: new Date().toISOString(),
          },
        ],
        printCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const subPath = `submissions/${submissionId}`;
      try {
        await setDoc(doc(db, 'submissions', submissionId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, subPath);
      }

      // Upload each compressed attachment into subcollection
      for (const slotId of uploadedSlots) {
        const slotMeta = service.attachments.find((s) => s.slotId === slotId);
        const att = attachments[slotId];
        const attPath = `submissions/${submissionId}/attachments/${slotId}`;
        try {
          await setDoc(doc(db, 'submissions', submissionId, 'attachments', slotId), {
            slotId,
            label: slotMeta?.label || slotId,
            mimeType: att.mimeType,
            dataUrl: att.dataUrl,
            sizeBytes: att.sizeBytes,
            uploadedByUid: firebaseUser.uid,
            uploadedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, attPath);
        }
      }

      onSubmitted(trackingCode);
    } catch (err) {
      setErrorMsg(isFriendlyFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#081936]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-[#102A54] text-white shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#F4A800]">
              {service.code} · {service.category} · {service.letterPrefix}
            </p>
            <h2 className="text-lg font-bold tracking-tight mt-0.5 truncate">{service.name}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup formulir"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82] text-xs font-medium leading-relaxed">
              {errorMsg}
            </div>
          )}

          {service.subTypes && service.subTypes.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#102A54] dark:text-[#D8E4F8]">
                Pilih Jenis Badan / Instansi
              </label>
              <select
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm text-[#111B2B] dark:text-[#EDF2F9] outline-none"
              >
                {service.subTypes.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Section 1: Data Pemohon */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#102A54] dark:text-white flex items-center gap-2 border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
              <FileText className="w-4 h-4 text-[#0E7C5B]" />
              Data Pemohon
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Sesuai e-KTP"
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none focus:border-[#102A54]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  NIK (16 Digit) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={16}
                  value={applicantNik}
                  onChange={(e) => setApplicantNik(e.target.value.replace(/\D/g, ''))}
                  placeholder="3279..."
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums outline-none focus:border-[#102A54]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  No. Kartu Keluarga (KK)
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={applicantKk}
                  onChange={(e) => setApplicantKk(e.target.value.replace(/\D/g, ''))}
                  placeholder="3279..."
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums outline-none focus:border-[#102A54]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  No. HP / WhatsApp
                </label>
                <input
                  type="tel"
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  placeholder="08..."
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums outline-none focus:border-[#102A54]"
                />
              </div>
            </div>

            {/* Wilayah berjenjang */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  Lingkungan *
                </label>
                <select
                  value={lingkungan}
                  onChange={(e) => setLingkungan(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none"
                >
                  {LINGKUNGAN_LIST.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  RW *
                </label>
                <select
                  value={rw}
                  onChange={(e) => setRw(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums outline-none"
                >
                  {rwOptions.map((r) => (
                    <option key={r} value={r}>
                      RW {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                  RT *
                </label>
                <select
                  value={rt}
                  onChange={(e) => setRt(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums outline-none"
                >
                  {rtOptions.map((t) => (
                    <option key={t} value={t}>
                      RT {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                Alamat Lengkap
              </label>
              <textarea
                rows={2}
                value={applicantAddress}
                onChange={(e) => setApplicantAddress(e.target.value)}
                placeholder="Nama jalan / gang / nomor rumah"
                className="w-full p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none focus:border-[#102A54]"
              />
            </div>
          </div>

          {/* Section 2: Detail Khusus Layanan */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
              Detail {service.shortName}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {service.extraFields.map((field) => {
                const label =
                  (subType && field.dynamicLabelBySubType?.[subType]) || field.label;
                return (
                  <div
                    key={field.key}
                    className={field.type === 'textarea' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}
                  >
                    <label className="block text-xs font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                      {label} {field.required ? '*' : ''}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        required={field.required}
                        value={extraData[field.key] || ''}
                        onChange={(e) =>
                          setExtraData((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none"
                      >
                        <option value="">-- Pilih --</option>
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        rows={2}
                        required={field.required}
                        value={extraData[field.key] || ''}
                        onChange={(e) =>
                          setExtraData((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="w-full p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none"
                      />
                    ) : (
                      <input
                        type={field.type}
                        required={field.required}
                        value={extraData[field.key] || ''}
                        onChange={(e) =>
                          setExtraData((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="w-full h-11 px-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Unggah Lampiran */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
              Persyaratan Berkas (Otomatis Dikompres)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {service.attachments.map((slot) => {
                const uploaded = attachments[slot.slotId];
                const isCompressing = compressingSlot === slot.slotId;
                return (
                  <div
                    key={slot.slotId}
                    className="p-3.5 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] bg-[#F6F8FB] dark:bg-[#142544] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#111B2B] dark:text-[#EDF2F9]">
                          {slot.label}{' '}
                          <span className={slot.required ? 'text-[#C0262D]' : 'text-[#4B5B71] dark:text-[#9DB0CA]'}>
                            {slot.required ? '(Wajib)' : '(Opsional)'}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA]">{slot.hint}</p>
                      </div>
                      {uploaded && (
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => {
                              const next = { ...prev };
                              delete next[slot.slotId];
                              return next;
                            })
                          }
                          aria-label={`Hapus ${slot.label}`}
                          className="p-1.5 rounded-lg text-[#C0262D] hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {uploaded ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={uploaded.dataUrl}
                          alt={slot.label}
                          className="w-16 h-12 object-cover rounded-lg border border-[#CFD8E5] dark:border-[#23385B] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0E7C5B] dark:text-[#56D6AE] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Siap diunggah
                          </p>
                          <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                            {formatBytes(uploaded.sizeBytes)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <label className="flex-1 h-10 rounded-lg border border-dashed border-[#102A54]/40 dark:border-[#F4A800]/40 bg-white dark:bg-[#0E1C36] flex items-center justify-center gap-1.5 text-xs font-semibold text-[#102A54] dark:text-[#D8E4F8] cursor-pointer hover:border-[#102A54]">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isCompressing ? 'Memproses...' : 'Pilih Foto'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileChange(slot.slotId, e.target.files?.[0])}
                          />
                        </label>
                        <label className="h-10 px-3 rounded-lg bg-[#102A54] text-white flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-[#1C3F78]">
                          <Camera className="w-3.5 h-3.5" />
                          <span className="sr-only sm:not-sr-only">Kamera</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(e) => handleFileChange(slot.slotId, e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Legal Statement */}
          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#FFECB8]/45 dark:bg-[#3A2906]/50 border border-[#F4A800]/50 cursor-pointer">
            <input
              type="checkbox"
              checked={statementAccepted}
              onChange={(e) => setStatementAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[#102A54] shrink-0"
            />
            <span className="text-xs text-[#111B2B] dark:text-[#EDF2F9] leading-relaxed">
              {LEGAL_STATEMENT_TEXT}
            </span>
          </label>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#CFD8E5] dark:border-[#23385B]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-sm font-semibold text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(compressingSlot)}
              className="px-5 py-2.5 rounded-xl bg-[#0E7C5B] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? 'Mengirim Permohonan...' : 'Kirim Permohonan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
