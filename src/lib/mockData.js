// DATA DUMMY LOKAL — bukan data produksi dan tidak boleh dipakai sebagai statistik resmi.
export const MOCK_DATA_NOTICE =
  'Data dummy lokal aktif. Isi ini hanya untuk pengecekan tampilan.';

export const mockData = {
  site_settings: {
    site_name: 'Artha Faste',
    tagline: 'DATA DUMMY — Riset kapal autonomus dengan presisi teknik.',
    about_short:
      'Artha Faste adalah tim riset kapal FASTE UIN Suska Riau. Data ini adalah contoh lokal untuk pengembangan tampilan.',
    about_full:
      '<p>Artha Faste mengembangkan purwarupa kapal autonomus melalui kolaborasi lintas departemen.</p>',
    vision: 'Menjadi tim riset kapal yang teliti, kolaboratif, dan bermanfaat.',
    mission: [
      { text: 'Mengembangkan teknologi kapal autonomus secara bertahap.' },
      { text: 'Membangun kompetensi riset lintas departemen.' },
      { text: 'Mendokumentasikan proses desain dan pengujian.' },
    ],
    logo_primary: null,
    logo_dark: null,
    hero_image: null,
    announcement_enabled: true,
    announcement_text: 'DATA DUMMY — Rekrutmen tim sedang disiapkan.',
    announcement_url: '/oprec',
    oprec_open: true,
    oprec_period_label: 'Batch 1 / 2026-2027',
    oprec_deadline: '2027-01-31T23:59:00',
    oprec_form_url: null,
    proposal_pdf_url: null,
    media_kit_pdf_url: null,
    hashtags: '#ArthaFaste #AutonomousVessel #FASTEUINSuska',
    maps_url: 'https://maps.google.com/?q=UIN+Sultan+Syarif+Kasim+Riau',
    workshop_address: 'Workshop FASTE, UIN Suska Riau, Pekanbaru',
    email: 'artha.faste@example.test',
    whatsapp_number: '6281234567890',
    whatsapp_label: 'Humas & Sponsorship',
    instagram_url: null,
    linkedin_url: null,
    youtube_url: null,
    github_url: null,
  },
  logo_meanings: [
    {
      id: 1,
      element_type: 'simbol',
      title: 'Tiga Garis Lintas',
      hex_code: null,
      description: 'Mewakili kerja lintas departemen yang bergerak menuju satu arah.',
      icon_image: null,
      sort: 1,
    },
    {
      id: 2,
      element_type: 'warna',
      title: 'Artha Gold',
      hex_code: '#D9A520',
      description: 'Aksen emas untuk ketelitian, keunggulan, dan ketahanan.',
      icon_image: null,
      sort: 2,
    },
  ],
  periods: [
    {
      id: 1,
      label: '2026/2027',
      cabinet_name: 'Generasi Pengembangan',
      start_year: 2026,
      end_year: 2027,
      is_current: true,
      sort: 1,
    },
  ],
  departments: [
    {
      id: 1,
      name: 'Programming & Navigation',
      slug: 'programming-navigation',
      type: 'teknis',
      short_description: 'Autonomi, navigasi, dan sistem kendali kapal.',
      description:
        '<p>Departemen ini mengembangkan perangkat lunak kendali dan navigasi.</p>',
      cover_image: null,
      sort: 1,
    },
    {
      id: 2,
      name: 'Mechanical & Structural',
      slug: 'mechanical-structural',
      type: 'teknis',
      short_description: 'Desain lambung, struktur, dan integrasi mekanika.',
      description:
        '<p>Departemen ini mengembangkan desain mekanik dan struktur kapal.</p>',
      cover_image: null,
      sort: 2,
    },
  ],
  members: [
    {
      id: 1,
      status: 'published',
      full_name: 'Nama Pengurus Dummy',
      position: 'Kepala Departemen Programming & Navigation',
      is_head: true,
      period: 1,
      department: 1,
      study_program: 'Teknik Informatika',
      batch_year: 2024,
      photo: null,
      linkedin_url: 'https://linkedin.com',
      github_url: 'https://github.com',
      instagram_url: null,
      sort: 1,
    },
    {
      id: 2,
      status: 'published',
      full_name: 'Nama Kadep Mekanik Dummy',
      position: 'Kepala Departemen Mechanical & Structural',
      is_head: true,
      period: 1,
      department: 2,
      study_program: 'Teknik Elektro',
      batch_year: 2024,
      photo: null,
      linkedin_url: null,
      github_url: null,
      instagram_url: 'https://instagram.com',
      sort: 2,
    },
  ],
  advisors: [
    {
      id: 1,
      status: 'published',
      full_name_with_title: 'Nama Dosen Dummy, M.T.',
      role_label: 'Dosen Pembimbing Utama',
      department_origin: 'Program Studi Teknik',
      expertise: 'Robotika dan sistem kendali',
      photo: null,
      scholar_url: null,
      sort: 1,
    },
  ],
  vessels: [
    {
      id: 1,
      status: 'published',
      development_status: 'in_development',
      is_featured: true,
      name: 'Artha Gen-1',
      code: 'AF-G1',
      slug: 'artha-gen-1',
      generation: 'Gen-1',
      category: 'Autonomous Surface Vehicle',
      launch_target: 'Pertengahan 2027',
      summary:
        'Purwarupa kapal autonomus tahap awal untuk riset navigasi dan kendali.',
      description:
        '<p>Artha Gen-1 menjadi platform awal untuk pengujian desain lambung dan sistem kendali.</p>',
      cover_image: null,
      gallery: [],
      specs: [
        { label: 'Kategori', value: 'Autonomous Surface Vehicle' },
        { label: 'Target peluncuran', value: 'Pertengahan 2027' },
      ],
      milestones: [
        {
          id: 1,
          vessel: 1,
          title: 'Desain CAD & simulasi lambung',
          description: 'Model awal dan simulasi konfigurasi lambung.',
          phase_status: 'in_progress',
          progress_percent: 40,
          target_period: 'Q1 2027',
          sort: 1,
        },
        {
          id: 2,
          vessel: 1,
          title: 'Integrasi sistem kendali',
          description: 'Perancangan antarmuka kendali dan sensor.',
          phase_status: 'planned',
          progress_percent: 0,
          target_period: 'Q2 2027',
          sort: 2,
        },
      ],
      sort: 1,
    },
  ],
  vessel_milestones: [
    {
      id: 1,
      vessel: 1,
      title: 'Desain CAD & simulasi lambung',
      description: 'Model awal dan simulasi konfigurasi lambung.',
      phase_status: 'in_progress',
      progress_percent: 40,
      target_period: 'Q1 2027',
      sort: 1,
    },
    {
      id: 2,
      vessel: 1,
      title: 'Integrasi sistem kendali',
      description: 'Perancangan antarmuka kendali dan sensor.',
      phase_status: 'planned',
      progress_percent: 0,
      target_period: 'Q2 2027',
      sort: 2,
    },
  ],
  posts: [
    {
      id: 1,
      status: 'published',
      title: 'DATA DUMMY — Riset awal Artha Gen-1',
      slug: 'riset-awal-artha-gen-1',
      category: 'riset',
      excerpt: 'Contoh berita lokal untuk mengecek kartu dan halaman daftar.',
      content: '<p>Konten dummy ini bukan laporan riset produksi.</p>',
      cover_image: null,
      author_name: 'Tim Media Artha Faste',
      published_at: '2026-12-01T08:00:00',
      is_featured: true,
    },
    {
      id: 2,
      status: 'published',
      title: 'DATA DUMMY — Open Lab & Pengenalan Riset Kapal',
      slug: 'open-lab-riset-kapal',
      category: 'pengumuman',
      excerpt: 'Contoh pengumuman agenda pengenalan workshop untuk mahasiswa FASTE.',
      content: '<p>Konten dummy agenda pengenalan workshop.</p>',
      cover_image: null,
      author_name: 'Tim Media Artha Faste',
      published_at: '2026-12-10T09:00:00',
      event_date: '2027-02-15T09:00:00',
      event_location: 'Workshop FASTE, UIN Suska Riau',
      event_time: '09:00 - 12:00 WIB',
      event_htm: 'Gratis',
      is_featured: false,
    },
    {
      id: 3,
      status: 'published',
      title: 'DATA DUMMY — Uji Apung & Keseimbangan Lambung Awal',
      slug: 'uji-apung-lambung-awal',
      category: 'kegiatan',
      excerpt: 'Contoh rekap kegiatan pengujian keseimbangan lambung purwarupa tahap awal.',
      content: '<p>Konten dummy rekap kegiatan uji apung.</p>',
      cover_image: null,
      author_name: 'Divisi Mechanical & Structural',
      published_at: '2026-11-20T14:00:00',
      docs_url: 'https://drive.google.com',
      is_featured: false,
    },
    {
      id: 4,
      status: 'published',
      title: 'DATA DUMMY — Workshop Navigasi Otonom & Telemetry',
      slug: 'workshop-navigasi-telemetry',
      category: 'edukasi',
      excerpt: 'Contoh artikel edukasi tentang integrasi sensor GPS dan IMU pada kapal autonomus.',
      content: '<p>Konten dummy workshop navigasi otonom.</p>',
      cover_image: null,
      author_name: 'Divisi Programming & Navigation',
      published_at: '2026-11-12T10:00:00',
      is_featured: false,
    },
  ],
  achievements: [
    {
      id: 1,
      status: 'published',
      title: 'DATA DUMMY — Kompetisi Riset Kapal',
      slug: 'dummy-kompetisi-riset-kapal',
      rank: 'Finalis',
      level: 'regional',
      organizer: 'Contoh penyelenggara',
      year: 2026,
      event_date: '2026-10-10',
      summary: 'Contoh pencapaian lokal tanpa klaim statistik resmi.',
      body: '<p>Data ini hanya digunakan untuk pengembangan tampilan.</p>',
      cover_image: null,
      vessel: 1,
      period: 1,
    },
  ],
  partners: [
    {
      id: 1,
      status: 'published',
      name: 'Mitra Dummy',
      tier: 'pendukung',
      logo: null,
      website_url: null,
      sort: 1,
    },
  ],
};

export function getMockData(path, params = {}) {
  const collection = path.replace(/^\/items\//, '').split(/[/?]/)[0];

  if (collection === 'site_settings') {
    return mockData.site_settings;
  }

  let rows = Array.isArray(mockData[collection])
    ? [...mockData[collection]]
    : [];

  const statusFilter = params['filter[status][_eq]'];
  if (statusFilter) {
    rows = rows.filter((item) => item?.status === statusFilter);
  }

  const currentPeriodFilter =
    params['filter[period][is_current][_eq]'] === 'true';
  if (currentPeriodFilter) {
    rows = rows.filter((item) => item?.period === 1);
  }

  return rows;
}
