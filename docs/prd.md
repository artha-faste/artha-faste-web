DOKUMEN PRD & ROADMAP
PROYEK WEBSITE RESMI ARTHA FASTE (FASTE UIN SUSKA RIAU)
Pembaca: Tim Inti & Rapat Koordinasi

========================================================
1. RINGKASAN PRODUK
========================================================
- Nama Proyek: Website Profil & CMS Resmi Artha Faste
- Pemilik Teknis: Departemen Programming & Navigation
- Operator Konten: Tim MSM (Media, Sponsorship, Management)
- Pendekatan Sistem: Website statis cepat di hosting gratis, terhubung ke dashboard pengelolaan konten (CMS) di VPS IDCloudHost yang sudah aktif.
- Target Rilis MVP: Setelah open recruitment, mendahului peluncuran Purwarupa Kapal Gen-1 (target pertengahan 2027).

Tujuan Utama:
1. Menjadi pusat informasi resmi dan kredibel bagi calon pendaftar Oprec, pihak fakultas/juri lomba, serta calon sponsor/mitra.
2. Menampilkan progres nyata pengembangan Purwarupa Kapal Gen-1 walaupun unit fisik belum rampung.
3. Memungkinkan tim non-teknis MSM memperbarui berita, pencapaian, pengurus, sponsor, dan status Oprec secara mandiri tanpa menunggu tim teknis mengubah kode.
4. Menekan biaya infrastruktur tambahan menjadi Rp 0 dengan memanfaatkan VPS IDCloudHost yang sudah ada dan layanan pendukung gratis.

========================================================
2. TARGET PENGGUNA & KEBUTUHAN UTAMA
========================================================
1. Mahasiswa / Calon Anggota
   - Tujuan: Memahami tim & mendaftar Oprec.
   - Info dicari: Daftar departemen (termasuk Programming & Navigation), suasana riset, jadwal/syarat Oprec, link daftar, FAQ.

2. Calon Sponsor & Mitra
   - Tujuan: Menilai profesionalisme & potensi branding.
   - Info dicari: Visi-misi, render 3D & roadmap kapal Gen-1, dosen pembimbing, struktur organisasi, logo mitra, tombol unduh Proposal Sponsorship (PDF).

3. Pihak Kampus / Juri Lomba
   - Tujuan: Memverifikasi rekam jejak & legalitas tim.
   - Info dicari: Profil organisasi, daftar pengurus per periode, dosen pembimbing, dokumentasi berita & pencapaian.

4. Tim MSM (Operator Konten)
   - Tujuan: Publikasi konten cepat tanpa harus mengerti pemrograman.
   - Info dicari: Dashboard rapi, login email/password biasa, pembagian akses per sub-divisi, pratinjau gambar otomatis.

========================================================
3. RUANG LINGKUP FITUR & KRITERIA SELESAI
========================================================
FE-01 | Beranda | Prioritas: MVP (P1)
- Menampilkan hero, banner pengumuman kondisional, sorotan kapal Gen-1, 3 berita terbaru, 3 pencapaian terbaru, dan deretan logo mitra.
- Tampilan nyaman di layar HP (mulai 360px) maupun desktop.

FE-02 | Tentang & Makna Logo | Prioritas: MVP (P1)
- Menampilkan profil, visi-misi, serta bedah filosofi elemen simbol dan warna logo yang bisa diubah dari dashboard.

FE-03 | Riset & Purwarupa (Gen-1) | Prioritas: MVP (P1)
- Menampilkan galeri render 3D, status "In Development - Target Pertengahan 2027", target spesifikasi, dan progress tracker tahapan riset.
- Saat kapal sudah jadi nanti, tampilan otomatis berubah ke mode kapal aktif tanpa perlu merombak ulang website.

FE-04 | Departemen, Struktur & Dosen | Prioritas: MVP (P1)
- Menjelaskan cakupan kerja tiap departemen, bagan struktur pengurus dengan filter periode aktif/arsip, serta profil dosen pembimbing lengkap dengan bidang keahlian.

FE-05 | Berita & Pencapaian | Prioritas: MVP (P1)
- Halaman daftar dengan filter kategori/tahun dan halaman detail masing-masing berita atau prestasi.
- Dilengkapi tombol bagikan dan tampilan kartu pratinjau rapi saat link dibagikan di WhatsApp/medsos.

FE-06 | Sponsor & Proposal PDF | Prioritas: MVP (P1)
- Logo mitra terurut berdasarkan tingkatan (utama, pendukung, kampus, media partner) serta tombol unduh Proposal Sponsorship dan Media Kit dari tautan Google Drive resmi.

