import {
  EmailLetterTemplate,
  PrakerinProgramInfo,
  PrakerinRegistration,
} from '../types/prakerin';

export const LETTER_FIELD_CHIPS: { label: string; token: string }[] = [
  { label: 'Nama Peserta', token: '[Nama Peserta]' },
  { label: 'Kode Registrasi', token: '[Kode Registrasi]' },
  { label: 'Asal Sekolah', token: '[Asal Sekolah]' },
  { label: 'Jurusan', token: '[Jurusan]' },
  { label: 'Divisi', token: '[Divisi]' },
  { label: 'Tahun', token: '[Tahun]' },
  { label: 'Tanggal Mulai', token: '[Tanggal Mulai]' },
  { label: 'Tanggal Selesai', token: '[Tanggal Selesai]' },
  { label: 'Mode Peserta', token: '[Mode Peserta]' },
  { label: 'Alamat Kantor', token: '[Alamat Kantor]' },
  { label: 'Telepon Kantor', token: '[Telepon Kantor]' },
  { label: 'Email Kantor', token: '[Email Kantor]' },
  { label: 'Catatan Admin', token: '[Catatan Admin]' },
];

export const DEFAULT_EMAIL_TEMPLATES: Record<'accepted' | 'rejected', EmailLetterTemplate> = {
  accepted: {
    id: 'accepted',
    subject: 'Surat Penerimaan Prakerin / PKL Clasnet — [Nama Peserta] ([Kode Registrasi])',
    body: [
      'Nomor Registrasi : [Kode Registrasi]',
      'Perihal : Pemberitahuan Penerimaan Peserta Prakerin / PKL',
      '',
      'Kepada Yth.',
      '[Nama Peserta]',
      '[Asal Sekolah] ([Jurusan])',
      'Di Tempat',
      '',
      'Dengan hormat,',
      '',
      'Berdasarkan hasil verifikasi formulir pendaftaran dan peninjauan kuota divisi, kami dengan senang hati menyampaikan bahwa pengajuan Praktik Kerja Lapangan (Prakerin / PKL) Anda dinyatakan DITERIMA di Clasnet Group dengan rincian sebagai berikut:',
      '',
      'Nama Peserta : [Nama Peserta]',
      'Asal Sekolah : [Asal Sekolah]',
      'Jurusan / Prodi : [Jurusan]',
      'Penempatan : Divisi [Divisi]',
      'Periode PKL : [Tanggal Mulai] s.d. [Tanggal Selesai] (Tahun [Tahun])',
      'Mode Pengajuan : [Mode Peserta]',
      '',
      'Catatan Pembimbing / Admin:',
      '[Catatan Admin]',
      '',
      'Mohon hadir sesuai jadwal mulai di kantor kami ([Alamat Kantor]) dengan membawa surat pengantar resmi dari sekolah atau kampus serta kartu identitas pelajar/mahasiswa.',
      '',
      'Terima kasih atas perhatiannya dan selamat bergabung bersama Clasnet Group.',
      '',
      'Hormat kami,',
      'Tim Pembimbing & Admin Prakerin Clasnet Group',
    ].join('\n'),
  },
  rejected: {
    id: 'rejected',
    subject: 'Informasi Pengajuan Prakerin / PKL Clasnet — [Nama Peserta] ([Kode Registrasi])',
    body: [
      'Nomor Registrasi : [Kode Registrasi]',
      'Perihal : Tanggapan Pengajuan Peserta Prakerin / PKL',
      '',
      'Kepada Yth.',
      '[Nama Peserta]',
      '[Asal Sekolah] ([Jurusan])',
      'Di Tempat',
      '',
      'Dengan hormat,',
      '',
      'Terima kasih telah mengajukan permohonan Praktik Kerja Lapangan (Prakerin / PKL) di Clasnet Group untuk penempatan Divisi [Divisi] periode [Tanggal Mulai] s.d. [Tanggal Selesai].',
      '',
      'Setelah meninjau ketersediaan kuota bimbingan serta jadwal proyek berjalan pada periode tersebut, dengan berat hati kami sampaikan bahwa pengajuan Anda belum dapat kami terima pada periode ini (DITOLAK).',
      '',
      'Catatan Pembimbing / Admin:',
      '[Catatan Admin]',
      '',
      'Anda dapat mengajukan kembali pendaftaran pada periode atau jadwal berikutnya melalui portal resmi Clasnet Prakerin.',
      '',
      'Atas perhatian dan pengertiannya, kami ucapkan terima kasih.',
      '',
      'Hormat kami,',
      'Tim Pembimbing & Admin Prakerin Clasnet Group',
    ].join('\n'),
  },
};

export function renderEmailTemplate(
  template: EmailLetterTemplate,
  registration: PrakerinRegistration,
  programInfo: PrakerinProgramInfo,
  adminNotes?: string
): { subject: string; body: string } {
  const notesText =
    (adminNotes || registration.adminNotes || '').trim() ||
    (template.id === 'accepted'
      ? 'Silakan konfirmasi kehadiran maksimal 3 hari sebelum tanggal mulai melalui WhatsApp atau email resmi Clasnet.'
      : 'Kuota divisi pada rentang tanggal yang diajukan saat ini sedang penuh.');

  const participantModeText =
    registration.participantMode === 'Kelompok' && registration.teamMembers
      ? `Kelompok (${registration.teamMembers})`
      : registration.participantMode;

  const replacements: Record<string, string> = {
    '[Nama Peserta]': registration.fullName,
    '[Kode Registrasi]': registration.registrationCode,
    '[Asal Sekolah]': registration.school,
    '[Jurusan]': registration.major,
    '[Divisi]': registration.division,
    '[Tahun]': registration.batchPeriod,
    '[Tanggal Mulai]': registration.startDate,
    '[Tanggal Selesai]': registration.endDate,
    '[Mode Peserta]': participantModeText,
    '[Alamat Kantor]': programInfo.officeAddress,
    '[Telepon Kantor]': programInfo.contactPhone,
    '[Email Kantor]': programInfo.contactEmail,
    '[Catatan Admin]': notesText,
    // Legacy curly-brace token compatibility
    '{{nama}}': registration.fullName,
    '{{kode}}': registration.registrationCode,
    '{{sekolah}}': registration.school,
    '{{jurusan}}': registration.major,
    '{{divisi}}': registration.division,
    '{{tahun}}': registration.batchPeriod,
    '{{tanggal_mulai}}': registration.startDate,
    '{{tanggal_selesai}}': registration.endDate,
    '{{mode_peserta}}': participantModeText,
    '{{alamat_kantor}}': programInfo.officeAddress,
    '{{telepon_kantor}}': programInfo.contactPhone,
    '{{email_kantor}}': programInfo.contactEmail,
    '{{catatan_admin}}': notesText,
  };

  let subject = template.subject;
  let body = template.body;
  for (const [token, val] of Object.entries(replacements)) {
    subject = subject.split(token).join(val);
    body = body.split(token).join(val);
  }
  return { subject, body };
}
