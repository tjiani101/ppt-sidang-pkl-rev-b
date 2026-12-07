# Catatan Latihan Tanya Jawab Sidang PKL

Simpan catatan ini untuk latihan pribadi sebelum maju sidang (tidak ditampilkan di slide proyektor agar sesi tanya jawab tetap terlihat natural di depan penguji).

## Pertanyaan Teknis yang Sering Muncul

1. **Mengapa kartu grafis (VGA) dipasang setelah jalur kabel tertata?**
   - Supaya tangan lebih leluasa merapikan kabel daya 24-pin ATX, CPU 4/8-pin, dan front panel tanpa terhalang bodi VGA, serta menjaga sirkulasi udara (*airflow*) di dalam casing tetap lancar.

2. **Mengapa komponen inti (CPU, RAM, NVMe, Cooler) dipasang di luar casing terlebih dahulu?**
   - Meminimalkan risiko kerusakan pin soket prosesor dan mempermudah pemasangan di permukaan datar yang terang sebelum masuk ke ruang sempit di dalam casing.

3. **Mengapa posisi baut *standoff* harus dicek sejajar lubang motherboard?**
   - Agar dudukan motherboard presisi dan mencegah potensi korsleting (*short circuit*) antara jalur solder di belakang PCB motherboard dengan pelat logam casing.

4. **Apa saja yang dicek saat pengujian awal (POST) di BIOS?**
   - Memastikan seluruh kipas berputar normal, tampilan keluar di monitor (*display POST*), serta kapasitas prosesor, konfigurasi dual-channel RAM, dan SSD/HDD terbaca akurat.

5. **Bagaimana cara menjelaskan pentingnya PSU dan SSD NVMe ke pelanggan awam?**
   - Memakai analogi langsung ke pengalaman pakai: SSD NVMe membuat booting dan buka aplikasi jauh lebih cepat dibanding HDD biasa, sedangkan kapasitas daya PSU yang sesuai kebutuhan VGA menjaga kestabilan listrik dan umur komponen.

6. **Apa perbedaan tugas saat di Toko BTM Mall dan di Gudang Cisaranten Kulon?**
   - **Toko BTM Mall:** Konsultasi tatap muka dengan pelanggan, rekomendasi spek sesuai anggaran, dan serah-terima/pengambilan unit.
   - **Gudang Cisaranten Kulon:** Penyimpanan stok komponen baru bergaransi resmi, perakitan unit pesanan online/massal maupun spesifikasi khusus, uji POST, serta pengemasan pengiriman.

7. **Mengapa proyek `@abahicanreal2` terdiri dari 2 PC berbeda (dan kenapa PC karyawan memakai RTX 5060 Ti 16GB)?**
   - **PC Utama (Pribadi):** memakai Ryzen 7 7800X3D, 32GB DDR5 (2×16GB), RTX 5070 12GB, SSD NVMe 1TB Gen 4, 2× HDD 500GB (1TB), PSU Paradox 1000W 80+ Gold, dan casing panoramik hitam **Hyte Y70** agar performa live TikTok sambil gaming tinggi serta tampil estetik di kamera.
   - **PC Karyawan (Editing & Grafis):** memakai Ryzen 5 5600, 32GB DDR4 (2×16GB), SSD NVMe 1TB, HDD 500GB, PSU Paradox 750W 80+ Bronze, dan **RTX 5060 Ti 16GB**. GPU ini sengaja dipilih karena kapasitas **VRAM 16GB** lebih lega dibanding RTX 5070 (12GB) untuk menampung timeline berlapis, efek, dan aset grafis saat editing di Adobe Premiere Pro.

8. **Jika saat uji awal (POST) layar tidak tampil (No Display), langkah pengecekan apa yang dilakukan?**
   - Perhatikan putaran kipas dan lampu debug LED motherboard: jika indikator DRAM menyala, matikan PSU lalu lepas dan pasang ulang modul RAM hingga klik serta pastikan slot dual-channel sesuai; jika CPU/kipas tidak menyala stabil, cek konektor 24-pin ATX dan 4/8-pin EPS CPU; jika masuk BIOS tetapi drive tidak terbaca, periksa dudukan M.2 NVMe atau kabel daya/data SATA.

9. **Apa latar belakang 3 gagasan produk/jasa yang diusulkan di laporan?**
   - **Simulasi Rakit PC Daring:** mempercepat konsultasi konsumen sebelum datang ke toko atau bertanya lewat WhatsApp.
   - **Paket Perawatan Berkala (6–12 bulan):** menjaga suhu unit gaming/editing melalui pembersihan debu, *re-pasting*, perapian kabel, dan cek kesehatan SSD.
   - **QC Checklist Digital QR Code:** memudahkan pelacakan riwayat perakitan, teknisi, hasil uji POST/suhu, serta klaim garansi resmi.

10. **Mengapa jam kerja menjadi sorotan evaluasi di laporan?**
    - Masuk pukul 09.30 WIB dan rata-rata pulang pukul 19.00–20.00 WIB (bahkan mendekati 22.00 WIB saat pesanan padat) membuat durasi kerja mencapai 9,5 hingga lebih dari 12 jam/hari. Saran penyesuaian ke sekitar 8 jam atau pembagian *shift* bertujuan menjaga ketelitian dan kesehatan peserta PKL.

## Pintasan Presentasi Saat Sidang
- `→` / `←` / `Spasi`: Pindah slide
- `G`: Lompat cepat lewat peta 15 slide
- `N`: Buka/tutup laci **Cue Bicara** di pojok kanan bawah (matikan sebelum tampil di proyektor bila ingin layar bersih)
- `L`: Aktifkan **Laser Pointer** virtual untuk menunjuk bagian diagram
- `1`–`4` *(di Slide 6)*: Lompat langsung antar Tahap 1–4 perakitan
