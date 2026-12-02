# Latihan CAT Pendamping Desa (TPP 2027)

Latihan ujian untuk belajar bersama teman-teman. **Bukan aplikasi resmi pemerintah.**
Dibuat oleh **Muzadidil Fuad**. Nilai disimpan dan ditampilkan di papan nilai dengan Cloud Firestore.

Situs: https://muzadidil.github.io/GITHUBPAGES_latihan_pendamping_desa_firestore/

## Format latihan

- 100 soal, 90 menit, sesuai *Petunjuk dan Tata Cara Peserta Seleksi TPP TA 2027*.
- Diambil acak: Kemampuan Akademik 20, Wawasan Kebangsaan 20, Teknis Pendampingan 60. Pembagian ini perkiraan; panitia tidak mengumumkannya.
- Urutan pilihan jawaban diacak setiap ujian.

## Database

Firebase project `latihan-pendamping-desa`, Firestore di `asia-southeast2` (Jakarta), koleksi `hasil`.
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

## Sumber soal teknis

UU 6/2014 dan UU 3/2024; PP 16/2026; PP 11/2021; Permendesa PDT 3/2025; Kepmendesa PDT 294/2025; Permendesa PDT 16/2025; dan pengetahuan umum. Soal disusun untuk latihan dan belum ditinjau ahli: bila ada kunci yang meragukan, cek naskah aslinya.

## Hal yang perlu diketahui

- Tidak ada login. Siapa pun yang tahu alamat situs bisa mengirim nilai dan melihat papan nilai, jadi pakai nama panggilan.
- Kunci jawaban ada di dalam halaman, sehingga nilai hanya untuk latihan, bukan penilaian resmi.
- Data tidak bisa diubah atau dihapus dari situs. Untuk menghapus, lewat Firebase Console, koleksi `hasil`.
