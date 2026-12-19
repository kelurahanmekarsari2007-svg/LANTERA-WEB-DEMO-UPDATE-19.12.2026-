import { EmergencyContact, OfficeSettings, ServiceDef, SignerInfo } from '../types';

export const PRIMARY_ADMIN_EMAIL = 'kelurahan.mekarsari2007@gmail.com';
export const PRIMARY_FRONT_OFFICE_EMAIL = 'front.officemekarsari@gmail.com';

export const OFFICE_INFO = {
  appName: 'LANTERA MEKARSARI',
  appSubtitle: 'Layanan Administrasi Terpadu Kelurahan Mekarsari',
  tagline: 'Terang Alurnya, Cepat Prosesnya.',
  officeName: 'Kantor Kelurahan Mekarsari',
  kecamatan: 'Kecamatan Banjar',
  kota: 'Kota Banjar',
  provinsi: 'Jawa Barat',
  address: 'Jalan Tentara Pelajar No. 12 Banjar, 46321',
  phone: '(0265) 744323',
  email: 'kelurahan.mekarsari2007@gmail.com',
  frontOfficeEmail: 'front.officemekarsari@gmail.com',
  website: 'www.kelurahanmekarsari.banjarkota.go.id',
  whatsappDisplay: '0812-2008-4648',
  whatsappNumber: '6281220084648',
  hoursMonThu: 'Senin–Kamis: 07.30–15.30 WIB',
  hoursFri: "Jum'at: 07.30–16.00 WIB",
  hoursNote: 'Sabtu, Minggu & libur nasional tutup.',
};

export const OFFICIAL_SIGNERS: SignerInfo[] = [
  {
    id: 'lurah',
    jabatan: 'Lurah Mekarsari',
    atasNama: 'a.n. Camat Banjar',
    subLabel: 'Lurah Mekarsari',
    nama: 'ASEP INTAN YULIANA, S.STP., M.A.P',
    nip: '199207292015071003',
  },
  {
    id: 'seklur',
    jabatan: 'Sekretaris Kelurahan',
    atasNama: 'a.n. Lurah Mekarsari',
    subLabel: 'U.b Seklur',
    nama: 'MASTUTI',
    nip: '197107121994122005',
  },
  {
    id: 'kasi_pemerintahan',
    jabatan: 'Kasi Pemerintahan',
    atasNama: 'a.n. Lurah Mekarsari',
    subLabel: 'U.b Kasi Pemerintahan',
    nama: 'NANDANG SUTIA, S.IP',
    nip: '198302242008011003',
  },
  {
    id: 'kasi_ekbang',
    jabatan: 'Kasi Ekbang',
    atasNama: 'a.n. Lurah Mekarsari',
    subLabel: 'U.b Kasi Ekbang',
    nama: 'BUDIAMAN PRACITA, A.Md',
    nip: '198210092009021007',
  },
  {
    id: 'kasi_kesmas',
    jabatan: 'Kasi Kesmas',
    atasNama: 'a.n. Lurah Mekarsari',
    subLabel: 'U.b Kasi Kesmas',
    nama: 'BENNY GANI PERMANA, S.Pd',
    nip: '197711272003121008',
  },
];

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'sekretariat',
    name: 'Sekretariat Kelurahan Mekarsari',
    role: 'Layanan Administrasi & Informasi',
    phoneDisplay: '(0265) 744323',
    telHref: 'tel:0265744323',
  },
  {
    id: 'bhabinkamtibmas',
    name: 'Bhabinkamtibmas',
    role: 'Keamanan & Ketertiban',
    phoneDisplay: '0852-2356-4888',
    telHref: 'tel:085223564888',
    waNumber: '6285223564888',
  },
  {
    id: 'babinsa',
    name: 'Babinsa',
    role: 'Pembinaan Teritorial',
    phoneDisplay: '0857-2943-1553',
    telHref: 'tel:085729431553',
    waNumber: '6285729431553',
  },
  {
    id: 'bina_kelurahan',
    name: 'Bina Kelurahan',
    role: 'Koordinasi Wilayah',
    phoneDisplay: '0882-0000-76153',
    telHref: 'tel:0882000076153',
    waNumber: '62882000076153',
  },
  {
    id: 'puskesmas',
    name: 'Puskesmas Banjar 3',
    role: 'Layanan Kesehatan',
    phoneDisplay: '(0265) 7549037',
    telHref: 'tel:02657549037',
    urgent: true,
  },
  {
    id: 'damkar',
    name: 'DAMKAR Kota Banjar',
    role: 'Pemadam Kebakaran',
    phoneDisplay: '0812-9218-9579',
    telHref: 'tel:081292189579',
    waNumber: '6281292189579',
    urgent: true,
  },
  {
    id: 'polri',
    name: 'POLRI Darurat',
    role: 'Panggilan Darurat Kepolisian',
    phoneDisplay: '110',
    telHref: 'tel:110',
    urgent: true,
  },
];

