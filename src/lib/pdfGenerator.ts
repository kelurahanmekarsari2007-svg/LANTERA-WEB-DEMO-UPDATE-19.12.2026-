import jsPDF from 'jspdf';
import { OFFICE_INFO, OFFICIAL_SIGNERS, getServiceByCode } from '../config/officialData';
import { OfficeSettings, SignerInfo, SubmissionRecord } from '../types';
import { buildAutoLetterNumber, formatDateId } from './formatters';

function getEffectiveSigner(submission: SubmissionRecord, settings?: OfficeSettings | null): SignerInfo {
  const list = settings?.signers?.length ? settings.signers : OFFICIAL_SIGNERS;
  return (
    list.find((s) => s.id === submission.signerId) ||
    list.find((s) => s.id === settings?.defaultSignerId) ||
    list[0]
  );
}

function drawKopSurat(doc: jsPDF, pageWidth: number, left: number, right: number, office?: OfficeSettings | null) {
  const centerX = (left + (pageWidth - right)) / 2;
  const address = office?.address || OFFICE_INFO.address;
  const phone = office?.phone || OFFICE_INFO.phone;
  const website = office?.website || OFFICE_INFO.website;
  const email = office?.email || OFFICE_INFO.email;

  // Emblem frame on left
  doc.setDrawColor(16, 42, 84);
  doc.setLineWidth(0.5);
  doc.rect(left, 16, 17, 19);
  doc.setFillColor(16, 42, 84);
  doc.rect(left + 1.2, 17.2, 14.6, 5.2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.text('BANJAR', left + 8.5, 20.6, { align: 'center' });
  doc.setTextColor(16, 42, 84);
  doc.setFontSize(6);
  doc.text('KOTA', left + 8.5, 27, { align: 'center' });
  doc.setFontSize(5);
  doc.text('MEKARSARI', left + 8.5, 31.5, { align: 'center' });

  // Letterhead text
  doc.setTextColor(17, 27, 43);
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text('PEMERINTAH KOTA BANJAR', centerX + 5, 19.5, { align: 'center' });
  doc.setFontSize(11.5);
  doc.text('KECAMATAN BANJAR', centerX + 5, 24.5, { align: 'center' });
  doc.setFontSize(15);
  doc.text('KELURAHAN MEKARSARI', centerX + 5, 30.2, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    `${address}  ·  Telp. ${phone}`,
    centerX + 5,
    34.8,
    { align: 'center' }
  );
  doc.text(
    `Laman: ${website}  ·  Pos-el: ${email}`,
    centerX + 5,
    38.4,
    { align: 'center' }
  );

  // Double rule line
  doc.setLineWidth(0.9);
  doc.setDrawColor(17, 27, 43);
  doc.line(left, 41, pageWidth - right, 41);
  doc.setLineWidth(0.3);
  doc.line(left, 42.1, pageWidth - right, 42.1);
}

function generateDeathCertificate3Up(submission: SubmissionRecord, settings?: OfficeSettings | null) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = 297;
  const pageH = 210;
  const colW = pageW / 3;
  const signer = getEffectiveSigner(submission, settings);
  const fd = submission.formData || {};
  const letterNum =
    submission.letterNumber || buildAutoLetterNumber(submission.letterPrefix || 'B/474.3', 1);

  const panels = ['ARSIP KELURAHAN', 'UNTUK KECAMATAN', 'UNTUK KELUARGA'];

  panels.forEach((panelLabel, idx) => {
    const ox = idx * colW;
    const pad = 7;
    const innerW = colW - pad * 2;
    const cx = ox + colW / 2;

    if (idx > 0) {
      doc.setLineDashPattern([2, 2], 0);
      doc.setDrawColor(150, 160, 175);
      doc.setLineWidth(0.3);
      doc.line(ox, 8, ox, pageH - 8);
      doc.setLineDashPattern([], 0);
    }

    doc.setDrawColor(210, 218, 230);
    doc.setLineWidth(0.2);
    doc.rect(ox + 4, 8, colW - 8, pageH - 16);

    doc.setTextColor(75, 91, 113);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(panelLabel, cx, 13, { align: 'center' });

    doc.setTextColor(17, 27, 43);
    doc.setFont('times', 'bold');
    doc.setFontSize(8.5);
    doc.text('PEMERINTAH KOTA BANJAR', cx, 20, { align: 'center' });
    doc.setFontSize(8);
    doc.text('KECAMATAN BANJAR', cx, 24, { align: 'center' });
    doc.setFontSize(10);
    doc.text('KELURAHAN MEKARSARI', cx, 28.5, { align: 'center' });
    doc.setFont('times', 'normal');
    doc.setFontSize(6.5);
    doc.text(settings?.address || OFFICE_INFO.address, cx, 32, { align: 'center' });

    doc.setLineWidth(0.6);
    doc.setDrawColor(17, 27, 43);
    doc.line(ox + pad, 34, ox + colW - pad, 34);
    doc.setLineWidth(0.2);
    doc.line(ox + pad, 35, ox + colW - pad, 35);

    doc.setFont('times', 'bold');
    doc.setFontSize(9.5);
    doc.text('SURAT KETERANGAN KEMATIAN', cx, 42, { align: 'center' });
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Nomor: ${letterNum}`, cx, 46, { align: 'center' });

    let y = 55;
    doc.setFontSize(7.8);
    const intro = doc.splitTextToSize(
      'Yang bertanda tangan di bawah ini, Lurah Mekarsari Kecamatan Banjar Kota Banjar, menerangkan bahwa:',
      innerW
    );
    doc.text(intro, ox + pad, y);
    y += intro.length * 4 + 3;

    const rows: [string, string][] = [
      ['Nama Lengkap', fd.namaAlmarhum || submission.applicantName],
      ['NIK', fd.nikAlmarhum || submission.applicantNik],
      ['Jenis Kelamin', fd.jenisKelaminAlm || '-'],
      ['Usia', fd.umurAlmarhum || '-'],
      ['Alamat', submission.applicantAddress || `Lingk. ${submission.lingkungan} RT ${submission.rt}/RW ${submission.rw}`],
      ['Tanggal Meninggal', fd.tanggalMeninggal ? formatDateId(fd.tanggalMeninggal) : '-'],
      ['Jam Meninggal', fd.jamMeninggal || '-'],
      ['Tempat Meninggal', fd.tempatMeninggal || '-'],
      ['Sebab Kematian', fd.sebabMeninggal || '-'],
      ['Pelapor', `${submission.applicantName} (${fd.hubunganPelapor || '-'})`],
    ];

    rows.forEach(([label, val]) => {
      doc.setFont('times', 'bold');
      doc.text(label, ox + pad, y);
      doc.setFont('times', 'normal');
      doc.text(':', ox + pad + 26, y);
      const wrapped = doc.splitTextToSize(String(val || '-'), innerW - 29);
      doc.text(wrapped, ox + pad + 29, y);
      y += Math.max(5.5, wrapped.length * 4.1 + 1.5);
    });

    y += 4;
    const closing = doc.splitTextToSize(
      'Demikian surat keterangan kematian ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.',
      innerW
    );
    doc.text(closing, ox + pad, y);

    const signY = 152;
    doc.setFontSize(7.6);
    doc.text(`Banjar, ${formatDateId(new Date())}`, cx + 10, signY, { align: 'center' });
    doc.text(signer.atasNama, cx + 10, signY + 4.2, { align: 'center' });
    doc.setFont('times', 'bold');
    doc.text(signer.subLabel, cx + 10, signY + 8.2, { align: 'center' });

    doc.text(signer.nama, cx + 10, signY + 29, { align: 'center' });
    doc.setFont('times', 'normal');
    doc.setFontSize(7);
    doc.text(`NIP. ${signer.nip}`, cx + 10, signY + 33, { align: 'center' });

    doc.setFontSize(6);
    doc.setTextColor(100, 110, 125);
    doc.text(`Kode Tracking: ${submission.trackingCode}`, ox + pad, pageH - 12);
    doc.setTextColor(17, 27, 43);
  });

  doc.save(`F09_Kematian_${submission.trackingCode}.pdf`);
}

export function generateOfficialLetterPdf(
  submission: SubmissionRecord,
  settings?: OfficeSettings | null
): void {
  const service = getServiceByCode(submission.serviceCode);
  if (service?.specialPdf === '3up_landscape' || submission.serviceCode === 'F.09') {
    generateDeathCertificate3Up(submission, settings);
    return;
  }

  // Standard A4 margins: Top 20mm (2cm), Right 25mm (2.5cm), Bottom 30mm (3cm), Left 20mm (2cm)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const left = 20;
  const right = 25;
  const contentW = pageW - left - right;
  const centerX = left + contentW / 2;

  drawKopSurat(doc, pageW, left, right, settings);

  const signer = getEffectiveSigner(submission, settings);
  const letterNum =
    submission.letterNumber || buildAutoLetterNumber(submission.letterPrefix || 'B/470', 1);

  // Title
  let y = 55;
  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  const titleText = `SURAT ${submission.serviceName.toUpperCase()}`;
  const titleLines = doc.splitTextToSize(titleText, contentW);
  doc.text(titleLines, centerX, y, { align: 'center' });
  const titleLineW = Math.min(contentW - 10, Math.max(70, doc.getTextWidth(titleLines[0]) + 4));
  y += (titleLines.length - 1) * 6;
  doc.setLineWidth(0.4);
  doc.line(centerX - titleLineW / 2, y + 1.5, centerX + titleLineW / 2, y + 1.5);

  y += 7;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text(`Nomor : ${letterNum}`, centerX, y, { align: 'center' });

  // Intro
  y += 12;
  doc.setFontSize(11);
  const intro = doc.splitTextToSize(
    `Yang bertanda tangan di bawah ini, ${signer.jabatan} Kecamatan Banjar Kota Banjar, menerangkan dengan sesungguhnya bahwa:`,
    contentW
  );
  doc.text(intro, left, y);
  y += intro.length * 6 + 4;

  // Applicant details
  const detailRows: [string, string][] = [
    ['Nama Lengkap', submission.applicantName],
    ['NIK', submission.applicantNik],
    ['No. Kartu Keluarga', submission.applicantKk || '-'],
    ['Alamat', submission.applicantAddress || `Lingkungan ${submission.lingkungan}`],
    ['RT / RW / Lingkungan', `RT ${submission.rt} / RW ${submission.rw}, ${submission.lingkungan}`],
    ['No. Telepon / WA', submission.applicantPhone || '-'],
  ];

  // Append dynamic form fields cleanly
  const fd = submission.formData || {};
  Object.entries(fd).forEach(([key, value]) => {
    if (!value) return;
    const prettyLabel = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (c) => c.toUpperCase())
      .trim();
    detailRows.push([prettyLabel, String(value)]);
  });

  detailRows.forEach(([label, val]) => {
    if (y > pageH - 85) {
      doc.addPage();
      y = 24;
    }
    doc.setFont('times', 'bold');
    doc.text(label, left + 4, y);
    doc.setFont('times', 'normal');
    doc.text(':', left + 56, y);
    const wrapped = doc.splitTextToSize(val || '-', contentW - 60);
    doc.text(wrapped, left + 60, y);
    y += Math.max(6.5, wrapped.length * 5.6 + 1.5);
  });

  // Statement paragraph
  y += 6;
  const statement = doc.splitTextToSize(
    `Berdasarkan pengajuan pemohon${submission.rtVerified ? ` yang telah diverifikasi Ketua RT ${submission.rt}` : ''}${submission.rwVerified ? ` dan Ketua RW ${submission.rw}` : ''} serta data administrasi Kelurahan Mekarsari, yang bersangkutan benar tercatat mengajukan ${submission.serviceName} (${submission.serviceCode}).`,
    contentW
  );
  doc.text(statement, left, y);
  y += statement.length * 5.8 + 6;

  const closing = doc.splitTextToSize(
    'Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.',
    contentW
  );
  doc.text(closing, left, y);

  // Signer block
  const signX = pageW - right - 38;
  const signY = Math.max(y + 18, pageH - 92);
  doc.setFontSize(10.8);
  doc.text(`Banjar, ${formatDateId(new Date())}`, signX, signY, { align: 'center' });
  doc.text(signer.atasNama, signX, signY + 5.5, { align: 'center' });
  doc.setFont('times', 'bold');
  doc.text(signer.subLabel, signX, signY + 11, { align: 'center' });

  doc.text(signer.nama, signX, signY + 38, { align: 'center' });
  const nameW = doc.getTextWidth(signer.nama);
  doc.setLineWidth(0.3);
  doc.line(signX - nameW / 2, signY + 39.2, signX + nameW / 2, signY + 39.2);
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.text(`NIP. ${signer.nip}`, signX, signY + 44, { align: 'center' });

  // Quiet footer reference
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 112, 130);
  doc.text(
    `Dokumen layanan ${OFFICE_INFO.appName} · Kode Tracking: ${submission.trackingCode} · Dicetak: ${formatDateId(new Date())}`,
    left,
    pageH - 16
  );

  doc.save(`${submission.serviceCode}_${submission.trackingCode}.pdf`);
}
