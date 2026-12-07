# Website Presentasi Sidang PKL — Abdul Ghani Putra Permana

Website presentasi interaktif (HTML, CSS, Vanilla JS) berorientasi visual untuk Sidang Praktik Kerja Lapangan (PKL) SMK MedikaCom Bandung jurusan Teknik Komputer dan Jaringan (TKJ) di **Nenet Computer Bandung** (20 Juli – 20 November 2026).

## Struktur Folder

- `index.html` — Struktur **15 slide** visual-first dengan kanvas interaktif 3D PBR (*semi-realistic*), simulator, skema interaktif, galeri foto 3D, dan modal pustaka/jurnal.
- `css/tokens.css` — Variabel warna, tipografi, radius, dan timing animasi.
- `css/styles.css` — Tata letak responsif, tema slide terang/gelap, viewport 3D, komponen interaktif, dan aturan aksesibilitas.
- `js/slides.js` — Navigasi slide (WAAPI, keyboard, swipe sentuh, modal daftar slide, cue bicara, laser pointer).
- `js/interactions.js` — Komponen interaktif di seluruh 15 slide, sinkronisasi dua arah dengan objek 3D, dan galeri *lightbox* foto.
- `js/three/` — Mesin visualisasi 3D PBR (`stage.js`, `parts.js`, `materials.js`, `textures.js`, `anim.js`, dan skena 15 slide).
- `js/vendor/` — Pustaka Three.js v0.170.0 tersimpan lokal agar 100% stabil dan berjalan *offline* saat sidang tanpa ketergantungan CDN.
- `img/` — Foto dokumentasi PKL.
- `logo/` — Logo SMK MedikaCom Bandung dan Nenet Computer Bandung.
- `catatan_latihan_sidang.md` — Catatan pribadi latihan tanya jawab (tidak tampil di slide proyektor).

## Pintasan Navigasi & Presenter

- `→` / `PageDown` / `Spasi`: Slide berikutnya
- `←` / `PageUp`: Slide sebelumnya
- `Home` / `End`: Slide awal / slide akhir
- `1`–`4` *(pada Slide 6)*: Pilih langsung Tahap 1 s.d. 4 alur perakitan
- `G`: Buka atau tutup Daftar 15 Slide (*Overview*)
- `N`: Tampilkan atau sembunyikan laci **Cue Bicara** (catatan poin singkat presenter per slide)
- `L`: Aktifkan atau matikan **Laser Pointer** virtual di layar
- `T`: Mulai atau jeda **Timer Sidang 32 Menit** di pojok kiri atas (30 menit sidang + 2 menit cadangan; dengan alarm suara & ucapan berulang saat waktu habis, tombol `Tes` suara, dan tombol `Reset`)
- `Esc`: Tutup modal, *Lightbox* foto, atau laci Cue Bicara
- `+` / `−` *(pada kanvas 3D)*: Perbesar atau perkecil tampilan objek 3D melalui tombol kontrol tanpa *scroll*

## Cara Deploy ke GitHub Pages

1. Buat repositori baru di GitHub (misalnya `sidang-pkl`).
2. Unggah seluruh isi folder ini (`index.html`, `css/`, `js/`, `img/`, `logo/`).
3. Masuk ke **Settings → Pages → Build and deployment**.
4. Pada **Source**, pilih **Deploy from a branch**, pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
5. Setelah beberapa saat, presentasi siap diakses lewat `https://<username>.github.io/<nama-repo>/`.
