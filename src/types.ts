export type UserRole =
  | 'warga'
  | 'rt'
  | 'rw'
  | 'front_office'
  | 'supervisor'
  | 'admin';

export type SubmissionStatus =
  | 'MENUNGGU_RT'
  | 'MENUNGGU_RW'
  | 'MENUNGGU'
  | 'MENUNGGU_SUPERVISOR'
  | 'DIPROSES'
  | 'DISETUJUI'
  | 'SELESAI'
  | 'DITOLAK';

export type ServiceCategory =
  | 'Semua'
  | 'Domisili'
  | 'Kependudukan'
  | 'Ekonomi'
  | 'Sosial';

export interface SignerInfo {
  id: string;
  jabatan: string;
  atasNama: string;
  subLabel: string;
  nama: string;
  nip: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  role: string;
  phoneDisplay: string;
  telHref: string;
  waNumber?: string;
  urgent?: boolean;
}

export interface AttachmentSlotDef {
  slotId: string;
  label: string;
  hint: string;
  required: boolean;
}

export interface ServiceFieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'number' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: string[];
  dynamicLabelBySubType?: Record<string, string>;
}

export interface ServiceDef {
  code: string;
  name: string;
  shortName: string;
  category: Exclude<ServiceCategory, 'Semua'>;
  letterPrefix: string;
  description: string;
  attachments: AttachmentSlotDef[];
  extraFields: ServiceFieldDef[];
  specialPdf?: '3up_landscape';
  subTypes?: string[];
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  nik?: string;
  noKk?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  jenisKelamin?: string;
  agama?: string;
  pekerjaan?: string;
  statusPerkawinan?: string;
  alamat?: string;
  lingkungan?: string;
  rw?: string;
  rt?: string;
  noHp?: string;
  soundEnabled?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleGrant {
  uid: string;
  email: string;
  displayName: string;
  grantedBy: string;
  grantedAt?: unknown;
}

export interface StaffRoleDoc {
  uid: string;
  role: 'rt' | 'rw';
  kodeWilayah: string;
  lingkungan: string;
  rw: string;
  rt: string;
  username: string;
  inviteId: string;
  email: string;
  displayName: string;
  firstLoginAt?: unknown;
  lastLoginAt?: unknown;
  loginCount: number;
}

export type OfficialStatus =
  | 'belum_diatur'
  | 'menunggu_aktivasi'
  | 'aktif'
  | 'dicabut';

export interface OfficialRecord {
  kodeWilayah: string;
  jenis: 'rt' | 'rw';
  lingkungan: string;
  rw: string;
  rt: string;
  namaPejabat?: string;
  noHp?: string;
  username: string;
  activeInviteId?: string;
  linkedUid?: string;
  linkedEmail?: string;
  status: OfficialStatus;
  firstLoginAt?: unknown;
  lastLoginAt?: unknown;
  loginCount?: number;
  updatedAt?: unknown;
}

export interface OfficialInviteDoc {
  inviteId: string;
  kodeWilayah: string;
  jenis: 'rt' | 'rw';
  lingkungan: string;
  rw: string;
  rt: string;
  username: string;
  used: boolean;
  usedByUid?: string;
  usedAt?: unknown;
  createdBy: string;
  createdAt?: unknown;
}

export interface OfficeSettings {
  officeName: string;
  address: string;
  phone: string;
  email: string;
  frontOfficeEmail: string;
  website: string;
  whatsapp: string;
  hoursMonThu: string;
  hoursFri: string;
  hoursNote: string;
  defaultSignerId: string;
  signers: SignerInfo[];
  counters: Record<string, number>;
  updatedAt?: unknown;
}

export interface CitizenRecord {
  id?: string;
  nik: string;
  noKk?: string;
  nama: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  jenisKelamin?: string;
  agama?: string;
  pekerjaan?: string;
  statusPerkawinan?: string;
  alamat?: string;
  lingkungan: string;
  rw: string;
  rt: string;
  noHp?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StatusHistoryEntry {
  status: SubmissionStatus;
  actorUid: string;
  actorName: string;
  actorRole: string;
  note: string;
  at: string;
}

export interface SubmissionRecord {
  id?: string;
  trackingCode: string;
  serviceCode: string;
  serviceName: string;
  category: Exclude<ServiceCategory, 'Semua'>;
  letterPrefix: string;
  letterNumber?: string;
  signerId: string;
  status: SubmissionStatus;
  createdByUid: string;
  createdByEmail: string;
  createdByName: string;
  createdByRole: 'warga' | 'front_office' | 'admin';
  lingkungan: string;
  rw: string;
  rt: string;
  applicantName: string;
  applicantNik: string;
  applicantKk?: string;
  applicantPhone?: string;
  applicantAddress?: string;
  formData?: Record<string, string>;
  statementAccepted: boolean;
  rtVerified: boolean;
  rtVerifiedBy?: string;
  rtVerifiedAt?: unknown;
  rtStatementAccepted?: boolean;
  rtNote?: string;
  rwVerified: boolean;
  rwVerifiedBy?: string;
  rwVerifiedAt?: unknown;
  rwStatementAccepted?: boolean;
  rwNote?: string;
  bypassed: boolean;
  bypassReason?: string;
  bypassBy?: string;
  statusNote?: string;
  rejectionReason?: string;
  attachmentSlots?: string[];
  statusHistory?: StatusHistoryEntry[];
  printCount: number;
  lastPrintedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubmissionAttachment {
  slotId: string;
  label: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  uploadedByUid: string;
  uploadedAt?: unknown;
}
