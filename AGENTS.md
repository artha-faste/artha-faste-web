# Artha Faste Web - Project Rules

## Stack & Arsitektur
- Frontend: Astro (mode SSG), JavaScript murni (.js), Tailwind CSS.
- DILARANG menggunakan TypeScript (.ts, interface, type annotations) pada file helper maupun komponen Astro.
- Hosting FE: Cloudflare Pages / Vercel (static output). JANGAN jalankan build Astro di VPS.
- CMS & DB: Directus + PostgreSQL 16 Alpine di VPS IDCloudHost (Ubuntu, 2 vCPU, 2 GB RAM, 40 GB Disk, Swap 2 GB).
- Reverse Proxy: Nginx + Certbot pada subdomain `cms.` (proxy ke `127.0.0.1:8055`, `client_max_body_size 10M`).

## Aturan Kode Frontend
- Gunakan helper `src/lib/directus.js` dan `src/lib/format.js` yang sudah ada.
- Selalu filter data publik dengan `filter[status][_eq]=published` (kecuali koleksi tanpa field status).
- Gunakan optional chaining (`?.`) dan fallback (`??` / `||`) untuk semua field opsional agar build tidak gagal saat data null.
- Sediakan empty state rapi jika array koleksi kosong.
- Desain wajib mobile-first (mulai 360px), gambar pakai `getAssetUrl(..., { format: 'webp' })` dan `loading="lazy"`.
- Halaman dinamis wajib memakai `getStaticPaths()` dan menyertakan Open Graph meta (`og:title`, `og:description`, `og:image`).
- Video selalu via embed YouTube; Proposal PDF selalu link Google Drive view-only.

## Skema Koleksi Directus Utama
- `site_settings` (singleton), `logo_meanings`, `periods`, `departments`, `members`, `advisors`
- `vessels` (pisahkan `status` tayang CMS vs `development_status`: `in_development` | `testing` | `active` | `retired`)
- `vessel_milestones`, `posts`, `achievements`, `partners`
- Tahap 2: `faqs`, `gallery_items`, `devlogs`

## Aturan VPS & Keamanan
- Jangan pernah membuka port PostgreSQL `5432` ke publik atau binding Directus ke `0.0.0.0:8055`.
- Jangan hardcode password, secret, atau URL webhook di repo atau contoh kode.
- Saat menulis kode baru, jelaskan singkat alur data penting agar mudah dipelajari dan di-review.
