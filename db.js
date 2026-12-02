// Penyimpanan di Cloud Firestore.
// - hasil/{id}       : satu dokumen per ujian (tidak bisa diubah atau dihapus).
// - peringkat/{pid}  : nilai terbaik tiap peserta; id = id di peserta.js.
// Keduanya ditulis bersama dalam satu transaksi; aturannya di firestore.rules.
import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/13.4.0/";
const ANTREAN = "tpp27-antrean";
export const aktif = Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);

let koneksi = null;
function firestore() {
  koneksi ??= Promise.all([
    import(SDK + "firebase-app.js"),
    import(SDK + "firebase-firestore-lite.js"),
  ])
    .then(([app, lib]) => {
      const db = lib.getFirestore(app.initializeApp(firebaseConfig));
      return { ...lib, db };
    })
    .catch((e) => {
      koneksi = null;
      throw e;
    });
  return koneksi;
}

// Urutan peringkat: proporsi benar lebih tinggi, lalu waktu lebih singkat.
export function lebihBaik(a, b) {
  const x = a.benar * b.total, y = b.benar * a.total;
  return x > y || (x === y && a.durasi < b.durasi);
}

// Hasil masuk antrean di perangkat dulu, supaya tidak hilang saat internet putus.
function bacaAntrean() {
  try {
    return JSON.parse(localStorage.getItem(ANTREAN)) || [];
  } catch {
    return [];
  }
}
function tulisAntrean(daftar) {
  try {
    localStorage.setItem(ANTREAN, JSON.stringify(daftar));
  } catch {}
}
export function antrekan(r) {
  tulisAntrean([...bacaAntrean().filter((x) => x.id !== r.id), { ...r, ditolak: 0 }].slice(-20));
}
export const masihAntre = (id) => bacaAntrean().some((x) => x.id === id);
export const jumlahAntrean = () => bacaAntrean().length;

async function kirimSatu(f, r) {
  const { id, ditolak, ...data } = r;
  const refHasil = f.doc(f.db, "hasil", id);
  const refPeringkat = f.doc(f.db, "peringkat", data.pid);
  await f.runTransaction(f.db, async (tx) => {
    if ((await tx.get(refHasil)).exists()) return; // sudah pernah terkirim
    const snap = await tx.get(refPeringkat);
    const lama = snap.exists() && snap.data().jenjang === data.jenjang ? snap.data() : null;
    const terbaik = !lama || lebihBaik(data, lama) ? data : lama;
    tx.set(refHasil, { ...data, at: f.serverTimestamp() });
    tx.set(refPeringkat, {
      nama: data.nama,
      jenjang: data.jenjang,
      percobaan: (lama?.percobaan ?? 0) + 1,
      skor: terbaik.skor,
      benar: terbaik.benar,
      total: terbaik.total,
      durasi: terbaik.durasi,
      terakhir: data.skor,
      hasil: id,
      at: f.serverTimestamp(),
    });
  });
}

let rantai = Promise.resolve();
export function kirimAntrean() {
  rantai = rantai
    .then(async () => {
      const daftar = bacaAntrean();
      if (!aktif || !daftar.length) return;
      const f = await firestore();
      for (const r of daftar) {
        try {
          await kirimSatu(f, r);
          tulisAntrean(bacaAntrean().filter((x) => x.id !== r.id));
        } catch (e) {
          console.warn("Hasil belum terkirim:", e);
          if (e?.code !== "permission-denied") break; // jaringan: coba lagi nanti
          // Ditolak aturan berkali-kali berarti datanya rusak; buang agar tidak macet.
          tulisAntrean(bacaAntrean().flatMap((x) => (x.id !== r.id ? [x] : x.ditolak >= 2 ? [] : [{ ...x, ditolak: x.ditolak + 1 }])));
        }
      }
    })
    .catch((e) => console.warn("Gagal mengirim:", e));
  return rantai;
}

const milidetik = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : 0);

export async function ambilPeringkat() {
  const f = await firestore();
  const snap = await f.getDocs(f.query(f.collection(f.db, "peringkat"), f.limit(200)));
  return snap.docs.map((d) => ({ ...d.data(), pid: d.id, at: milidetik(d.data().at) }));
}

export async function ambilRiwayat(pid) {
  const f = await firestore();
  const snap = await f.getDocs(f.query(f.collection(f.db, "hasil"), f.where("pid", "==", pid), f.limit(100)));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id, at: milidetik(d.data().at) })).sort((a, b) => b.at - a.at);
}
