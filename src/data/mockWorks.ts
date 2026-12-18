import { Work } from '../types/prakerin';

export const INITIAL_MOCK_WORKS: Work[] = [
  {
    id: 'wrk-01',
    slug: 'portal-monitoring-absensi-prakerin',
    title: 'Sistem Presensi & Logbook Harian Peserta PKL',
    summary:
      'Aplikasi web pencatatan kehadiran berbasis QR harian dan rekap jurnal aktivitas peserta magang secara terstruktur.',
    problemBackground:
      'Pencatatan kehadiran peserta PKL dan rekapitulasi jurnal kegiatan harian sebelumnya menggunakan lembar cetak manual dan formulir terpisah, sehingga menyulitkan pemantauan konsistensi kehadiran per angkatan.',
    solutionOverview:
      'Tim membangun portal responsif dengan pemindaian QR masuk/pulang, form jurnal harian terstruktur, serta ekspor rekap bulanan siap cetak untuk arsip sekolah maupun peserta.',
    division: 'RPL / PPLG',
    batchPeriod: '2025',
    school: 'SMK Telkom Purwokerto',
    publishedAt: '2025-11-18',
    updatedAt: '2025-11-18',
    status: 'published',
    featured: true,
    coverImage: '/src/assets/images/work_web_portal_1797562840442.jpg',
    galleryImages: [
      '/src/assets/images/work_web_portal_1797562840442.jpg',
      '/src/assets/images/hero_clasnet_studio_1797562840583.jpg',
    ],
    visualPreset: 'dashboard',
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'QR Scanner'],
    members: [
      { name: 'Nadia Kusuma', school: 'SMK Telkom Purwokerto', roleInTeam: 'Frontend & UI' },
      { name: 'Bagas Aditya', school: 'SMK Telkom Purwokerto', roleInTeam: 'Backend API' },
    ],
    demoUrl: 'https://demo-absensi.clasnet.example',
    repoUrl: 'https://github.com/clasnet-prakerin/logbook-presensi',
    submittedByUserId: 'usr-student-nadia',
  },
  {
    id: 'wrk-02',
    slug: 'otomasi-vlan-hotspot-mikrotik-kampus',
    title: 'Segmentasi VLAN & Portal Hotspot MikroTik Multi-Lantai',
    summary:
      'Perancangan topologi jaringan terisolasi untuk ruang kerja, lab praktik, dan akses tamu dengan failover dual-ISP.',
    problemBackground:
      'Jaringan internal sebelumnya berada pada satu broadcast domain yang sama antara perangkat tamu, lab praktik siswa, dan server operasional sehingga rentan kemacetan trafik dan kendala keamanan.',
    solutionOverview:
      'Mengimplementasikan pemisahan 4 segmen VLAN pada switch terkelola dan MikroTik CCR, bandwidth shaping berbasis Queue Tree, serta skrip failover otomatis jika tautan ISP utama mengalami gangguan.',
    division: 'TKJ / TJKT',
    batchPeriod: '2025',
    school: 'SMKN 1 Purwokerto',
    publishedAt: '2025-11-12',
    updatedAt: '2025-11-12',
    status: 'published',
    featured: true,
    coverImage: '/src/assets/images/work_network_mikrotik_1797562840358.jpg',
    galleryImages: [
      '/src/assets/images/work_network_mikrotik_1797562840358.jpg',
    ],
    visualPreset: 'topology',
    technologies: ['MikroTik RouterOS', 'VLAN 802.1Q', 'Queue Tree', 'Winbox', 'Netwatch'],
    members: [
      { name: 'Fajar Nugroho', school: 'SMKN 1 Purwokerto', roleInTeam: 'Network Architect' },
      { name: 'Dimas Prasetyo', school: 'SMKN 1 Purwokerto', roleInTeam: 'Cabling & Testing' },
    ],
    repoUrl: 'https://github.com/clasnet-prakerin/vlan-mikrotik-blueprint',
    submittedByUserId: 'usr-student-fajar',
  },
  {
    id: 'wrk-03',
    slug: 'sistem-desain-antarmuka-layanan-warga',
    title: 'Design System & Prototipe Mobile Layanan Publik Desa',
    summary:
      'Penyusunan token desain, komponen aksesibel, dan prototipe interaktif pengajuan surat administrasi warga.',
    problemBackground:
      'Berbagai portal layanan desa mitra memiliki tata letak yang tidak seragam dan ukuran tombol yang sulit diakses pengguna lanjut usia pada layar ponsel berukuran kecil.',
    solutionOverview:
      'Menyusun pustaka komponen Figma dengan rasio kontras WCAG AA, panduan tipografi yang terbaca jelas, serta alur 3 langkah pengajuan surat keterangan lengkap dengan pelacakan status.',
    division: 'Teknik Informatika / Sistem Informasi',
    batchPeriod: '2025',
    school: 'Universitas Amikom Purwokerto',
    publishedAt: '2025-06-24',
    updatedAt: '2025-06-24',
    status: 'published',
    featured: true,
    coverImage: '/src/assets/images/work_uiux_design_1797562841436.jpg',
    galleryImages: [
      '/src/assets/images/work_uiux_design_1797562841436.jpg',
    ],
    visualPreset: 'wireframe',
    technologies: ['Figma', 'Design Tokens', 'Wireframing', 'Usability Testing'],
    members: [
      { name: 'Salsa Maharani', school: 'Universitas Amikom Purwokerto', roleInTeam: 'UI/UX Designer' },
    ],
    demoUrl: 'https://figma.com/file/demo-layanan-desa',
    submittedByUserId: 'usr-student-salsa',
  },
  {
    id: 'wrk-04',
    slug: 'video-dokumenter-profil-prakerin-clasnet',
    title: 'Video Profil & Dokumentasi Aktivitas Magang Angkatan 2025',
    summary:
      'Produksi video profil berdurasi 3 menit mulai dari penulisan naskah, pengambilan gambar studio, hingga color grading.',
    problemBackground:
      'Calon peserta prakerin dari sekolah dan kampus mitra sering menanyakan gambaran nyata keseharian kerja di divisi teknis Clasnet sebelum mendaftar.',
    solutionOverview:
      'Memproduksi video dokumenter ringkas yang menampilkan aktivitas lab jaringan, sesi code review, diskusi tim, serta paket motion graphics infografis alur pendaftaran.',
    division: 'Multimedia / Animasi / Broadcast',
    batchPeriod: '2025',
    school: 'SMKN 2 Banyumas',
    publishedAt: '2025-06-19',
    updatedAt: '2025-06-19',
    status: 'published',
    featured: true,
    coverImage: '/src/assets/images/work_multimedia_studio_1797562840467.jpg',
    galleryImages: [
      '/src/assets/images/work_multimedia_studio_1797562840467.jpg',
      '/src/assets/images/hero_clasnet_studio_1797562840583.jpg',
    ],
    visualPreset: 'storyboard',
    technologies: ['DaVinci Resolve', 'After Effects', 'Sony Alpha', 'Audio Mastering'],
    members: [
      { name: 'Ilham Saputra', school: 'SMKN 2 Banyumas', roleInTeam: 'Director & Editor' },
      { name: 'Tari Wulandari', school: 'SMKN 2 Banyumas', roleInTeam: 'Motion Graphics' },
    ],
    demoUrl: 'https://video-showcase.clasnet.example/angkatan-2025',
    submittedByUserId: 'usr-student-ilham',
  },
  {
    id: 'wrk-05',
    slug: 'katalog-inventaris-aset-perangkat-it',
    title: 'Aplikasi Inventaris & Pelacakan Perangkat Lab IT',
    summary:
      'Sistem pencatatan peminjaman router, kabel tester, laptop praktik, dan riwayat pemeliharaan perangkat keras.',
    problemBackground:
      'Peminjaman perangkat uji coba antar kelompok PKL sering tidak tercatat kondisi akhirnya sehingga menyulitkan pengecekan saat pergantian angkatan.',
    solutionOverview:
      'Merancang basis data aset perangkat dengan nomor seri, status peminjaman aktif, log kerusakan, serta fitur pencarian cepat berdasarkan kode rak.',
    division: 'Teknik Informatika / Sistem Informasi',
    batchPeriod: '2024',
    school: 'Politeknik Negeri Cilacap',
    publishedAt: '2024-12-10',
    updatedAt: '2024-12-10',
    status: 'published',
    featured: true,
    coverImage: '',
    galleryImages: [],
    visualPreset: 'dashboard',
    technologies: ['React', 'TypeScript', 'Express', 'SQLite', 'Tailwind CSS'],
    members: [
      { name: 'Yoga Permana', school: 'Politeknik Negeri Cilacap', roleInTeam: 'Full-Stack Developer' },
    ],
    repoUrl: 'https://github.com/clasnet-prakerin/inventaris-lab-it',
    submittedByUserId: 'usr-student-yoga',
  },
  {
    id: 'wrk-06',
    slug: 'monitoring-uptime-server-grafana-prometheus',
    title: 'Dasbor Pemantauan Uptime & Trafik Server Lokal',
    summary:
      'Konfigurasi agen pemantau beban CPU, penggunaan memori, dan status port layanan pada server simulasi Linux.',
    problemBackground:
      'Tim infrastruktur perlu mengetahui lonjakan beban layanan web lokal secara cepat tanpa harus melakukan SSH manual ke masing-masing node.',
    solutionOverview:
      'Menggunakan Prometheus node_exporter dan Grafana untuk menampilkan metrik historis serta aturan ambang batas peringatan ketika penggunaan disk melebihi 85%.',
    division: 'TKJ / TJKT',
    batchPeriod: '2024',
    school: "SMK Ma'arif NU 1 Ajibarang",
    publishedAt: '2024-11-29',
    updatedAt: '2024-11-29',
    status: 'published',
    featured: true,
    coverImage: '',
    galleryImages: [],
    visualPreset: 'terminal',
    technologies: ['Ubuntu Server', 'Prometheus', 'Grafana', 'Docker Compose'],
    members: [
      { name: 'Arif Hidayat', school: "SMK Ma'arif NU 1 Ajibarang", roleInTeam: 'SysAdmin Junior' },
      { name: 'Teguh Santoso', school: "SMK Ma'arif NU 1 Ajibarang", roleInTeam: 'Server Config' },
    ],
    repoUrl: 'https://github.com/clasnet-prakerin/monitoring-stack-demo',
    submittedByUserId: 'usr-student-arif',
  },
  {
    id: 'wrk-07',
    slug: 'brand-guideline-event-tech-talk-smk',
    title: 'Paket Identitas Visual & Materi Publikasi Tech Talk SMK',
    summary:
      'Perancangan panduan warna, tipografi, templat salindia presentasi, dan poster cetak seminar teknologi sekolah mitra.',
    problemBackground:
      'Materi publikasi acara kolaborasi antara Clasnet dan sekolah mitra sebelumnya dibuat terpisah-pisah tanpa panduan tata letak yang konsisten.',
    solutionOverview:
      'Menyusun dokumen pedoman identitas visual 16 halaman beserta paket templat cetak dan digital yang mudah disesuaikan oleh panitia sekolah.',
    division: 'Multimedia / Animasi / Broadcast',
    batchPeriod: '2024',
    school: 'SMK Negeri 1 Banyumas',
    publishedAt: '2024-06-14',
    updatedAt: '2024-06-14',
    status: 'published',
    featured: false,
    coverImage: '',
    galleryImages: [],
    visualPreset: 'wireframe',
    technologies: ['Adobe Illustrator', 'Figma', 'Print Layout', 'Grid System'],
    members: [
      { name: 'Dinda Oktavia', school: 'SMK Negeri 1 Banyumas', roleInTeam: 'Brand Designer' },
    ],
    submittedByUserId: 'usr-student-dinda',
  },
  {
    id: 'wrk-08',
    slug: 'modul-animasi-keamanan-siber-dasar',
    title: 'Seri Video Edukasi Keamanan Akun & Phishing untuk Siswa',
    summary:
      'Tiga episode animasi 2D singkat berdurasi 90 detik yang menjelaskan pengenalan tautan phishing dan autentikasi dua faktor.',
    problemBackground:
      'Siswa baru sering menerima materi keamanan digital dalam bentuk dokumen teks panjang yang kurang menarik perhatian.',
    solutionOverview:
      'Mengubah materi penyuluhan dasar menjadi animasi motion graphic bergaya editorial dengan narasi audio berbahasa Indonesia yang lugas.',
    division: 'Multimedia / Animasi / Broadcast',
    batchPeriod: '2024',
    school: 'SMK Telkom Purwokerto',
    publishedAt: '2024-06-08',
    updatedAt: '2024-06-08',
    status: 'published',
    featured: false,
    coverImage: '',
    galleryImages: [],
    visualPreset: 'storyboard',
    technologies: ['After Effects', 'Illustrator', 'Voice Over', 'Premiere Pro'],
    members: [
      { name: 'Rizky Ramadhan', school: 'SMK Telkom Purwokerto', roleInTeam: 'Motion Animator' },
    ],
    submittedByUserId: 'usr-student-rizky',
  },
  {
    id: 'wrk-09',
    slug: 'modul-iot-monitoring-suhu-ruang-server',
    title: 'Perakitan Modul IoT Sensor Suhu & Kontrol Relay Ruang Server',
    summary:
      'Prototipe node ESP32 dengan sensor DHT22 dan aktuator relay otomatis untuk memantau suhu rak server dan kontrol kipas smarthome.',
    problemBackground:
      'Pemantauan suhu ruang server dan kontrol kipas pendingin cadangan di lab masih dilakukan secara manual tanpa notifikasi ketika suhu meningkat.',
    solutionOverview:
      'Tim merakit modul IoT berbasis ESP32 yang mengirim pembacaan suhu dan kelembapan melalui MQTT secara berkala serta mengaktifkan kipas otomatis melalui modul relay saat ambang batas terlampaui.',
    division: 'Elektro / TEI / Mekatronika',
    batchPeriod: '2025',
    school: 'SMK Negeri 2 Bawang',
    publishedAt: '2025-10-08',
    updatedAt: '2025-10-08',
    status: 'published',
    featured: false,
    isDigital: false,
    coverImage: '',
    galleryImages: [],
    visualPreset: 'topology',
    technologies: ['ESP32', 'Sensor DHT22', 'MQTT', 'Relay 2-Channel', 'Arduino IDE'],
    members: [
      { name: 'Galih Pratama', school: 'SMK Negeri 2 Bawang', roleInTeam: 'Hardware & IoT Builder' },
    ],
    submittedByUserId: 'usr-student-galih',
  },
];
