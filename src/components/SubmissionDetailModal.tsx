import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Image as ImageIcon,
  Printer,
  ShieldAlert,
  Trash2,
  UserPlus,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { OFFICIAL_SIGNERS, ROLE_LABELS } from '../config/officialData';
import { useAuth } from '../context/AuthContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  buildAutoLetterNumber,
  formatBytes,
  formatDateTimeId,
  isFriendlyFirestoreError,
} from '../lib/formatters';
import { generateOfficialLetterPdf } from '../lib/pdfGenerator';
import {
  StatusHistoryEntry,
  SubmissionAttachment,
  SubmissionRecord,
  SubmissionStatus,
} from '../types';
import { StatusBadge } from './StatusBadge';

interface SubmissionDetailModalProps {
  submission: SubmissionRecord;
  onClose: () => void;
  onUpdated: () => void;
  onDeleted?: () => void;
}

export function SubmissionDetailModal({
  submission,
  onClose,
  onUpdated,
  onDeleted,
}: SubmissionDetailModalProps) {
  const { firebaseUser, userProfile, role, staffRole, officeSettings } = useAuth();

  const [attachments, setAttachments] = useState<SubmissionAttachment[]>([]);
  const [loadingAtt, setLoadingAtt] = useState(true);
  const [zoomImg, setZoomImg] = useState<SubmissionAttachment | null>(null);

  const [verifyChecked, setVerifyChecked] = useState(false);
  const [note, setNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);

  const [bypassReason, setBypassReason] = useState('');
  const [showBypassBox, setShowBypassBox] = useState(false);

  const [letterNumber, setLetterNumber] = useState(submission.letterNumber || '');
  const [signerId, setSignerId] = useState(
    submission.signerId || officeSettings.defaultSignerId || 'lurah'
  );
  const [editName, setEditName] = useState(submission.applicantName);
  const [editNik, setEditNik] = useState(submission.applicantNik);
  const [editKk, setEditKk] = useState(submission.applicantKk || '');
  const [editPhone, setEditPhone] = useState(submission.applicantPhone || '');
  const [editAddress, setEditAddress] = useState(submission.applicantAddress || '');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const signers = officeSettings.signers?.length ? officeSettings.signers : OFFICIAL_SIGNERS;

  useEffect(() => {
    let active = true;
    const loadAttachments = async () => {
      if (!submission.id) return;
      setLoadingAtt(true);
      try {
        const snap = await getDocs(collection(db, 'submissions', submission.id, 'attachments'));
        if (!active) return;
        setAttachments(snap.docs.map((d) => d.data() as SubmissionAttachment));
      } catch (err) {
        console.error('Load attachments error:', err);
      } finally {
        if (active) setLoadingAtt(false);
      }
    };
    loadAttachments();
    return () => {
      active = false;
    };
  }, [submission.id]);

  const actorName =
    userProfile?.displayName ||
    firebaseUser?.displayName ||
    staffRole?.kodeWilayah ||
    ROLE_LABELS[role];

  const appendHistory = (status: SubmissionStatus, entryNote: string): StatusHistoryEntry[] => {
    const base = Array.isArray(submission.statusHistory) ? submission.statusHistory : [];
    const next: StatusHistoryEntry[] = [
      ...base,
      {
        status,
        actorUid: firebaseUser?.uid || '',
        actorName,
        actorRole: role,
        note: entryNote,
        at: new Date().toISOString(),
      },
    ];
    return next.slice(-25);
  };

  const canRtVerify =
    role === 'rt' &&
    submission.status === 'MENUNGGU_RT' &&
    staffRole?.rw === submission.rw &&
    staffRole?.rt === submission.rt;

  const canRwVerify =
    role === 'rw' &&
    submission.status === 'MENUNGGU_RW' &&
    submission.rtVerified &&
    staffRole?.rw === submission.rw;

  const canFoProcess =
    role === 'front_office' &&
    submission.createdByRole === 'warga' &&
    (submission.rwVerified || submission.bypassed) &&
    ['MENUNGGU', 'DIPROSES', 'DISETUJUI'].includes(submission.status);

  const canSupervisorProcess =
    role === 'supervisor' &&
    submission.createdByRole === 'front_office' &&
    ['MENUNGGU_SUPERVISOR', 'DIPROSES', 'DISETUJUI'].includes(submission.status);

  const canAdminProcess = role === 'admin';
  const canPrintPdf =
    role === 'admin' ||
    (role === 'front_office' && submission.createdByRole === 'warga') ||
    (role === 'supervisor' && submission.createdByRole === 'front_office');

  const handleRtApprove = async () => {
    if (!submission.id) return;
    if (!verifyChecked) {
      setFeedback({ type: 'err', text: 'Centang pernyataan verifikasi Ketua RT terlebih dahulu.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'submissions', submission.id), {
        status: 'MENUNGGU_RW',
        rtVerified: true,
        rtVerifiedBy: `${staffRole?.kodeWilayah || 'RT'} - ${actorName}`,
        rtVerifiedAt: serverTimestamp(),
        rtStatementAccepted: true,
        rtNote: note.trim().slice(0, 400),
        statusNote: 'Diverifikasi Ketua RT, menunggu Ketua RW.',
        statusHistory: appendHistory('MENUNGGU_RW', note.trim() || 'Diverifikasi oleh Ketua RT.'),
        updatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'ok', text: 'Permohonan berhasil diverifikasi dan diteruskan ke Ketua RW.' });
      onUpdated();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRwApprove = async () => {
    if (!submission.id) return;
    if (!verifyChecked) {
      setFeedback({ type: 'err', text: 'Centang pernyataan verifikasi Ketua RW terlebih dahulu.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'submissions', submission.id), {
        status: 'MENUNGGU',
        rwVerified: true,
        rwVerifiedBy: `${staffRole?.kodeWilayah || 'RW'} - ${actorName}`,
        rwVerifiedAt: serverTimestamp(),
        rwStatementAccepted: true,
        rwNote: note.trim().slice(0, 400),
        statusNote: 'Diverifikasi Ketua RW, siap diproses Kelurahan.',
        statusHistory: appendHistory('MENUNGGU', note.trim() || 'Diverifikasi oleh Ketua RW.'),
        updatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'ok', text: 'Permohonan berhasil diverifikasi dan diteruskan ke Kelurahan.' });
      onUpdated();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!submission.id) return;
    if (rejectReason.trim().length < 3) {
      setFeedback({ type: 'err', text: 'Alasan penolakan wajib diisi minimal 3 karakter.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const patch: Record<string, unknown> = {
        status: 'DITOLAK',
        rejectionReason: rejectReason.trim().slice(0, 400),
        statusNote: `Ditolak: ${rejectReason.trim().slice(0, 380)}`,
        statusHistory: appendHistory('DITOLAK', rejectReason.trim()),
        updatedAt: serverTimestamp(),
      };
      if (canRtVerify) patch.rtNote = rejectReason.trim().slice(0, 400);
      if (canRwVerify) patch.rwNote = rejectReason.trim().slice(0, 400);
      await updateDoc(doc(db, 'submissions', submission.id), patch);
      setFeedback({ type: 'ok', text: 'Permohonan telah ditolak beserta catatan.' });
      setShowRejectBox(false);
      onUpdated();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleBypassRtRw = async () => {
    if (!submission.id || role !== 'admin') return;
    if (bypassReason.trim().length < 3) {
      setFeedback({ type: 'err', text: 'Alasan bypass RT/RW wajib diisi minimal 3 karakter.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'submissions', submission.id), {
        status: 'MENUNGGU',
        bypassed: true,
        bypassReason: bypassReason.trim().slice(0, 400),
        bypassBy: actorName,
        statusNote: `Bypass verifikasi RT/RW oleh Admin: ${bypassReason.trim()}`,
        statusHistory: appendHistory('MENUNGGU', `Bypass RT/RW: ${bypassReason.trim()}`),
        updatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'ok', text: 'Bypass RT/RW berhasil. Permohonan siap diproses.' });
      setShowBypassBox(false);
      onUpdated();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateStatus = async (targetStatus: SubmissionStatus) => {
    if (!submission.id) return;
    setBusy(true);
    setFeedback(null);
    try {
      const nextLetterNum =
        letterNumber.trim() ||
        submission.letterNumber ||
        buildAutoLetterNumber(
          submission.letterPrefix,
          (officeSettings.counters?.[submission.letterPrefix] || 0) + 1
        );

      const patch: Record<string, unknown> = {
        status: targetStatus,
        letterNumber: nextLetterNum.slice(0, 80),
        signerId,
        applicantName: editName.trim().slice(0, 120),
        applicantNik: editNik.trim().slice(0, 20),
        applicantKk: editKk.trim().slice(0, 20),
        applicantPhone: editPhone.trim().slice(0, 25),
        applicantAddress: editAddress.trim().slice(0, 240),
        statusNote: note.trim().slice(0, 400) || `Status diubah ke ${targetStatus}.`,
        statusHistory: appendHistory(targetStatus, note.trim() || `Status diperbarui oleh ${ROLE_LABELS[role]}.`),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'submissions', submission.id), patch);
      setLetterNumber(nextLetterNum);
      setFeedback({ type: 'ok', text: 'Data dan status permohonan berhasil diperbarui.' });
      onUpdated();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handlePrintPdf = async () => {
    if (!submission.id) return;
    setBusy(true);
    try {
      const effectiveSubmission: SubmissionRecord = {
        ...submission,
        letterNumber: letterNumber.trim() || submission.letterNumber,
        signerId,
        applicantName: editName.trim() || submission.applicantName,
        applicantNik: editNik.trim() || submission.applicantNik,
        applicantKk: editKk.trim() || submission.applicantKk,
        applicantPhone: editPhone.trim() || submission.applicantPhone,
        applicantAddress: editAddress.trim() || submission.applicantAddress,
      };
      generateOfficialLetterPdf(effectiveSubmission, officeSettings);
      await updateDoc(doc(db, 'submissions', submission.id), {
        printCount: increment(1),
        lastPrintedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'ok', text: 'PDF surat resmi berhasil dibuat & diunduh.' });
      onUpdated();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveToCitizens = async () => {
    if (role !== 'admin') return;
    setBusy(true);
    setFeedback(null);
    try {
      await addDoc(collection(db, 'citizens'), {
        nik: editNik.trim().slice(0, 20),
        noKk: editKk.trim().slice(0, 20),
        nama: editName.trim().slice(0, 120),
        alamat: editAddress.trim().slice(0, 240),
        lingkungan: submission.lingkungan,
        rw: submission.rw,
        rt: submission.rt,
        noHp: editPhone.trim().slice(0, 25),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'ok', text: 'Data pemohon disimpan ke Database Warga.' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'citizens');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!submission.id || role !== 'admin') return;
    if (!window.confirm(`Hapus permohonan ${submission.trackingCode} secara permanen?`)) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'submissions', submission.id));
      onDeleted?.();
      onClose();
    } catch (err) {
      setFeedback({ type: 'err', text: isFriendlyFirestoreError(err) });
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#081936]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-[#102A54] text-white shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/80 mb-1">
              <span className="font-mono font-semibold text-[#F4A800]">{submission.trackingCode}</span>
              <span>·</span>
              <span>{submission.serviceCode}</span>
              <span>·</span>
              <span>RW {submission.rw} / RT {submission.rt}</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight truncate">{submission.serviceName}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup detail"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {feedback && (
            <div
              className={`p-3.5 rounded-xl text-xs font-medium ${
                feedback.type === 'ok'
                  ? 'bg-[#CCF2E3] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE]'
                  : 'bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Status Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#F0F4F9] dark:bg-[#142544]">
            <div className="space-y-1">
              <StatusBadge status={submission.status} />
              <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
                {submission.statusNote || 'Sedang dipantau dalam sistem.'}
              </p>
              {submission.rejectionReason && (
                <p className="text-xs font-semibold text-[#C0262D] dark:text-[#FF7D82]">
                  Alasan penolakan: {submission.rejectionReason}
                </p>
              )}
              {submission.bypassed && (
                <p className="text-xs font-semibold text-[#B87100] dark:text-[#F4A800]">
                  Bypass RT/RW oleh {submission.bypassBy || 'Admin'}: {submission.bypassReason}
                </p>
              )}
            </div>
            <div className="text-right text-xs text-[#4B5B71] dark:text-[#9DB0CA] space-y-0.5 tabular-nums">
              <p>Diajukan: {formatDateTimeId(submission.createdAt)}</p>
              <p>Cetak PDF: {submission.printCount || 0} kali</p>
              <p>Asal input: {ROLE_LABELS[submission.createdByRole] || submission.createdByRole}</p>
            </div>
          </div>

          {/* Applicant & Letter Data */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2">
              Data Pemohon & Surat
            </h3>
            {canAdminProcess || canFoProcess || canSupervisorProcess ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">Nama Pemohon</label>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">NIK</label>
                  <input value={editNik} onChange={(e) => setEditNik(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">No. KK</label>
                  <input value={editKk} onChange={(e) => setEditKk(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">No. HP / WA</label>
                  <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm tabular-nums" />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">Alamat</label>
                  <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">Nomor Surat</label>
                  <input
                    value={letterNumber}
                    onChange={(e) => setLetterNumber(e.target.value)}
                    placeholder={`Otomatis: ${submission.letterPrefix} / ...`}
                    className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA]">Pejabat Penandatangan</label>
                  <select
                    value={signerId}
                    onChange={(e) => setSignerId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F0F4F9] dark:bg-[#142544] border border-[#CFD8E5] dark:border-[#23385B] text-sm"
                  >
                    {signers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.jabatan} — {s.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                <div><dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Nama Pemohon</dt><dd className="font-semibold">{submission.applicantName}</dd></div>
                <div><dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">NIK</dt><dd className="font-semibold tabular-nums">{submission.applicantNik}</dd></div>
                <div><dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">No. KK</dt><dd className="font-medium tabular-nums">{submission.applicantKk || '-'}</dd></div>
                <div><dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Wilayah</dt><dd className="font-medium">{submission.lingkungan} · RW {submission.rw} / RT {submission.rt}</dd></div>
                <div><dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Nomor Surat</dt><dd className="font-medium">{submission.letterNumber || 'Belum diterbitkan'}</dd></div>
                <div><dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Alamat</dt><dd className="font-medium">{submission.applicantAddress || '-'}</dd></div>
              </dl>
            )}

            {submission.formData && Object.keys(submission.formData).length > 0 && (
              <div className="pt-3 border-t border-[#CFD8E5]/60 dark:border-[#23385B]/60 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                {Object.entries(submission.formData).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
                      {k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
                    </dt>
                    <dd className="font-medium break-words">{v || '-'}</dd>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attachments */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#0E7C5B]" />
              Lampiran Berkas ({attachments.length})
            </h3>
            {loadingAtt ? (
              <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Memuat pratinjau lampiran...</p>
            ) : attachments.length === 0 ? (
              <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Tidak ada berkas lampiran.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {attachments.map((att) => (
                  <button
                    key={att.slotId}
                    type="button"
                    onClick={() => setZoomImg(att)}
                    className="group text-left rounded-xl overflow-hidden border border-[#CFD8E5] dark:border-[#23385B] bg-[#F6F8FB] dark:bg-[#142544] hover:border-[#102A54]"
                  >
                    <div className="relative h-28 bg-black/5 overflow-hidden">
                      <img
                        src={att.dataUrl}
                        alt={att.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute right-2 bottom-2 w-7 h-7 rounded-lg bg-black/55 text-white flex items-center justify-center">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="text-xs font-semibold truncate">{att.label}</p>
                      <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] tabular-nums">
                        {formatBytes(att.sizeBytes)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Timeline */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#102A54] dark:text-white border-b border-[#CFD8E5] dark:border-[#23385B] pb-2 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B87100]" />
              Riwayat Status
            </h3>
            <div className="space-y-2.5">
              {(submission.statusHistory || []).map((entry, idx) => (
                <div
                  key={`${entry.at}_${idx}`}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#F6F8FB] dark:bg-[#142544] text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
                        {entry.actorName} ({ROLE_LABELS[entry.actorRole] || entry.actorRole})
                      </span>
                    </div>
                    <p className="text-[#4B5B71] dark:text-[#9DB0CA]">{entry.note}</p>
                  </div>
                  <span className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] whitespace-nowrap shrink-0 tabular-nums">
                    {formatDateTimeId(entry.at)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* RT / RW Verification Panel */}
          {(canRtVerify || canRwVerify) && (
            <div className="p-4 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] bg-[#F6F8FB] dark:bg-[#142544] space-y-3">
              <h4 className="text-sm font-bold text-[#102A54] dark:text-white">
                Verifikasi {canRtVerify ? 'Ketua RT' : 'Ketua RW'}
              </h4>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan verifikasi (opsional)"
                className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm"
              />
              <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifyChecked}
                  onChange={(e) => setVerifyChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0E7C5B]"
                />
                <span>
                  Saya menyatakan telah memeriksa data dan lampiran pemohon di wilayah saya serta membenarkan pengajuan ini.
                </span>
              </label>

              {showRejectBox && (
                <div className="space-y-2 pt-2">
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Wajib tulis alasan penolakan (min. 3 karakter)..."
                    className="w-full p-2.5 rounded-lg bg-white dark:bg-[#0E1C36] border border-[#C0262D] text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleReject}
                      disabled={busy}
                      className="px-4 py-2 rounded-lg bg-[#C0262D] text-white text-xs font-semibold"
                    >
                      Konfirmasi Tolak
                    </button>
                    <button
                      onClick={() => setShowRejectBox(false)}
                      className="px-3 py-2 rounded-lg border border-[#CFD8E5] dark:border-[#23385B] text-xs"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {!showRejectBox && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={canRtVerify ? handleRtApprove : handleRwApprove}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0E7C5B] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Setujui & Teruskan ke {canRtVerify ? 'Ketua RW' : 'Kelurahan'}
                  </button>
                  <button
                    onClick={() => setShowRejectBox(true)}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C0262D] text-white text-xs font-semibold"
                  >
                    <XCircle className="w-4 h-4" />
                    Tolak
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Admin / Front Office / Supervisor Action Panel */}
          {(canAdminProcess || canFoProcess || canSupervisorProcess) && (
            <div className="p-4 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] bg-[#F6F8FB] dark:bg-[#142544] space-y-3">
              <h4 className="text-sm font-bold text-[#102A54] dark:text-white">
                Tindakan Petugas ({ROLE_LABELS[role]})
              </h4>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan pemrosesan (opsional)"
                className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-sm"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleUpdateStatus('DIPROSES')}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-lg bg-[#155EEF] text-white text-xs font-semibold"
                >
                  Proses
                </button>
                <button
                  onClick={() => handleUpdateStatus('DISETUJUI')}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-lg bg-[#0E7C5B] text-white text-xs font-semibold"
                >
                  Setujui
                </button>
                <button
                  onClick={() => handleUpdateStatus('SELESAI')}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-lg bg-[#0B6B7C] text-white text-xs font-semibold"
                >
                  Tandai Selesai
                </button>
                <button
                  onClick={() => setShowRejectBox((v) => !v)}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-lg bg-[#C0262D] text-white text-xs font-semibold"
                >
                  Tolak
                </button>
                {canAdminProcess && !submission.rwVerified && !submission.bypassed && (
                  <button
                    onClick={() => setShowBypassBox((v) => !v)}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B87100] text-white text-xs font-semibold"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Bypass RT/RW
                  </button>
                )}
              </div>

              {showRejectBox && (
                <div className="space-y-2 pt-2">
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Wajib isi alasan penolakan (min. 3 karakter)"
                    className="w-full p-2.5 rounded-lg bg-white dark:bg-[#0E1C36] border border-[#C0262D] text-sm"
                  />
                  <button
                    onClick={handleReject}
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-[#C0262D] text-white text-xs font-semibold"
                  >
                    Konfirmasi Tolak Permohonan
                  </button>
                </div>
              )}

              {showBypassBox && (
                <div className="space-y-2 pt-2">
                  <textarea
                    rows={2}
                    value={bypassReason}
                    onChange={(e) => setBypassReason(e.target.value)}
                    placeholder="Wajib tulis alasan bypass verifikasi RT/RW..."
                    className="w-full p-2.5 rounded-lg bg-white dark:bg-[#0E1C36] border border-[#B87100] text-sm"
                  />
                  <button
                    onClick={handleBypassRtRw}
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-[#B87100] text-white text-xs font-semibold"
                  >
                    Konfirmasi Bypass RT/RW
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Footer Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#CFD8E5] dark:border-[#23385B]">
            <div className="flex flex-wrap gap-2">
              {canPrintPdf && (
                <button
                  onClick={handlePrintPdf}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#102A54] text-white text-xs font-semibold hover:bg-[#1C3F78]"
                >
                  <Printer className="w-4 h-4" />
                  Cetak PDF {submission.serviceCode === 'F.09' ? '(3-Up Landscape)' : 'Surat Resmi'}
                </button>
              )}
              {canAdminProcess && (
                <button
                  onClick={handleSaveToCitizens}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
                >
                  <UserPlus className="w-4 h-4 text-[#0E7C5B]" />
                  Simpan ke Data Warga
                </button>
              )}
            </div>
            {canAdminProcess && (
              <button
                onClick={handleDelete}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[#C0262D] hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216] text-xs font-semibold"
              >
                <Trash2 className="w-4 h-4" />
                Hapus
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Attachment Zoom Lightbox */}
      {zoomImg && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomImg(null)}
        >
          <div className="w-full max-w-4xl flex items-center justify-between text-white mb-3" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-semibold">{zoomImg.label}</p>
            <div className="flex items-center gap-2">
              <a
                href={zoomImg.dataUrl}
                download={`${submission.trackingCode}_${zoomImg.slotId}.jpg`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs"
              >
                <Download className="w-4 h-4" /> Unduh
              </a>
              <button
                onClick={() => setZoomImg(null)}
                className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <img
            src={zoomImg.dataUrl}
            alt={zoomImg.label}
            className="max-w-full max-h-[80vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
