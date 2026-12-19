import { OFFICE_INFO, OFFICIAL_SIGNERS, STATUS_META } from '../config/officialData';

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const secs = Number((value as { seconds: number }).seconds);
    return Number.isFinite(secs) ? new Date(secs * 1000) : null;
  }
  return null;
}

export function formatDateId(value: unknown): string {
  const d = toDate(value);
  if (!d) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateTimeId(value: unknown): string {
  const d = toDate(value);
  if (!d) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildTrackingCode(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = new Uint8Array(6);
  crypto.getRandomValues(rand);
  const code = Array.from(rand, (b) => chars[b % chars.length]).join('');
  return `LM-${year}-${code}`;
}

export function buildAutoLetterNumber(prefix: string, counter: number): string {
  const now = new Date();
  const year = now.getFullYear();
  const num = String(Math.max(1, counter)).padStart(3, '0');
  return `${prefix} / ${num} / Mks / ${year}`;
}

export function buildWaLink(number: string, message?: string): string {
  const clean = number.replace(/[^0-9]/g, '');
  const intl = clean.startsWith('0') ? `62${clean.slice(1)}` : clean;
  if (!message) return `https://wa.me/${intl}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export function getSignerById(id: string) {
  return OFFICIAL_SIGNERS.find((s) => s.id === id) || OFFICIAL_SIGNERS[0];
}

export function getStatusLabel(status: string): string {
  return STATUS_META[status]?.label || status;
}

export function isFriendlyFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Akses ditolak oleh aturan keamanan Firestore. Pastikan akun dan peran Anda sesuai.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Kuota harian database tercapai. Silakan coba kembali esok hari setelah reset kuota.';
  }
  if (raw.includes('offline') || raw.includes('unavailable')) {
    return 'Koneksi internet atau database sedang terganggu. Periksa jaringan Anda lalu coba lagi.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) return parsed.error;
  } catch {
    // Plain error message
  }
  return raw || 'Terjadi kesalahan. Silakan coba kembali.';
}

export function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Audio playback may be blocked before interaction
  }
}

export function openDefaultAdminWa(contextText?: string): string {
  const msg =
    contextText ||
    `Halo Admin ${OFFICE_INFO.officeName}, saya memerlukan bantuan terkait layanan ${OFFICE_INFO.appName}.`;
  return buildWaLink(OFFICE_INFO.whatsappNumber, msg);
}
