import { Batch, Division, ParticipantProfile, PrakerinProgramInfo, Work } from '../types/prakerin';

export const DIVISION_OPTIONS: Division[] = [
  'TKJ / TJKT',
  'RPL / PPLG',
  'Elektro / TEI / Mekatronika',
  'Multimedia / Animasi / Broadcast',
  'Teknik Informatika / Sistem Informasi',
];

export function normalizeDivision(raw?: string): Division {
  const val = (raw || '').trim();
  if (val === 'TKJ / TJKT' || val === 'Jaringan') return 'TKJ / TJKT';
  if (val === 'RPL / PPLG' || val === 'Web Dev') return 'RPL / PPLG';
  if (val === 'Elektro / TEI / Mekatronika') return 'Elektro / TEI / Mekatronika';
  if (val === 'Multimedia / Animasi / Broadcast' || val === 'Multimedia' || val === 'Desain') {
    return 'Multimedia / Animasi / Broadcast';
  }
  if (val === 'Teknik Informatika / Sistem Informasi') {
    return 'Teknik Informatika / Sistem Informasi';
  }
  return 'RPL / PPLG';
}

const ARCHIVE_START_YEAR = 2024;

const ARCHIVE_YEAR_META: Record<
  number,
  { participantCount: number; partnerSchoolsCount: number; highlight: string }
> = {
  2024: {
    participantCount: 26,
    partnerSchoolsCount: 5,
    highlight:
      'Implementasi pemantauan server lab, sistem inventaris perangkat praktik, paket identitas visual, dan materi edukasi keamanan siber.',
  },
  2025: {
    participantCount: 34,
    partnerSchoolsCount: 6,
    highlight:
      'Menghasilkan sistem presensi PKL, segmentasi VLAN MikroTik, prototipe layanan digital publik, serta video dokumenter program.',
  },
  2026: {
    participantCount: 22,
    partnerSchoolsCount: 6,
    highlight:
      'Fokus penguatan automasi infrastruktur jaringan, pengembangan portal web internal, sistem desain, dan produksi multimedia.',
  },
};

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function normalizeBatchYear(raw?: string): string {
  const trimmed = (raw || '').trim();
  const match = trimmed.match(/^(20\d{2})/);
  if (match) return match[1];
  return String(getCurrentYear());
}

export function getYearBatches(options?: {
  works?: Pick<Work, 'batchPeriod' | 'school'>[];
  profiles?: Pick<ParticipantProfile, 'batchPeriod' | 'school'>[];
  includeNextYear?: boolean;
}): Batch[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const isLateYearIntake = now.getMonth() >= 9; // Oktober – Desember otomatis membuka angkatan tahun berikutnya
  const shouldIncludeNextYear =
    options?.includeNextYear === true ||
    (options?.includeNextYear !== false && isLateYearIntake);
  const works = options?.works ?? [];
  const profiles = options?.profiles ?? [];

  const dataYears: number[] = [];
  for (const w of works) {
    const y = Number(normalizeBatchYear(w.batchPeriod));
    if (Number.isFinite(y)) dataYears.push(y);
  }
  for (const p of profiles) {
    const y = Number(normalizeBatchYear(p.batchPeriod));
    if (Number.isFinite(y)) dataYears.push(y);
  }

  const maxYear = Math.max(
    currentYear,
    shouldIncludeNextYear ? currentYear + 1 : currentYear,
    ...dataYears
  );
  const minYear = Math.min(ARCHIVE_START_YEAR, ...dataYears);

  const batches: Batch[] = [];
  for (let y = maxYear; y >= minYear; y--) {
    const period = String(y);
    const baseMeta = ARCHIVE_YEAR_META[y];
    const yearWorks = works.filter((w) => normalizeBatchYear(w.batchPeriod) === period);
    const yearProfiles = profiles.filter((p) => normalizeBatchYear(p.batchPeriod) === period);

    const uniqueSchools = new Set<string>();
    for (const w of yearWorks) {
      if (w.school) uniqueSchools.add(w.school.trim().toLowerCase());
    }
    for (const p of yearProfiles) {
      if (p.school) uniqueSchools.add(p.school.trim().toLowerCase());
    }

    const participantCount = Math.max(baseMeta?.participantCount ?? 0, yearProfiles.length);
    const partnerSchoolsCount = Math.max(baseMeta?.partnerSchoolsCount ?? 0, uniqueSchools.size);
    const status: Batch['status'] = y < currentYear ? 'Selesai' : 'Berjalan';

    const highlight =
      baseMeta?.highlight ??
      (y > currentYear
        ? `Persiapan penerimaan peserta Prakerin, PKL, dan Magang Clasnet tahun ajaran ${y}.`
        : `Dokumentasi proyek, inovasi teknis, dan karya peserta Prakerin, PKL, dan Magang Clasnet tahun ${y}.`);

    batches.push({
      period,
      label: `Angkatan ${y}`,
      dateRange: `Januari – Desember ${y}`,
      year: y,
      participantCount,
      partnerSchoolsCount,
      status,
      highlight,
    });
  }

  return batches;
}

