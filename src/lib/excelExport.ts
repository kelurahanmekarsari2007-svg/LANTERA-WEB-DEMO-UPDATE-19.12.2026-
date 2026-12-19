import * as XLSX from 'xlsx';
import { OfficialRecord, SubmissionRecord } from '../types';
import { formatDateTimeId, getSignerById, getStatusLabel } from './formatters';

export function exportSubmissionsExcel(
  submissions: SubmissionRecord[],
  periodLabel: string
): void {
  const rows = submissions.map((s, idx) => ({
    No: idx + 1,
    'Kode Tracking': s.trackingCode,
    'Kode Layanan': s.serviceCode,
    'Nama Layanan': s.serviceName,
    Kategori: s.category,
    'Nomor Surat': s.letterNumber || '-',
    Status: getStatusLabel(s.status),
    'Nama Pemohon': s.applicantName,
    NIK: `'${s.applicantNik}`,
    'No. KK': s.applicantKk ? `'${s.applicantKk}` : '-',
    'No. HP / WA': s.applicantPhone || '-',
    Lingkungan: s.lingkungan,
    'RW / RT': `RW ${s.rw} / RT ${s.rt}`,
    'Asal Input': s.createdByRole.toUpperCase(),
    'Verifikasi RT': s.rtVerified ? `Ya (${s.rtVerifiedBy || '-'})` : s.bypassed ? 'Bypass Admin' : 'Belum',
    'Verifikasi RW': s.rwVerified ? `Ya (${s.rwVerifiedBy || '-'})` : s.bypassed ? 'Bypass Admin' : 'Belum',
    Penandatangan: getSignerById(s.signerId).jabatan,
    'Jumlah Cetak PDF': s.printCount || 0,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan Pengajuan');

  worksheet['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 10 }, { wch: 30 }, { wch: 14 },
    { wch: 24 }, { wch: 18 }, { wch: 24 }, { wch: 18 }, { wch: 18 },
    { wch: 16 }, { wch: 18 }, { wch: 14 }, { wch: 14 }, { wch: 22 },
    { wch: 22 }, { wch: 20 }, { wch: 14 },
  ];

  const safeLabel = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(workbook, `Laporan_Pengajuan_Lantera_Mekarsari_${safeLabel}.xlsx`);
}

export function exportOfficialsLoginExcel(officials: OfficialRecord[]): void {
  const rows = officials.map((o, idx) => ({
    No: idx + 1,
    'Kode Wilayah': o.kodeWilayah,
    Jabatan: o.jenis === 'rw' ? 'Ketua RW' : 'Ketua RT',
    Lingkungan: o.lingkungan,
    RW: `RW ${o.rw}`,
    RT: o.jenis === 'rw' ? '-' : `RT ${o.rt}`,
    'Nama Pejabat': o.namaPejabat || '-',
    'No. HP / WA': o.noHp || '-',
    Username: o.username,
    Status: o.status,
    'Akun Google Tertaut': o.linkedEmail || '-',
    'UID Tertaut': o.linkedUid || '-',
    'Login Pertama': formatDateTimeId(o.firstLoginAt),
    'Login Terakhir': formatDateTimeId(o.lastLoginAt),
    'Jumlah Login': o.loginCount || 0,
    'Terakhir Diperbarui': formatDateTimeId(o.updatedAt),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Login RT RW');

  worksheet['!cols'] = [
    { wch: 5 }, { wch: 14 }, { wch: 12 }, { wch: 18 }, { wch: 8 }, { wch: 8 },
    { wch: 24 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 28 }, { wch: 24 },
    { wch: 20 }, { wch: 20 }, { wch: 12 }, { wch: 20 },
  ];

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `Rekap_Login_RT_RW_Mekarsari_${today}.xlsx`);
}
