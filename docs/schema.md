TECHNICAL SPECIFICATION, SKEMA DIRECTUS & API CONTRACT
PROYEK WEBSITE RESMI ARTHA FASTE (artha-faste-web)
Pembaca: Developer / Departemen Programming & Navigation

========================================================
1. ARSITEKTUR, TECH STACK & BATASAN INFRASTRUKTUR
========================================================
Frontend (Di luar VPS):
- Framework: Astro (mode SSG)
- Styling: Tailwind CSS
- Interaktivitas: Alpine.js atau React (Astro Islands), Swiper.js (opsional)
- Bahasa: TypeScript / JavaScript
- Hosting & CI/CD: Cloudflare Pages atau Vercel (gratis, SSL otomatis)

Backend / CMS (Di dalam VPS IDCloudHost):
- Spesifikasi VPS: Ubuntu Server, 2 vCPU, 2 GB RAM, 40 GB Disk (+ Swap 2 GB wajib aktif)
- Orkestrasi: Docker & Docker Compose
- CMS: Directus (diikat ke 127.0.0.1:8055)
- Database: PostgreSQL (postgres:16-alpine, port 5432 tertutup dari publik)
- Media Storage: Local volume VPS (./uploads), opsi migrasi ke Cloudflare R2 jika galeri membesar
- Reverse Proxy & SSL: Nginx (client_max_body_size 10M) + Certbot (Let's Encrypt)
- Backup Otomatis: Cron job mingguan (pg_dump + arsip folder ./uploads -> Google Drive resmi tim)

Batasan Wajib Developer:
- Dilarang menjalankan npm run build Astro di dalam VPS 2 GB RAM.
- Batasi ukuran upload file Directus (3-5 MB per file) dan rotasi log Docker.
- Pastikan frontend Astro selalu memakai mode SSG agar lonjakan trafik tidak membebani VPS.

========================================================
2. ROUTING HALAMAN & STRUKTUR FOLDER REPO
========================================================
A. Sitemap Routing Teknis
- /                       : Beranda (MVP) | site_settings, vessels, posts, achievements, partners
- /tentang                : Profil, Visi-Misi & Makna Logo (MVP) | site_settings, logo_meanings
- /riset-purwarupa        : Daftar Purwarupa / Armada (MVP) | vessels, vessel_milestones
- /riset-purwarupa/[slug] : Detail Spesifikasi, Render 3D & Tracker (MVP) | vessels, vessel_milestones, achievements, devlogs
- /departemen             : Daftar & Tugas Departemen (MVP) | departments
- /struktur               : Struktur Organisasi & Arsip Periode (MVP) | periods, departments, members
- /dosen-pembimbing       : Profil Dosen Pembimbing (MVP) | advisors
- /berita                 : Daftar Berita (MVP) | posts
- /berita/[slug]          : Detail Berita (MVP) | posts
- /pencapaian             : Daftar Prestasi (MVP) | achievements
- /pencapaian/[slug]      : Detail Prestasi (MVP) | achievements
- /sponsor                : Mitra, Paket & Unduh Proposal (MVP) | partners, site_settings
- /oprec                  : Info Oprec & FAQ kondisional (MVP/P2) | site_settings, faqs
- /galeri                 : Foto Workshop & Video YouTube (P2) | gallery_items
- /kontak                 : Alamat, WA, Email & Sosmed (MVP) | site_settings
- /404                    : Halaman Tidak Ditemukan (MVP)

B. Struktur Folder (artha-faste-web)
artha-faste-web/
  public/
    favicon.svg
    robots.txt
  src/
    components/
      layout/   (Navbar.astro, Footer.astro, AnnouncementBar.astro)
      home/     (HeroSection.astro, FeaturedVessel.astro, PartnerStrip.astro)
      vessel/   (GallerySlider.astro, ProgressTracker.astro, SpecTable.astro)
      cards/    (PostCard.astro, AchievementCard.astro, MemberCard.astro)
      ui/       (StatusBadge.astro, EmptyState.astro, ShareButtons.astro)
    layouts/
      BaseLayout.astro (head, Meta SEO, Open Graph, Font)
    lib/
      directus.ts      (Wrapper REST API + asset URL builder)
      format.ts        (Format tanggal Indonesia, sanitasi HTML/embed YouTube)
    types/
      cms.ts           (TypeScript interfaces sesuai skema Directus)
    pages/
      index.astro
      tentang.astro
      riset-purwarupa/
        index.astro
        [slug].astro
      departemen.astro
      struktur.astro
      dosen-pembimbing.astro
      berita/
        index.astro
        [slug].astro
      pencapaian/
        index.astro
        [slug].astro
      sponsor.astro
      oprec.astro
      galeri.astro
      kontak.astro
      404.astro
    styles/
      global.css       (Tailwind directives & custom tokens)
  .env.example
  astro.config.mjs
  package.json
  tsconfig.json

========================================================
3. SKEMA KOLEKSI DIRECTUS (DATABASE BLUEPRINT)
========================================================
Catatan: Buat koleksi langsung lewat dashboard Directus (Settings -> Data Model), bukan via query CREATE TABLE manual, agar metadata relasi dan antarmuka editor Directus terbentuk sempurna.

Ringkasan Relasi:
- periods (1) -> memiliki banyak (N) members
- departments (1) -> menaungi banyak (N) members
- periods (1) -> terkait banyak (N) achievements
- vessels (1) -> memiliki banyak (N) vessel_milestones
- vessels (1) -> terkait banyak (N) achievements
- vessels (1) -> didokumentasikan banyak (N) gallery_items
- vessels (1) -> mencatat banyak (N) devlogs
- departments (1) -> menulis banyak (N) devlogs
- vessels (M) <-> memiliki banyak (M) directus_files (junction: vessels_files)

--------------------------------------------------------
A. PENGATURAN & IDENTITAS

1. site_settings (Singleton - 1 baris global)
- site_name            | String (Input) | Wajib | Default: Artha Faste
- tagline              | String (Input) | Wajib | Kalimat singkat di hero section
- about_short          | Text (Textarea) | Wajib | Ringkasan profil beranda & meta description
- about_full           | Text (WYSIWYG) | Wajib | Latar belakang lengkap tim
- vision               | Text (Textarea) | Wajib | Teks visi
- mission              | JSON (List/Repeater) | Wajib | Daftar poin misi ({ text: string })
- logo_primary         | UUID (Image -> directus_files) | Wajib | Logo versi latar terang
- logo_dark            | UUID (Image -> directus_files) | Opsional | Logo versi latar gelap
- hero_image           | UUID (Image -> directus_files) | Wajib | Visual hero beranda (render 3D / foto tim)
- announcement_enabled | Boolean (Toggle) | Wajib | Sakelar top banner pengumuman
- announcement_text    | String (Input) | Opsional | Teks pengumuman singkat
- announcement_url     | String (Input) | Opsional | Link tujuan banner
- oprec_open           | Boolean (Toggle) | Wajib | Sakelar status Open Recruitment
- oprec_period_label   | String (Input) | Opsional | Contoh: Batch 1 / 2026-2027
- oprec_deadline       | Date (Datetime) | Opsional | Batas akhir pendaftaran
- oprec_form_url       | String (Input) | Opsional | Link Google Form / Tally
- proposal_pdf_url     | String (Input) | Opsional | Link Google Drive view-only Proposal Sponsorship
- media_kit_pdf_url    | String (Input) | Opsional | Link Google Drive view-only Media Kit
- workshop_address     | Text (Textarea) | Wajib | Alamat sekretariat / workshop
- email                | String (Input) | Wajib | Email resmi tim
- whatsapp_number      | String (Input) | Wajib | Format internasional tanpa + (contoh: 62812...)
- whatsapp_label       | String (Input) | Opsional | Label CP (contoh: Humas & Sponsorship)
- instagram_url        | String (Input) | Opsional | Link Instagram
- linkedin_url         | String (Input) | Opsional | Link LinkedIn
- youtube_url          | String (Input) | Opsional | Link YouTube
- github_url           | String (Input) | Opsional | Link GitHub

2. logo_meanings
- id           | Auto-increment Integer | Wajib | Primary Key
- element_type | String (Dropdown) | Wajib | Pilihan: simbol | warna
- title        | String (Input) | Wajib | Nama elemen bentuk / warna
- hex_code     | String (Color) | Opsional | Terisi jika element_type = warna
- description  | Text (Textarea) | Wajib | Filosofi elemen
- icon_image   | UUID (Image) | Opsional | Potongan gambar elemen simbol
- sort         | Integer (Sort) | Wajib | Urutan tampil

--------------------------------------------------------
B. ORGANISASI & SDM

3. periods
- id           | Auto-increment Integer | Wajib | Primary Key
- label        | String (Input, Unique) | Wajib | Contoh: 2026/2027
- cabinet_name | String (Input) | Opsional | Nama kabinet/generasi
- start_year   | Integer | Wajib | Tahun mulai
- end_year     | Integer | Wajib | Tahun berakhir
- is_current   | Boolean (Toggle) | Wajib | Penanda periode aktif
- sort         | Integer (Sort) | Wajib | Urutan tampil (terbaru di atas)

4. departments
- id                | Auto-increment Integer | Wajib | Primary Key
- name              | String (Input) | Wajib | Contoh: Programming & Navigation, MSM
- slug              | String (Input, Unique) | Wajib | URL-safe (auto slugify)
- type              | String (Dropdown) | Wajib | Pilihan: inti | teknis | non_teknis
- short_description | String (Textarea) | Wajib | Ringkasan kartu departemen
- description       | Text (WYSIWYG) | Opsional | Cakupan tugas, tools, dan target kerja
- cover_image       | UUID (Image) | Opsional | Foto kegiatan departemen
- sort              | Integer (Sort) | Wajib | Urutan tampil

5. members
- id            | Auto-increment Integer | Wajib | Primary Key
- status        | String (Dropdown) | Wajib | Pilihan: published | draft | archived
- full_name     | String (Input) | Wajib | Nama lengkap pengurus
- position      | String (Input) | Wajib | Contoh: Kepala Departemen Programming & Navigation
- is_head       | Boolean (Toggle) | Wajib | Menandai ketua/kadep di posisi atas bagan
- period        | M2O -> periods | Wajib | Relasi periode kepengurusan
- department    | M2O -> departments | Wajib | Relasi departemen
- study_program | String (Input) | Opsional | Program studi & fakultas
- batch_year    | Integer | Opsional | Angkatan (contoh: 2024)
- photo         | UUID (Image) | Opsional | Rasio disarankan 3:4
- linkedin_url  | String (Input) | Opsional | Tautan LinkedIn
- github_url    | String (Input) | Opsional | Tautan GitHub
- instagram_url | String (Input) | Opsional | Tautan Instagram
- sort          | Integer (Sort) | Wajib | Urutan dalam departemen

6. advisors (Dosen Pembimbing)
- id                   | Auto-increment Integer | Wajib | Primary Key
- status               | String (Dropdown) | Wajib | Pilihan: published | draft | archived
- full_name_with_title | String (Input) | Wajib | Nama lengkap beserta gelar
- role_label           | String (Input) | Wajib | Contoh: Dosen Pembimbing Utama
- department_origin    | String (Input) | Opsional | Program studi asal
- expertise            | String (Textarea) | Opsional | Bidang riset/keahlian
- photo                | UUID (Image) | Opsional | Foto formal rasio 3:4
- scholar_url          | String (Input) | Opsional | Link Google Scholar / SINTA / profil kampus
- sort                 | Integer (Sort) | Wajib | Urutan tampil

--------------------------------------------------------
C. PURWARUPA KAPAL & KONTEN UTAMA

7. vessels (Purwarupa & Armada)
Catatan: Pisahkan status (visibilitas tayang CMS) dan development_status (fase hidup kapal), sehingga kapal berstatus in_development tetap tampil di web selama status = published.
- id                 | Auto-increment Integer | Wajib | Primary Key
- status             | String (Dropdown) | Wajib | Pilihan: published | draft | archived
- development_status | String (Dropdown) | Wajib | Pilihan: in_development | testing | active | retired
- is_featured        | Boolean (Toggle) | Wajib | Tampil di sorotan Beranda
- name               | String (Input) | Wajib | Contoh: Artha Gen-1
- code               | String (Input) | Opsional | Kode lambung / internal
- slug               | String (Input, Unique) | Wajib | URL /riset-purwarupa/[slug]
- generation         | String (Input) | Wajib | Contoh: Gen-1
- category           | String (Input) | Opsional | Contoh: Autonomous Surface Vehicle / Electric Boat
- launch_target      | String (Input) | Opsional | Contoh: Pertengahan 2027
- summary            | Text (Textarea) | Wajib | Deskripsi ringkas kartu
- description        | Text (WYSIWYG) | Wajib | Gambaran konsep, tujuan riset, dan arsitektur
- cover_image        | UUID (Image) | Wajib | Render 3D (awal) atau foto kapal asli
- gallery            | M2M -> directus_files | Opsional | Otomatis membentuk junction vessels_files
- specs              | JSON (List/Repeater) | Opsional | Pasangan dinamis ({ label: "Dimensi", value: "120 x 40 cm" })
- milestones         | O2M -> vessel_milestones | Opsional | Daftar tahapan progress tracker
- sort               | Integer (Sort) | Wajib | Urutan tampil

8. vessel_milestones
- id               | Auto-increment Integer | Wajib | Primary Key
- vessel           | M2O -> vessels | Wajib | Relasi proyek kapal
- title            | String (Input) | Wajib | Contoh: Desain CAD & Simulasi Lambung
- description      | Text (Textarea) | Opsional | Ringkasan capaian tahap
- phase_status     | String (Dropdown) | Wajib | Pilihan: planned | in_progress | done
- progress_percent | Integer (Slider 0-100) | Wajib | Persentase progres tahap
- target_period    | String (Input) | Opsional | Contoh: Q1 2027
- sort             | Integer (Sort) | Wajib | Urutan linimasa (1 -> 4)

9. posts (Berita)
- id           | Auto-increment Integer | Wajib | Primary Key
- status       | String (Dropdown) | Wajib | Pilihan: draft | published | archived
- title        | String (Input) | Wajib | Judul artikel
- slug         | String (Input, Unique) | Wajib | URL /berita/[slug]
- category     | String (Dropdown) | Wajib | Pilihan: riset | kegiatan | prestasi | pengumuman | edukasi
- excerpt      | Text (Textarea) | Wajib | Ringkasan 1-2 kalimat untuk kartu & SEO
- content      | Text (WYSIWYG) | Wajib | Isi artikel
- cover_image  | UUID (Image) | Wajib | Rasio 16:9, juga dipakai untuk og:image
- author_name  | String (Input) | Opsional | Contoh: Tim Media Artha Faste
- published_at | Datetime | Wajib | Tanggal tayang publikasi
- is_featured  | Boolean (Toggle) | Wajib | Disorot di atas daftar berita

10. achievements (Pencapaian)
- id          | Auto-increment Integer | Wajib | Primary Key
- status      | String (Dropdown) | Wajib | Pilihan: draft | published | archived
- title       | String (Input) | Wajib | Nama prestasi / kompetisi
- slug        | String (Input, Unique) | Wajib | URL /pencapaian/[slug]
- rank        | String (Input) | Wajib | Contoh: Juara 1, Finalis Top 5
- level       | String (Dropdown) | Wajib | Pilihan: kampus | regional | nasional | internasional
- organizer   | String (Input) | Wajib | Nama penyelenggara
- year        | Integer | Wajib | Untuk filter tahun
- event_date  | Date | Opsional | Tanggal kegiatan
- summary     | Text (Textarea) | Wajib | Ringkasan singkat
- body        | Text (WYSIWYG) | Opsional | Cerita lengkap & anggota tim
- cover_image | UUID (Image) | Wajib | Foto penyerahan piala / dokumentasi
- vessel      | M2O -> vessels | Opsional | Nullable - tautan ke kapal terkait
- period      | M2O -> periods | Opsional | Nullable - periode kepengurusan

11. partners (Sponsor & Mitra)
- id          | Auto-increment Integer | Wajib | Primary Key
- status      | String (Dropdown) | Wajib | Pilihan: published | draft | archived
- name        | String (Input) | Wajib | Nama sponsor/mitra
- tier        | String (Dropdown) | Wajib | Pilihan: utama | pendukung | kampus | media_partner
- logo        | UUID (Image) | Wajib | PNG/SVG transparan
- website_url | String (Input) | Opsional | Tautan website mitra
- sort        | Integer (Sort) | Wajib | Urutan tampil dalam tier

--------------------------------------------------------
D. KOLEKSI TAHAP 2 (BUAT SETELAH MVP STABIL)

12. faqs
- Fields: id, status, category (oprec | umum | sponsor), question, answer, sort

13. gallery_items
- Fields: id, status, title, media_type (photo | video), image (nullable), youtube_url (nullable), caption, event_date, vessel (M2O nullable), sort

14. devlogs
- Fields: id, status, title, log_date, summary, body (WYSIWYG), department (M2O nullable), vessel (M2O nullable), cover_image (nullable)

========================================================
4. MATRIKS HAK AKSES (ROLE & POLICY DIRECTUS)
========================================================
Atur di: Settings -> Access Policies & Roles

1. Administrator (Dev / Programming & Navigation)
   - Akses penuh semua koleksi, skema data, directus_files, dan pengaturan sistem.

2. MSM - Media
   - site_settings: Baca saja
   - logo_meanings: Create, Read, Update
   - posts & achievements: Penuh (CRUD)
   - gallery_items: Penuh (CRUD)
   - Koleksi lain (periods, departments, members, advisors, vessels, partners, faqs, devlogs): Baca saja
   - directus_files: Upload, Baca, Edit milik sendiri

3. MSM - Sponsorship
   - site_settings: Baca + Edit (khusus field proposal_pdf_url, media_kit_pdf_url, email, whatsapp_number, whatsapp_label)
   - partners: Penuh (CRUD)
   - Koleksi lain: Baca saja
   - directus_files: Upload logo + Baca

4. MSM - Management
   - site_settings: Baca + Edit (khusus field oprec_*, announcement_*, vision, mission, about_*)
   - periods, departments, members, advisors: Penuh (CRUD)
   - vessels & vessel_milestones: Baca + Update progres (koordinasi dengan divisi teknis)
   - faqs: Penuh (CRUD)
   - Koleksi lain: Baca saja
   - directus_files: Upload foto profil + Baca

5. Public (API Frontend Astro)
   - site_settings, logo_meanings, periods, departments: Baca saja
   - members, advisors, vessels, vessel_milestones, posts, achievements, partners, faqs, gallery_items, devlogs: Baca saja (filter status = published)
   - directus_files: Baca saja (aset publik)

Folder File Library Directus: branding, posts, achievements, members, vessels, partners.

========================================================
5. KONTRAK API, ENV, HELPER ASTRO & DEPLOY WEBHOOK
========================================================
A. Contoh Endpoint REST API (Astro SSG)
- Global settings:
  GET /items/site_settings

- Kapal unggulan + milestones:
  GET /items/vessels?filter[status][_eq]=published&filter[is_featured][_eq]=true&fields=*,milestones.*,gallery.directus_files_id&sort=sort

- 3 berita terbit terbaru:
  GET /items/posts?filter[status][_eq]=published&sort=-published_at&limit=3

- Pengurus periode aktif:
  GET /items/members?filter[status][_eq]=published&filter[period][is_current][_eq]=true&fields=*,department.name,department.slug,period.label&sort=-is_head,sort

- Sponsor aktif urut tier:
  GET /items/partners?filter[status][_eq]=published&sort=tier,sort

- Transformasi gambar WebP otomatis:
  GET /assets/{file_id}?width=800&format=webp&quality=80

B. File .env.example (Frontend Astro)
(Sesuaikan dengan domain/subdomain resmi; pasang variabel yang sama di Environment Variables Cloudflare Pages / Vercel.)

DIRECTUS_URL=https://cms.arthafaste.id
PUBLIC_DIRECTUS_URL=https://cms.arthafaste.id
PUBLIC_SITE_URL=https://arthafaste.id

C. Helper API (src/lib/directus.ts)
--- MULAI KODE ---
const DIRECTUS_URL = (import.meta.env.DIRECTUS_URL || '').replace(/\/$/, '');

type QueryParams = Record<string, string | number | boolean | undefined>;

export async function directusFetch<T>(
  path: string,
  params: QueryParams = {}
): Promise<T> {
  if (!DIRECTUS_URL) {
    throw new Error('DIRECTUS_URL belum dikonfigurasi di environment.');
  }

  const url = new URL(`${DIRECTUS_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(
      `Directus API error ${response.status} pada ${path}: ${await response.text()}`
    );
  }

  const json = await response.json();
  return json.data as T;
}

export function getAssetUrl(
  fileId: string | null | undefined,
  options: { width?: number; quality?: number; format?: 'webp' | 'png' | 'jpg' } = {}
): string {
  if (!fileId) return '';
  const baseUrl = (import.meta.env.PUBLIC_DIRECTUS_URL || DIRECTUS_URL).replace(/\/$/, '');
  const url = new URL(`${baseUrl}/assets/${fileId}`);

  if (options.width) url.searchParams.set('width', String(options.width));
  if (options.quality) url.searchParams.set('quality', String(options.quality));
  if (options.format) url.searchParams.set('format', options.format);

  return url.toString();
}
--- AKHIR KODE ---

D. Setup Auto-Deploy (Directus Flows -> Cloudflare Pages)
1. Di Cloudflare Pages: Settings -> Builds & deployments -> Deploy hooks. Buat hook bernama "directus-content-update" dan salin URL webhook-nya.
2. Di Directus: Settings -> Flows -> Create Flow.
   - Trigger: Event Hook (Type: Action Non-Blocking)
   - Scope: items.create, items.update, items.delete
   - Collections: site_settings, posts, achievements, vessels, vessel_milestones, members, advisors, partners, departments, periods, logo_meanings, faqs
   - Operation: Webhook / Request URL, Method POST, tempel URL Deploy Hook Cloudflare Pages.