export const TERRITORY_MAP: Record<string, string[]> = {
  'Cimenyan I': ['001', '002', '003', '004', '005'],
  'Cimenyan II': ['006', '007', '008', '009', '010'],
  Sukarame: ['011', '012', '013', '014', '025'],
  'Sumanding Wetan': ['015', '016', '017', '022', '023', '024'],
  'Sumanding Kulon': ['018', '019', '020', '021'],
};

export const LINGKUNGAN_LIST = Object.keys(TERRITORY_MAP);

export const RT_COUNT_BY_RW: Record<string, number> = {
  '001': 4, '002': 4, '003': 4, '004': 4, '005': 4,
  '006': 4, '007': 4, '008': 5, '009': 4, '010': 4,
  '011': 4, '012': 4, '013': 4, '014': 4, '025': 3,
  '015': 4, '016': 4, '017': 4, '022': 4, '023': 4, '024': 4,
  '018': 4, '019': 4, '020': 4, '021': 3,
};

export const getRtListForRw = (rw: string): string[] => {
  const count = RT_COUNT_BY_RW[rw] ?? 4;
  return Array.from({ length: count }, (_, i) => String(i + 1).padStart(3, '0'));
};

export const getLingkunganForRw = (rw: string): string => {
  for (const [ling, rws] of Object.entries(TERRITORY_MAP)) {
    if (rws.includes(rw)) return ling;
  }
  return LINGKUNGAN_LIST[0];
};

export const makeRwCode = (rw: string): string => {
  const num = String(parseInt(rw, 10) || 1).padStart(2, '0');
  return `RW${num}`;
};

export const makeRtCode = (rw: string, rt: string): string => {
  const rwNum = String(parseInt(rw, 10) || 1).padStart(2, '0');
  const rtNum = String(parseInt(rt, 10) || 1).padStart(2, '0');
  return `RW${rwNum}-RT${rtNum}`;
};

export interface TerritorySeedItem {
  kodeWilayah: string;
  jenis: 'rt' | 'rw';
  lingkungan: string;
  rw: string;
  rt: string;
  username: string;
}

export const buildFullTerritoryRoster = (): TerritorySeedItem[] => {
  const items: TerritorySeedItem[] = [];
  for (const [lingkungan, rws] of Object.entries(TERRITORY_MAP)) {
    for (const rw of rws) {
      const rwCode = makeRwCode(rw);
      items.push({ kodeWilayah: rwCode, jenis: 'rw', lingkungan, rw, rt: '000', username: rwCode });
      for (const rt of getRtListForRw(rw)) {
        const rtCode = makeRtCode(rw, rt);
        items.push({ kodeWilayah: rtCode, jenis: 'rt', lingkungan, rw, rt, username: rtCode });
      }
    }
  }
  return items;
};

export const DEFAULT_OFFICE_SETTINGS: OfficeSettings = {
  officeName: OFFICE_INFO.officeName,
  address: OFFICE_INFO.address,
  phone: OFFICE_INFO.phone,
  email: OFFICE_INFO.email,
  frontOfficeEmail: OFFICE_INFO.frontOfficeEmail,
  website: OFFICE_INFO.website,
  whatsapp: OFFICE_INFO.whatsappNumber,
  hoursMonThu: OFFICE_INFO.hoursMonThu,
  hoursFri: OFFICE_INFO.hoursFri,
  hoursNote: OFFICE_INFO.hoursNote,
  defaultSignerId: 'lurah',
  signers: OFFICIAL_SIGNERS,
  counters: {
    'B/460': 0,
    'B/474.3': 0,
    'B/470': 0,
    'B/138': 0,
    'B/145': 0,
    'B/045.2': 0,
    'B/517': 0,
  },
};

export const LEGAL_STATEMENT_TEXT =
  'Saya menyatakan data dan berkas yang diajukan benar serta bersedia bertanggung jawab secara hukum mengacu pada UU No. 23/2006 jo. UU No. 24/2013, UU No. 25/2009, UU No. 27/2022 (PDP), Pasal 263 KUHP jo. UU No. 1/2023, dan Permendagri No. 4/2010.';