export const MOCK_PROGRAM_INFO: PrakerinProgramInfo = {
  sourceName: 'Tempat Pendaftaran Prakerin Clasnet',
  sourceUrl:
    'https://prakerin.clasnet.id/tempat-pendaftaran-prakerin-smk-tkj-rpl-mekatronika-multimedia-elektronika/',
  registrationPageUrl:
    'https://prakerin.clasnet.id/formulir-pendaftaran-prakerin-pkl-smk-tkj-rpl-multimedia-tei/',
  lastAdaptedAt: 'November 2025',
  tagline: 'Tempat Pendaftaran Prakerin SMK TKJ, RPL, Mekatronika, Multimedia & Elektronika',
  overview:
    'Clasnet membuka penerimaan peserta Prakerin, PKL, dan Magang untuk siswa SMK jurusan TKJ/TJKT, RPL/PPLG, Elektro/TEI/Mekatronika, Multimedia/Animasi/Broadcast, maupun mahasiswa bidang IT. Seluruh kegiatan difokuskan pada pekerjaan nyata proyek perusahaan dan pengembangan keterampilan siap kerja.',
  durationSummary: '3 – 6 Bulan per Periode PKL (Individu atau Kelompok Sekolah)',
  locationSummary: 'Jl. Serulingmas No. 30, Wangon, Banjarnegara — Jawa Tengah',
  officeAddress:
    'Jl. Serulingmas No. 30 RT 01, RW 01, Wangon, Kec. Banjarnegara, Kab. Banjarnegara, Jawa Tengah 53417',
  serviceHours: 'Senin – Jumat · 08.00 – 16.00 WIB',
  contactPhone: '(0286) 5985942',
  contactEmail: 'cv.clasnet@gmail.com',
  contactWhatsapp: '085643195442',
  whatsappPrefillMessage:
    'Halo Admin Clasnet, saya ingin bertanya mengenai program dan pendaftaran Prakerin / PKL di Clasnet.',
  requirementsSummary:
    'Siapkan surat pengantar resmi dari sekolah/kampus, pilih jurusan & tanggal pelaksanaan pada formulir di bawah, dan tunggu konfirmasi jadwal dari tim Clasnet.',
  divisions: [
    {
      name: 'TKJ / TJKT',
      headline: 'Perakitan Komputer, Topologi Jaringan & Server',
      description:
        'Mengonfigurasi router, segmentasi VLAN, instalasi laboratorium komputer, jaringan CCTV, serta pemeliharaan server dan klien.',
      competencies: ['Routing & Switching', 'MikroTik & VLAN', 'Instalasi Server & CCTV', 'Troubleshooting Fisik'],
      tools: ['Winbox', 'GNS3', 'Grafana', 'Ubuntu Server'],
    },
    {
      name: 'RPL / PPLG',
      headline: 'Pengembangan Website, Aplikasi & Basis Data',
      description:
        'Membangun website dan aplikasi, merancang skema database, entry dan pembersihan data, serta mendukung proyek perangkat lunak perusahaan.',
      competencies: ['HTML/CSS/TypeScript', 'React & Next.js', 'Perancangan & Pembersihan DB', 'Version Control Git'],
      tools: ['VS Code', 'GitHub', 'PostgreSQL', 'Tailwind CSS'],
    },
    {
      name: 'Elektro / TEI / Mekatronika',
      headline: 'Perakitan Modul IoT, Smarthome & Solar Panel',
      description:
        'Merakit modul IoT berbasis mikrokontroler, membuat peralatan dan instalasi jaringan smarthome, serta perakitan sistem panel surya.',
      competencies: ['Perakitan Modul IoT', 'Instalasi Smarthome', 'Elektronika & Sensor', 'Perakitan Solar Panel'],
      tools: ['ESP32 / Arduino', 'MQTT', 'Multimeter', 'Relay & Sensor'],
    },
    {
      name: 'Multimedia / Animasi / Broadcast',
      headline: 'Video Tutorial, Streaming, Podcast & Konten Visual',
      description:
        'Memproduksi video tutorial, konten digital marketing, video streaming, podcast, serta materi desain visual dan motion graphics.',
      competencies: ['Video Tutorial & Podcast', 'Digital Marketing Content', 'Desain & Motion Graphics', 'Live Streaming'],
      tools: ['DaVinci Resolve', 'After Effects', 'Figma', 'Premiere Pro'],
    },
    {
      name: 'Teknik Informatika / Sistem Informasi',
      headline: 'Rekayasa Sistem Informasi & Proyek IT Terpadu',
      description:
        'Merancang arsitektur sistem informasi, aplikasi web/mobile kampus, serta integrasi API dan UI/UX untuk kebutuhan operasional mitra.',
      competencies: ['Full-Stack Web/Mobile', 'UI/UX & Design System', 'Integrasi REST API', 'Pengujian Sistem'],
      tools: ['TypeScript', 'React', 'Node.js', 'Figma'],
    },
  ],
  majorActivities: [
    {
      title: 'Jurusan TKJ / TJKT',
      activities: [
        'Perakitan komputer untuk klien',
        'Troubleshooting komputer & maintenance',
        'Instalasi jaringan komputer',
        'Instalasi dan seting server',
        'Membuat topologi jaringan komputer',
        'Instalasi laboratorium komputer',
        'Instalasi jaringan CCTV',
        'Project helper',
      ],
    },
    {
      title: 'Jurusan RPL / PPLG',
      activities: [
        'Pembuatan website',
        'Pembuatan database',
        'Entry database',
        'Pembersihan database',
        'Pembuatan aplikasi',
        'Project helper',
      ],
    },
    {
      title: 'Jurusan Elektro / TEI / Mekatronika',
      activities: [
        'Perakitan modul IoT',
        'Pembuatan smarthome equipment',
        'Instalasi jaringan smarthome',
        'Instalasi dan perakitan solar panel',
        'Project helper',
      ],
    },
    {
      title: 'Jurusan Multimedia / Animasi / Broadcast',
      activities: [
        'Pembuatan video tutorial',
        'Pembuatan konten digital marketing',
        'Pembuatan konten video streaming',
        'Pembuatan konten podcast',
      ],
    },
    {
      title: 'Semua Jurusan',
      activities: [
        'Instalasi CCTV',
        'Support pekerjaan kantor',
        'Support proyek perusahaan',
        'Pembuatan video tutorial',
        'Implementasi digital marketing',
        'Updating web dan blog',
        'LMS online',
      ],
    },
  ],
  registrationFlow: [
    {
      stepNumber: '01',
      title: 'Pengajuan Surat & Portofolio Awal',
      description:
        'Sekolah/kampus atau calon peserta mengirimkan surat pengantar resmi beserta minat divisi melalui kanal informasi prakerin.clasnet.id.',
    },
    {
      stepNumber: '02',
      title: 'Pemetaan Kuota & Diskusi Minat',
      description:
        'Penyesuaian jadwal tahun pelaksanaan dan pemetaan keterampilan dasar calon peserta sesuai kuota divisi.',
    },
    {
      stepNumber: '03',
      title: 'Orientasi & Penetapan Proyek',
      description:
        'Peserta mengikuti pembekalan tata tertib, pengenalan perangkat lab, dan pembagian tim proyek sesuai divisi masing-masing.',
    },
    {
      stepNumber: '04',
      title: 'Pengerjaan, Dokumentasi & Publikasi Karya',
      description:
        'Selama periode berjalan, peserta mendokumentasikan progres dan mengunggah hasil karya ke portal dokumentasi ini.',
    },
  ],
  outputExpectation:
    'Setiap peserta atau tim menghasilkan minimal satu proyek terdokumentasi (ringkasan masalah, solusi, tangkapan layar/topologi, dan tautan demo atau repositori) yang diarsipkan pada portal ini.',
};
