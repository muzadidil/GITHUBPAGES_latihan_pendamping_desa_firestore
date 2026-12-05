# Try Out Pendamping Desa (CAT TPP 2027)

Latihan ujian untuk belajar bersama teman-teman. **Bukan aplikasi resmi pemerintah.**
Dibuat oleh **Muzadidil Fuad**.

Situs: https://muzadidil.github.io/GITHUBPAGES_latihan_pendamping_desa_firestore/

## Cara kerja

1. Halaman pertama adalah **peringkat** per jenjang (PLD, PD, TAPM Kabupaten): nilai terbaik tiap peserta. Ketuk nama untuk melihat riwayatnya.
2. **Mulai Try Out**: pilih jenjang, lalu pilih nama dari daftar (nama otomatis tersaring sesuai jenjang).
3. Ujian **200 soal, 60 menit**. Setiap sesi soal diambil acak dari bank soal jenjang itu (Kemampuan Akademik 40, Wawasan Kebangsaan 40, Teknis Pendampingan 120), lalu urutan soal dan urutan pilihan jawabannya diacak. Soal yang belum pernah dilihat di perangkat itu didahulukan.
4. Setiap jawaban **langsung dikoreksi**: benar ditandai hijau; jika salah, jawaban yang benar ditampilkan. Jawaban tidak bisa diubah.
5. Hasil berisi nilai, nilai per materi, kategori yang perlu dipelajari, dan pembahasan.

Sesi tersimpan di perangkat: jika halaman tertutup, ujian bisa dilanjutkan selama waktunya belum habis. Jika waktunya habis saat halaman tertutup, nilainya disimpan saat situs dibuka lagi.

## Daftar peserta

Ada di `peserta.js`, dibuat dari `Data Oke.xlsx` (berkas Excel tidak diunggah ke GitHub; yang diambil hanya nama dan jenjang).

```js
["05", "Muzadidil Fuad", "P"],
```

- Jenjang: `P` = PLD, `D` = PD, `T` = TAPM Kabupaten.
- **Jangan mengubah id** (angka di depan): nilai di database tersimpan dengan id itu.
- Menambah orang: tambahkan baris dengan id berikutnya (`"39"`, `"40"`, …).

## Database (Firebase)

Project `latihan-pendamping-desa`, Firestore di `asia-southeast2` (Jakarta).

- `hasil/{id}`: satu dokumen per ujian (nama, jenjang, nilai, benar/salah/kosong, durasi, nilai per kategori).
- `peringkat/{id peserta}`: nilai terbaik, jumlah percobaan, dan nilai terakhir.

Keduanya ditulis bersama dalam satu transaksi. `firestore.rules` menolak data yang tidak konsisten (misalnya nilai yang tidak sesuai jumlah benar, atau nilai terbaik yang diganti dengan nilai lebih rendah), dan tidak ada yang bisa mengubah atau menghapus data dari situs. Tidak ada login, jadi ini cukup untuk latihan bersama, bukan untuk penilaian resmi.

Menghapus nilai (misalnya data uji): lewat Firebase Console, hapus dokumen di `hasil` dan `peringkat/{id}`.

Setelah mengubah `firestore.rules`: `firebase deploy --only firestore:rules --project latihan-pendamping-desa`.

## Menambah atau membetulkan soal

Soal ada di folder `soal/`. Satu baris per soal:

```js
["PDT","Kategori","Teks soal","Jawaban benar|Pengecoh|Pengecoh|Pengecoh|Pengecoh"],
```

- **Pilihan pertama selalu jawaban benar.** Aplikasi yang mengacak posisinya.
- Jangan memakai pilihan seperti "semua benar" atau "A dan B benar", karena urutannya diacak.
- Huruf pertama menandai jenjang: `P` = PLD, `D` = PD, `T` = TAPM. `PDT` berarti untuk semuanya.
- Kategori berawalan `TKA ` atau `TWK ` masuk materi tersebut; selain itu masuk Teknis Pendampingan.
- Jangan lebih dari 30 kategori (dibatasi `firestore.rules`).
- Setelah mengubah soal, naikkan angka `?v=` pada `index.html` agar perangkat teman memuat versi baru.

## Splash screen dan warna

Logo animasi Laskar Bima Sakti tampil sekali setiap situs dibuka di tab baru (sekitar 3,5 detik; ketuk untuk melewati). Tidak tampil saat halaman dimuat ulang atau saat melanjutkan ujian. Sumbernya `splash_screen_laskar_bima_sakti.html`; SVG-nya ada di awal `index.html` dan gayanya di bagian akhir `style.css`.

Warna situs mengikuti logo: kuning `#fcbc0a`, merah `#ed1c24`, biru `#168bd2`, hijau `#159b42`. Untuk teks dan tombol bertulisan putih dipakai rona yang sama tetapi sedikit lebih gelap (`--pri`, `--btn`, `--ok`, `--bad` di `style.css`) supaya kontrasnya minimal 4,5:1.

## Gambar

`gambar.jpg` (1200×675) dipakai untuk banner dan pratinjau saat tautan dibagikan; `ikon-*.png` untuk ikon situs. Keduanya dibuat dari `gambar.png` (tidak diunggah karena 2 MB). WhatsApp dan Facebook menyimpan pratinjau lama beberapa waktu; untuk Facebook bisa disegarkan lewat Sharing Debugger.

## Sumber soal teknis

UU 6/2014 dan UU 3/2024; PP 16/2026; PP 11/2021; Permendesa PDT 3/2025; Kepmendesa PDT 294/2025; Permendesa PDT 16/2025; dan pengetahuan umum. Soal disusun untuk latihan dan belum ditinjau ahli: bila ada kunci yang meragukan, cek naskah aslinya.

## Soal bergaya tes tulis PLD/PD (`soal/desa-6.js`)

104 soal teknis tambahan (65 untuk PLD, 100 untuk PD, 104 untuk TAPM) dengan gaya tes tulis PLD/PD tahun-tahun sebelumnya: pengertian, hak dan kewajiban, batas waktu, serta kasus pendampingan.

- **Bukan salinan soal ujian resmi.** Soal ditulis ulang dari UU 6/2014 (diubah UU 3/2024), PP 43/2014, Permendagri 20/2018 (keuangan Desa), Permendagri 1/2016 (aset Desa), dan prinsip pendampingan. Kumpulan soal PLD 2021–2023 yang beredar di internet tidak dipakai karena kuncinya tidak bisa diperiksa, dan sebagian sudah usang (misalnya masa jabatan Kepala Desa 6 tahun; sekarang 8 tahun menurut UU 3/2024).
- Memakai kategori yang sudah ada, jadi jumlah kategori tidak bertambah (batas `firestore.rules` 30).
- Soal yang belum pernah dilihat di perangkat didahulukan, jadi soal ini akan muncul lebih dulu di ujian berikutnya.
- Soal yang bertumpu pada pasal dan batas waktu (hari, bulan, jumlah masa jabatan) sebaiknya dicocokkan dengan naskah terbaru sebelum dijadikan pegangan.
