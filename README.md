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

## Gambar

`gambar.jpg` (1200×675) dipakai untuk banner dan pratinjau saat tautan dibagikan; `ikon-*.png` untuk ikon situs. Keduanya dibuat dari `gambar.png` (tidak diunggah karena 2 MB). WhatsApp dan Facebook menyimpan pratinjau lama beberapa waktu; untuk Facebook bisa disegarkan lewat Sharing Debugger.

## Sumber soal teknis

UU 6/2014 dan UU 3/2024; PP 16/2026; PP 11/2021; Permendesa PDT 3/2025; Kepmendesa PDT 294/2025; Permendesa PDT 16/2025; dan pengetahuan umum. Soal disusun untuk latihan dan belum ditinjau ahli: bila ada kunci yang meragukan, cek naskah aslinya.