export const SERVICES_CATALOG: ServiceDef[] = [
  {
    code: 'F.07',
    name: 'Pengajuan BPJS / KIS PBI',
    shortName: 'BPJS / KIS PBI',
    category: 'Sosial',
    letterPrefix: 'B/460',
    description: 'Rekomendasi pengajuan kepesertaan BPJS Kesehatan / KIS PBI.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto jelas e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto lembar KK lengkap', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'keperluan', label: 'Keperluan Pengajuan', type: 'text', placeholder: 'Pengajuan baru / reaktivasi', required: true },
      { key: 'keteranganKeluarga', label: 'Jumlah Anggota Keluarga', type: 'number', placeholder: '4' },
    ],
  },
  {
    code: 'F.09',
    name: 'Surat Keterangan Kematian',
    shortName: 'Keterangan Kematian',
    category: 'Kependudukan',
    letterPrefix: 'B/474.3',
    description: 'Surat keterangan kematian warga (format PDF 3-up landscape A4).',
    specialPdf: '3up_landscape',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP pelapor', required: true },
      { slotId: 'ktp_alm', label: 'e-KTP Almarhum/ah', hint: 'Foto e-KTP almarhum/ah', required: true },
      { slotId: 'kk', label: 'KK Almarhum/ah', hint: 'Foto KK almarhum/ah', required: true },
      { slotId: 'pendukung_1', label: 'Surat Kematian RS/Puskesmas/Bidan', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'namaAlmarhum', label: 'Nama Almarhum/ah', type: 'text', required: true },
      { key: 'nikAlmarhum', label: 'NIK Almarhum/ah', type: 'text', required: true },
      { key: 'jenisKelaminAlm', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'], required: true },
      { key: 'umurAlmarhum', label: 'Usia Saat Meninggal', type: 'text', placeholder: '68 Tahun', required: true },
      { key: 'tanggalMeninggal', label: 'Tanggal Meninggal', type: 'date', required: true },
      { key: 'jamMeninggal', label: 'Jam Meninggal', type: 'text', placeholder: '05.30 WIB' },
      { key: 'tempatMeninggal', label: 'Tempat Meninggal', type: 'text', required: true },
      { key: 'sebabMeninggal', label: 'Penyebab Kematian', type: 'text', required: true },
      { key: 'hubunganPelapor', label: 'Hubungan Pelapor', type: 'text', required: true },
    ],
  },
  {
    code: 'F.11',
    name: 'Domisili Tempat Tinggal',
    shortName: 'Domisili Tinggal',
    category: 'Domisili',
    letterPrefix: 'B/470',
    description: 'Keterangan domisili tempat tinggal di Kelurahan Mekarsari.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'pengantar_rtrw', label: 'Pengantar RT/RW', hint: 'Surat pengantar wilayah', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'lamaTinggal', label: 'Lama Menetap', type: 'text', placeholder: 'Sejak tahun 2018', required: true },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.13',
    name: 'Domisili Lembaga, Yayasan & Perusahaan',
    shortName: 'Domisili Lembaga / PT',
    category: 'Domisili',
    letterPrefix: 'B/470',
    description: 'Domisili resmi untuk Lembaga, Yayasan, PT, CV, atau Sekolah.',
    subTypes: ['Lembaga', 'Yayasan', 'Perseroan Terbatas (PT)', 'Persekutuan Commanditer (CV)', 'Sekolah'],
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP pemohon', required: true },
      { slotId: 'ktp_pimpinan', label: 'e-KTP Pimpinan', hint: 'Foto e-KTP pimpinan utama', required: true },
      { slotId: 'sk_pendirian', label: 'SK Pendirian', hint: 'Akta notaris / SK instansi', required: true },
      { slotId: 'pengantar_rtrw', label: 'Pengantar RT/RW', hint: 'Surat pengantar wilayah', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      {
        key: 'namaInstansi',
        label: 'Nama Instansi',
        type: 'text',
        required: true,
        dynamicLabelBySubType: {
          Lembaga: 'Nama Lembaga',
          Yayasan: 'Nama Yayasan',
          'Perseroan Terbatas (PT)': 'Nama PT',
          'Persekutuan Commanditer (CV)': 'Nama CV',
          Sekolah: 'Nama Sekolah',
        },
      },
      {
        key: 'namaPimpinan',
        label: 'Nama Pimpinan',
        type: 'text',
        required: true,
        dynamicLabelBySubType: {
          Lembaga: 'Ketua / Pimpinan Lembaga',
          Yayasan: 'Ketua Yayasan',
          'Perseroan Terbatas (PT)': 'Direktur Utama',
          'Persekutuan Commanditer (CV)': 'Direktur CV',
          Sekolah: 'Kepala Sekolah',
        },
      },
      { key: 'nomorSk', label: 'Nomor SK / Akta Pendirian', type: 'text', required: true },
      { key: 'bidangKegiatan', label: 'Bidang Kegiatan', type: 'text', required: true },
      { key: 'alamatInstansi', label: 'Alamat Lokasi', type: 'textarea', required: true },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.19',
    name: 'Keterangan Belum Menikah',
    shortName: 'Belum Menikah',
    category: 'Kependudukan',
    letterPrefix: 'B/138',
    description: 'Keterangan status belum pernah menikah.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK terbaru', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.20',
    name: 'Keterangan Janda / Duda',
    shortName: 'Janda / Duda',
    category: 'Kependudukan',
    letterPrefix: 'B/145',
    description: 'Keterangan status janda atau duda.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK terbaru', required: true },
      { slotId: 'akta_cerai', label: 'Akta Cerai / Surat Kematian Pasangan', hint: 'Dokumen bukti status', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      {
        key: 'statusJandaDuda',
        label: 'Status',
        type: 'select',
        options: ['Janda', 'Duda', 'Janda (Cerai Hidup)', 'Janda (Cerai Mati)', 'Duda (Cerai Hidup)', 'Duda (Cerai Mati)'],
        required: true,
      },
      { key: 'namaMantanPasangan', label: 'Nama Mantan Pasangan / Almarhum/ah', type: 'text', required: true },
      { key: 'nomorAkta', label: 'Nomor Akta', type: 'text' },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.22',
    name: 'SKTM Pendidikan / Sekolah',
    shortName: 'SKTM Pendidikan',
    category: 'Sosial',
    letterPrefix: 'B/460',
    description: 'Surat keterangan tidak mampu keperluan sekolah atau beasiswa.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP orang tua/wali', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'kia', label: 'KIA / Kartu Pelajar', hint: 'Foto KIA atau kartu siswa', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'namaSiswa', label: 'Nama Siswa / Mahasiswa', type: 'text', required: true },
      { key: 'namaSekolah', label: 'Nama Sekolah / Kampus', type: 'text', required: true },
      { key: 'kelasSemester', label: 'Kelas / Program Studi', type: 'text', required: true },
      { key: 'keperluan', label: 'Keperluan SKTM', type: 'text', required: true },
    ],
  },
  {
    code: 'F.23',
    name: 'Keterangan Penghasilan',
    shortName: 'Penghasilan',
    category: 'Ekonomi',
    letterPrefix: 'B/045.2',
    description: 'Keterangan perkiraan penghasilan bulanan.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'bukti_penghasilan', label: 'Bukti Penghasilan', hint: 'Slip gaji / pernyataan', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'pekerjaan', label: 'Pekerjaan / Sumber Penghasilan', type: 'text', required: true },
      { key: 'nominalPenghasilan', label: 'Penghasilan per Bulan (Rp)', type: 'number', placeholder: '1500000', required: true },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.24',
    name: 'Surat Keterangan Usaha (SKU)',
    shortName: 'SKU (Usaha)',
    category: 'Ekonomi',
    letterPrefix: 'B/517',
    description: 'Keterangan kepemilikan usaha mikro, kecil, atau menengah.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP pemilik usaha', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'kegiatan_usaha', label: 'Foto Kegiatan Usaha', hint: 'Tampak tempat/aktivitas usaha', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'namaUsaha', label: 'Nama Usaha', type: 'text', required: true },
      { key: 'jenisUsaha', label: 'Jenis Usaha', type: 'text', required: true },
      { key: 'lamaUsaha', label: 'Berjalan Sejak', type: 'text', placeholder: '2021', required: true },
      { key: 'alamatUsaha', label: 'Alamat Usaha', type: 'textarea', required: true },
      { key: 'keperluan', label: 'Keperluan SKU', type: 'text', required: true },
    ],
  },
  {
    code: 'F.27',
    name: 'Belum Memiliki Rumah',
    shortName: 'Belum Punya Rumah',
    category: 'Sosial',
    letterPrefix: 'B/045.2',
    description: 'Keterangan bahwa pemohon belum memiliki rumah pribadi.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'statusTempatTinggal', label: 'Status Tempat Tinggal', type: 'select', options: ['Menumpang Keluarga', 'Kontrak / Sewa', 'Rumah Dinas', 'Lainnya'], required: true },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.28',
    name: 'Domisili Tempat Usaha',
    shortName: 'Domisili Usaha',
    category: 'Ekonomi',
    letterPrefix: 'B/470',
    description: 'Keterangan domisili lokasi usaha di Kelurahan Mekarsari.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP pemilik usaha', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'kegiatan_usaha', label: 'Foto Kegiatan Usaha', hint: 'Foto lokasi usaha', required: true },
      { slotId: 'pengantar_rtrw', label: 'Pengantar RT/RW', hint: 'Surat pengantar wilayah', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'namaUsaha', label: 'Nama Usaha', type: 'text', required: true },
      { key: 'jenisUsaha', label: 'Jenis Usaha', type: 'text', required: true },
      { key: 'alamatUsaha', label: 'Alamat Tempat Usaha', type: 'textarea', required: true },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
  {
    code: 'F.38',
    name: 'Keterangan Belum Bekerja',
    shortName: 'Belum Bekerja',
    category: 'Kependudukan',
    letterPrefix: 'B/517',
    description: 'Keterangan bahwa pemohon saat ini belum bekerja tetap.',
    attachments: [
      { slotId: 'ktp', label: 'e-KTP Pemohon', hint: 'Foto e-KTP asli', required: true },
      { slotId: 'kk', label: 'Kartu Keluarga (KK)', hint: 'Foto KK lengkap', required: true },
      { slotId: 'pendukung_1', label: 'Dokumen Pendukung', hint: 'Opsional', required: false },
    ],
    extraFields: [
      { key: 'pendidikanTerakhir', label: 'Pendidikan Terakhir', type: 'text', placeholder: 'SMA / SMK / S1', required: true },
      { key: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true },
    ],
  },
];

