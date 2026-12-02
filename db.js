// Penyimpanan hasil try out dan papan nilai (Cloud Firestore).
import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/13.4.0/";
const ANTREAN = "cat-tpp-2027-antrean";
const $ = (s) => document.querySelector(s);
const aktif = Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);

let koneksi = null;
function firestore() {
  koneksi ??= Promise.all([
    import(SDK + "firebase-app.js"),
    import(SDK + "firebase-firestore-lite.js"),
  ])
    .then(([app, lib]) => ({ ...lib, db: lib.getFirestore(app.initializeApp(firebaseConfig)) }))
    .catch((e) => {
      koneksi = null;
      throw e;
    });
  return koneksi;
}

function antrean() {
  try {
    return JSON.parse(localStorage.getItem(ANTREAN)) || [];
  } catch {
    return [];
  }
}

function hapus(id) {
  try {
    localStorage.setItem(ANTREAN, JSON.stringify(antrean().filter((r) => r.id !== id)));
  } catch {}
}

async function proses() {
  const daftar = antrean();
  if (!daftar.length) return;
  const f = await firestore();
  for (const { id, ...data } of daftar) {
    const ref = f.doc(f.db, "hasil", id);
    try {
      await f.setDoc(ref, { ...data, at: f.serverTimestamp() });
      hapus(id);
    } catch (e) {
      // Menulis ulang dokumen yang sudah ada ditolak aturan; kalau sudah tersimpan, buang dari antrean.
      const sudahAda = await f.getDoc(ref).then((d) => d.exists(), () => false);
      if (sudahAda) hapus(id);
      else console.warn("Hasil belum terkirim:", e);
    }
  }
}

// Pengiriman dijalankan berurutan supaya tidak saling tumpang tindih.
let rantai = Promise.resolve();
function kirim() {
  rantai = rantai.then(proses).catch((e) => console.warn("Gagal mengirim:", e));
  return rantai;
}

function baris(isi, tag = "td") {
  const tr = document.createElement("tr");
  for (const nilai of isi) {
    const sel = document.createElement(tag);
    sel.textContent = nilai; // textContent: nama dari server tidak pernah dibaca sebagai HTML
    tr.append(sel);
  }
  return tr;
}

let urutanMuat = 0;
async function papan() {
  const nomor = ++urutanMuat;
  const input = $("input[name=lv]:checked");
  const jenjang = input.value;
  $("#bl").textContent = input.parentElement.querySelector("b").textContent;
  $("#bt").replaceChildren();
  $("#bm").textContent = "Memuat…";
  try {
    const f = await firestore();
    const snap = await f.getDocs(
      f.query(f.collection(f.db, "hasil"), f.orderBy("at", "desc"), f.limit(300)),
    );
    if (nomor !== urutanMuat) return;

    const terbaik = new Map();
    snap.forEach((d) => {
      const r = d.data();
      if (r.jenjang !== jenjang) return;
      const kunci = r.nama.trim().toLowerCase();
      const lama = terbaik.get(kunci);
      const percobaan = (lama?.percobaan ?? 0) + 1;
      const lebihBaik =
        !lama || r.skor > lama.skor || (r.skor === lama.skor && r.durasi < lama.durasi);
      terbaik.set(kunci, { ...(lebihBaik ? r : lama), percobaan });
    });

    const urut = [...terbaik.values()].sort((a, b) => b.skor - a.skor || a.durasi - b.durasi);
    if (!urut.length) {
      $("#bm").textContent = "Belum ada hasil untuk jenjang ini.";
      return;
    }
    $("#bt").replaceChildren(
      baris(["#", "Nama", "Nilai", "Benar", "Kali"], "th"),
      ...urut.map((r, i) => baris([i + 1, r.nama, r.skor, `${r.benar}/${r.total}`, r.percobaan])),
    );
    $("#bm").textContent = "Nilai terbaik tiap nama, dari 300 hasil terbaru.";
  } catch (e) {
    console.warn("Papan nilai gagal dimuat:", e);
    if (nomor === urutanMuat) $("#bm").textContent = "Papan nilai belum bisa dimuat. Cek koneksi internet.";
  }
}

document.addEventListener("tryout:selesai", async ({ detail: id }) => {
  const status = $("#rsave");
  if (!aktif) {
    status.textContent = "Penyimpanan online belum diaktifkan. Hasil disimpan sementara di perangkat ini.";
    return;
  }
  status.textContent = "Menyimpan nilai…";
  await kirim();
  status.textContent = antrean().some((r) => r.id === id)
    ? "Nilai belum terkirim. Akan dicoba lagi saat internet tersambung atau situs dibuka kembali."
    : "Nilai tersimpan di papan nilai.";
});

if (aktif) {
  $("#board").hidden = false;
  $("#br").addEventListener("click", () => kirim().then(papan));
  $("#ag").addEventListener("click", papan);
  document.querySelectorAll("input[name=lv]").forEach((el) => el.addEventListener("change", papan));
  window.addEventListener("online", kirim);
  kirim().then(papan);
}
