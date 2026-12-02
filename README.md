# Latihan CAT Pendamping Desa (TPP 2027)

Latihan ujian untuk belajar bersama teman-teman. **Bukan aplikasi resmi pemerintah.**
Halaman soal dibuat oleh **ITONG Go_nDESO**; di sini ditambah penyimpanan nilai dan papan nilai dengan Cloud Firestore.

Situs: https://muzadidil.github.io/GITHUBPAGES_latihan_pendamping_desa_firestore/

## Mengaktifkan penyimpanan

1. Buka https://console.firebase.google.com lalu buat project (Google Analytics tidak perlu).
2. Menu **Firestore Database** > **Create database**, lokasi `asia-southeast2` (Jakarta), mode **production**.
3. Tab **Rules**: ganti seluruh isinya dengan isi `firestore.rules`, lalu **Publish**.
4. **Project settings** > **Your apps** > ikon Web `</>` > daftarkan aplikasi.
5. Salin nilai `apiKey`, `authDomain`, `projectId`, `appId` ke `firebase-config.js`.
6. Simpan perubahan: `git commit -am "Isi konfigurasi Firebase"` lalu `git push`.

Selama `firebase-config.js` masih kosong, latihan tetap bisa dipakai, hanya tanpa papan nilai.

## Menambah soal

Soal ada di `index.html`, di dalam `const Q=[ ... ]`. Satu baris per soal:

```js
["PDT","Kategori","Teks soal","Opsi A|Opsi B|Opsi C|Opsi D|Opsi E",0],
```

- Huruf pertama menandai jenjang: `P` = PLD, `D` = PD, `T` = TAPM. `PDT` berarti untuk semuanya.
- Angka terakhir adalah posisi jawaban benar: `0` = A, `1` = B, dan seterusnya.

## Hal yang perlu diketahui

- Tidak ada login. Siapa pun yang tahu alamat situs bisa mengirim nilai dan melihat papan nilai, jadi pakai nama panggilan.
- Kunci jawaban ada di dalam halaman, sehingga nilai hanya untuk latihan, bukan penilaian resmi.
- Data tidak bisa diubah atau dihapus dari situs. Untuk menghapus, lewat Firebase Console, koleksi `hasil`.