export const getServiceByCode = (code: string): ServiceDef | undefined =>
  SERVICES_CATALOG.find((s) => s.code === code);

export const STATUS_META: Record<
  string,
  { label: string; color: string; bg: string; darkColor: string; darkBg: string; desc: string }
> = {
  MENUNGGU_RT: {
    label: 'Menunggu RT',
    color: '#B46900',
    bg: '#FFF3CF',
    darkColor: '#F6C453',
    darkBg: '#3A2906',
    desc: 'Menunggu verifikasi Ketua RT setempat.',
  },
  MENUNGGU_RW: {
    label: 'Menunggu RW',
    color: '#B46900',
    bg: '#FFF3CF',
    darkColor: '#F6C453',
    darkBg: '#3A2906',
    desc: 'Sudah diverifikasi RT, menunggu Ketua RW.',
  },
  MENUNGGU: {
    label: 'Menunggu Kelurahan',
    color: '#B46900',
    bg: '#FFF3CF',
    darkColor: '#F6C453',
    darkBg: '#3A2906',
    desc: 'Siap diproses oleh Front Office atau Admin.',
  },
  MENUNGGU_SUPERVISOR: {
    label: 'Menunggu Supervisor',
    color: '#B46900',
    bg: '#FFF3CF',
    darkColor: '#F6C453',
    darkBg: '#3A2906',
    desc: 'Input Front Office menunggu verifikasi Supervisor.',
  },
  DIPROSES: {
    label: 'Diproses',
    color: '#155EEF',
    bg: '#DCE8FF',
    darkColor: '#75A3FF',
    darkBg: '#122952',
    desc: 'Berkas sedang diproses petugas.',
  },
  DISETUJUI: {
    label: 'Disetujui',
    color: '#0E7C5B',
    bg: '#CCF2E3',
    darkColor: '#56D6AE',
    darkBg: '#0B3529',
    desc: 'Permohonan telah disetujui.',
  },
  SELESAI: {
    label: 'Selesai',
    color: '#0B6B7C',
    bg: '#CBEFF5',
    darkColor: '#5ACCE0',
    darkBg: '#0B313A',
    desc: 'Surat resmi telah selesai.',
  },
  DITOLAK: {
    label: 'Ditolak',
    color: '#C0262D',
    bg: '#FDE0E1',
    darkColor: '#FF7D82',
    darkBg: '#3E1216',
    desc: 'Permohonan ditolak. Periksa catatan petugas.',
  },
};

export const ROLE_LABELS: Record<string, string> = {
  warga: 'Warga',
  rt: 'Ketua RT',
  rw: 'Ketua RW',
  front_office: 'Front Office',
  supervisor: 'Supervisor',
  admin: 'Admin Kelurahan',
};
