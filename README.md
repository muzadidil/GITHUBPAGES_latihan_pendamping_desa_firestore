# Try Out Pendamping Desa (CAT TPP 2027)

Latihan ujian untuk belajar bersama teman-teman. **Bukan aplikasi resmi pemerintah.**
Dibuat oleh **Muzadidil Fuad**.

Situs: https://muzadidil.github.io/GITHUBPAGES_latihan_pendamping_desa_firestore/

## Cara kerja

1. Halaman pertama adalah **peringkat** per jenjang (PLD, PD, TAPM Kabupaten): nilai terbaik tiap peserta. Ketuk nama untuk melihat riwayatnya.
2. **Mulai Try Out**: pilih jenjang, lalu pilih nama dari daftar (nama otomatis tersaring sesuai jenjang).
3. Ujian **200 soal, 60 menit** (Kemampuan Akademik 40, Wawasan Kebangsaan 40, Teknis Pendampingan 120). Bank soal tiap jenjang tepat 200 soal dengan komposisi yang sama, jadi setiap ujian memuat seluruh soal jenjang itu; yang diacak adalah urutan soal dan urutan pilihan jawabannya.
4. Setiap jawaban **langsung dikoreksi**: benar ditandai hijau; jika salah, jawaban yang benar ditampilkan beserta pembahasan singkatnya (bila ada). Jawaban tidak bisa diubah.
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
["P","Kategori","Teks soal","Jawaban benar|Pengecoh|Pengecoh|Pengecoh","Pembahasan singkat (boleh dikosongkan)"],
```

- **Pilihan pertama selalu jawaban benar.** Aplikasi yang mengacak posisinya. Soal memakai 4 pilihan.
- **Kalimat soal harus unik di seluruh bank**, termasuk antar-jenjang. Aplikasi memakai kalimat soal sebagai id; dua soal berkalimat sama saling menimpa.
- Jangan memakai pilihan seperti "semua benar" atau "A dan B benar", karena urutannya diacak.
- Huruf pertama menandai jenjang: `P` = PLD, `D` = PD, `T` = TAPM. `DT` berarti dipakai PD dan TAPM sekaligus (satu baris saja, jangan disalin ke dua berkas).
- Kategori berawalan `TKA ` atau `TWK ` masuk materi tersebut; selain itu masuk Teknis Pendampingan.
- Jangan lebih dari 30 kategori (dibatasi `firestore.rules`).
- Setelah mengubah soal, naikkan angka `?v=` pada `index.html` agar perangkat teman memuat versi baru.

## Splash screen dan warna

Logo animasi Laskar Bima Sakti tampil sekali setiap situs dibuka di tab baru (sekitar 3,5 detik; ketuk untuk melewati). Tidak tampil saat halaman dimuat ulang atau saat melanjutkan ujian. Sumbernya `splash_screen_laskar_bima_sakti.html`; SVG-nya ada di awal `index.html` dan gayanya di bagian akhir `style.css`.

Warna situs mengikuti logo: kuning `#fcbc0a`, merah `#ed1c24`, biru `#168bd2`, hijau `#159b42`. Untuk teks dan tombol bertulisan putih dipakai rona yang sama tetapi sedikit lebih gelap (`--pri`, `--btn`, `--ok`, `--bad` di `style.css`) supaya kontrasnya minimal 4,5:1.

## Gambar

`gambar.jpg` (1200×675) dipakai untuk banner dan pratinjau saat tautan dibagikan; `ikon-*.png` untuk ikon situs. Keduanya dibuat dari `gambar.png` (tidak diunggah karena 2 MB). WhatsApp dan Facebook menyimpan pratinjau lama beberapa waktu; untuk Facebook bisa disegarkan lewat Sharing Debugger.

## Isi bank soal

Tiap jenjang punya **200 soal** (40 TKA, 40 TWK, 120 teknis). Soal kiriman pengguna dan soal tambahan dipisah berkasnya:

| Jenjang | Soal kiriman pengguna | Soal tambahan (sulit sekali) | Total |
| --- | --- | --- | --- |
| PLD | `soal/pld.js` (100: 30 TKA, 25 TWK, 45 teknis) | `soal/pld-sulit.js` (100: 10, 15, 75) | 200 |
| PD | `soal/bersama-pd-tapm.js` (50) + `soal/pd.js` (50): 30 TKA, 20 TWK, 50 teknis | `soal/pd-sulit.js` (100: 10, 20, 70) | 200 |
| TAPM Kabupaten | `soal/bersama-pd-tapm.js` (50) + `soal/tapm.js` (50): 30 TKA, 20 TWK, 50 teknis | `soal/tapm-sulit.js` (100: 10, 20, 70) | 200 |

- **50 soal kiriman pengguna sama persis untuk PD dan TAPM** (`bersama-pd-tapm.js`: 30 soal TKA dan 20 soal TWK). Soal tambahan ("sulit") berbeda untuk setiap jenjang dan tidak ada yang kembar antar-jenjang.
- Soal kiriman pengguna berasal dari tiga berkas CAT (PLD, PD, TAPM Kabupaten), masing-masing 100 soal. Tiga kunci jawaban yang keliru diperbaiki saat dikonversi: `3x + 7 = 28` (x = 7), hari Senin + 17 hari (Kamis), dan 12 orang selesai 10 hari bila ditambah menjadi 15 orang (8 hari). Beberapa kategori yang salah letak juga dibetulkan; kalimat enam soal PLD diubah sedikit agar tidak kembar dengan soal PD/TAPM.
- Soal tambahan ditulis sendiri untuk latihan, **bukan salinan soal ujian resmi**, dengan jenis pertanyaan yang sama seperti contoh (hitungan, logika, verbal, Pancasila, UUD dan hukum, NKRI dan sejarah, serta kasus pendampingan). Hitungan dan teka-teki logikanya sudah dicek dengan skrip; isi hukum dan kebijakan belum ditinjau ahli.
- Dasar hukum yang dipakai: UU 6/2014 sebagaimana diubah UU 3/2024, PP 43/2014, Permendagri 20/2018 (keuangan Desa), Permendagri 1/2016 (aset Desa), PP 11/2021 (BUM Desa), UU 12/2011, UU 27/2022 (pelindungan data pribadi), UU 14/2008 (keterbukaan informasi), UU 12/2022 (TPKS), dan lainnya. **Batas waktu, besaran, dan nomor pasal sebaiknya dicocokkan dengan naskah terbaru sebelum dijadikan pegangan.**
- Bank lama (soal TKA, TWK, dan teknis `desa-1` sampai `desa-6`) sudah dihapus. Masih ada di riwayat git, misalnya pada commit `f892a2a`.
- Memakai 16 kategori (batas `firestore.rules` 30).