FE-07 | Oprec & Kontak | Prioritas: MVP (P1)
- Status Oprec bisa dibuka/tutup lewat sakelar di dashboard dan mengarah ke Google Form/Tally.
- Halaman Kontak memuat alamat workshop, email, media sosial, dan tombol WhatsApp aktif.

FE-08 | Galeri, Tech Log & FAQ | Prioritas: Tahap 2 (P2)
- Grid foto kegiatan, sematan video YouTube, catatan progres riset singkat, dan daftar pertanyaan umum (FAQ).

CMS-01 | Pemisahan Hak Akses MSM | Prioritas: MVP (P1)
- Akun Media, Sponsorship, dan Management dipisah sesuai tugasnya agar aman dan tidak mengganggu pengaturan sistem.

CMS-02 | Pembaruan Otomatis | Prioritas: MVP (P1)
- Setiap konten yang diterbitkan di dashboard otomatis memperbarui tampilan website publik.

========================================================
4. DAFTAR HALAMAN & NAVIGASI YANG DIUSULKAN
========================================================
Menu Header (maks. 5 menu utama + 1 tombol aksi):
- Logo Artha Faste
- Tentang (sub-menu: Profil & Makna Logo, Departemen, Struktur, Dosen Pembimbing)
- Riset (Purwarupa Gen-1 & progres)
- Berita
- Pencapaian
- Sponsor
- Tombol Aksi Utama: "Gabung" saat Oprec buka, otomatis berganti "Kontak" saat Oprec tutup.

Halaman Pendukung:
- Halaman Oprec & FAQ (aktif saat periode rekrutmen)
- Halaman Galeri & Video (Tahap 2)
- Halaman Kontak & Alamat Workshop
- Halaman 404 (saat link salah/tidak ditemukan)

Footer:
- Ringkasan tim, tautan cepat, alamat workshop, kontak WA/email, ikon media sosial (Instagram, LinkedIn, YouTube, GitHub), kredit "FASTE UIN Suska Riau".

========================================================
5. PEMBAGIAN PERAN & KEBIJAKAN OPERASIONAL
========================================================
Pembagian Peran:
- Programming & Navigation: Menyiapkan server, database, tampilan website, keamanan, backup mingguan, serta mengawal update teknis Purwarupa Gen-1.
- MSM - Media: Mengelola berita, pencapaian lomba, galeri dokumentasi, dan makna logo.
- MSM - Sponsorship: Mengelola logo mitra/sponsor, tautan PDF Proposal & Media Kit, serta kontak kemitraan.
- MSM - Management: Mengelola data periode, departemen, pengurus, dosen pembimbing, jadwal/status Oprec, pengumuman, FAQ, dan ikut memperbarui progres kapal Gen-1 bersama divisi teknis.

Aturan Hemat Biaya & Keamanan Bersama:
- Tampilan wajib nyaman dibuka di HP (mayoritas pengunjung datang dari bio Instagram & WhatsApp).
- Ukuran foto unggahan dibatasi (ideal di bawah 1-2 MB) agar ruang server tetap lega.
- Video kegiatan wajib diunggah ke YouTube lalu disematkan ke web (bukan upload video langsung ke server).
- File Proposal Sponsorship & Media Kit wajib ditaruh di Google Drive resmi (akses view-only), di website hanya menyimpan link.
- Karena VPS saat ini aset pribadi, tim wajib menyimpan backup mingguan database dan foto ke Google Drive resmi Artha Faste agar aman saat serah terima kepengurusan.

========================================================
6. ROADMAP EKSEKUSI (14 HARI KERJA)
========================================================
Fase 1 - Persiapan Server & Dashboard Konten (Hari 1-2)
- Menyiapkan server VPS, dashboard CMS, keamanan HTTPS, pembagian akun MSM, serta mengisi 1-2 data contoh.

Fase 2 - Fondasi Tampilan Website (Hari 3-5)
- Membangun kerangka desain, navigasi header/footer, halaman Beranda, serta halaman Tentang & Makna Logo.

Fase 3 - Halaman Inti & Fitur Dinamis (Hari 6-10)
- Membangun halaman Purwarupa Gen-1 (galeri render 3D, spesifikasi, progress tracker), Departemen, Struktur (filter periode), Dosen, Berita + detail, Pencapaian + detail, Sponsor, Oprec, dan Kontak.

Fase 4 - Pengujian, Pelatihan MSM & Rilis (Hari 11-14)
- Publikasi website ke domain/subdomain, aktivasi pembaruan otomatis, uji coba input konten bersama perwakilan MSM, pengecekan tampilan di HP dan pratinjau WhatsApp, serta aktivasi backup mingguan.
