// Try out CAT TPP 2027: peringkat, pilih peserta, ujian dengan koreksi langsung, dan hasil.
import { aktif, antrekan, kirimAntrean, masihAntre, jumlahAntrean, ambilPeringkat, ambilRiwayat, lebihBaik } from "./db.js?v=3";

const MENIT = 60;
const KOMPOSISI = { TKA: 40, TWK: 40, TEK: 120 };
const JUMLAH = Object.values(KOMPOSISI).reduce((a, b) => a + b, 0);
const LV = { P: "Pendamping Lokal Desa (PLD)", D: "Pendamping Desa (PD)", T: "TAPM Kabupaten" };
const SINGKAT = { P: "PLD", D: "PD", T: "TAPM Kabupaten" };
const MATERI = { TKA: "Kemampuan Akademik", TWK: "Wawasan Kebangsaan", TEK: "Teknis Pendampingan" };
const KUNCI = { sesi: "tpp27-sesi", hasil: "tpp27-hasil", lihat: "tpp27-terlihat", pilih: "tpp27-pilih", auto: "tpp27-auto", tab: "tpp27-tab", cache: "tpp27-peringkat" };
const HURUF = "ABCDE";
const LAYAR = ["peringkat", "mulai", "ujian", "hasil"];

// ---------- alat bantu ----------
const $ = (s) => document.querySelector(s);
function h(tag, props, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) if (a != null && a !== false) e.append(a);
  return e;
}
const baca = (k, awal = null) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? awal;
  } catch {
    return awal;
  }
};
const simpan = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const buang = (k) => {
  try {
    localStorage.removeItem(k);
  } catch {}
};
function acak(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function sidik(teks) {
  let x = 0x811c9dc5;
  for (let i = 0; i < teks.length; i++) x = Math.imul(x ^ teks.charCodeAt(i), 0x01000193);
  return (x >>> 0).toString(36);
}
const pad = (n) => String(n).padStart(2, "0");
const komponen = (q) => (q[1].startsWith("TKA ") ? "TKA" : q[1].startsWith("TWK ") ? "TWK" : "TEK");
const nilai = (benar, total) => (total ? Math.round((benar * 100) / total) : 0);
const durasiTeks = (s) => `${Math.floor(s / 60)} menit ${pad(s % 60)} detik`;
const tanggal = (ms) => (ms ? new Date(ms).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "baru saja");
const urutNama = (a, b) => a.nama.localeCompare(b.nama, "id");

// ---------- data ----------
const SOAL = new Map(); // id soal (sidik teks) -> [jenjang, kategori, soal, "benar|pengecoh|...", pembahasan (opsional)]
for (const q of window.SOAL || []) SOAL.set(sidik(q[2]), q);
const PESERTA = (window.PESERTA || []).map(([id, nama, l]) => ({ id, nama, l }));
const PESERTA_ID = new Map(PESERTA.map((p) => [p.id, p]));

let S = baca(KUNCI.sesi); // sesi ujian yang sedang berjalan
let peringkat = baca(KUNCI.cache); // { waktu, data } terakhir dari server
let pilihan = baca(KUNCI.pilih, {}); // { l, pid } terakhir di perangkat ini
let tab = baca(KUNCI.tab) || pilihan.l || "P";
let detak = null;
let lanjutOtomatis = null;
const terbuka = new Set(); // id peserta yang riwayatnya sedang dibuka
const riwayatTersimpan = new Map();
let aksiKonfirmasi = null;

const sesiAktif = () => Boolean(S && S.akhir > Date.now());
const simpanSesi = () => simpan(KUNCI.sesi, S);

// ---------- navigasi (pakai #hash supaya tombol kembali di HP bekerja) ----------
function pergi(layar, ganti = false) {
  if (ganti) {
    history.replaceState(null, "", "#" + layar);
    tampilkan();
  } else if (location.hash === "#" + layar) tampilkan();
  else location.hash = layar;
}

function tampilkan() {
  if (S && !sesiAktif()) return selesai(true); // waktu habis saat situs ditutup
  let layar = location.hash.slice(1) || "peringkat";
  if (!LAYAR.includes(layar)) layar = "peringkat";
  if (layar === "ujian" && !S) layar = "mulai";
  if (layar === "hasil" && !baca(KUNCI.hasil)) layar = "peringkat";
  if (location.hash && location.hash.slice(1) !== layar) history.replaceState(null, "", "#" + layar);
  for (const id of LAYAR) $("#" + id).hidden = id !== layar;
  document.body.dataset.layar = layar;
  if (layar !== "ujian") {
    clearInterval(detak);
    clearTimeout(lanjutOtomatis);
  }
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  window.scrollTo(0, 0);
  ({ peringkat: bukaPeringkat, mulai: bukaMulai, ujian: bukaUjian, hasil: bukaHasil })[layar]();
}

// ---------- peringkat ----------
function susunPeringkat(data, l) {
  const peta = new Map((data || []).filter((d) => Number.isInteger(d.benar) && d.total > 0).map((d) => [d.pid, d]));
  const orang = PESERTA.filter((p) => p.l === l).map((p) => ({ ...p, d: peta.get(p.id) }));
  const sudah = orang.filter((o) => o.d).sort((a, b) => (lebihBaik(a.d, b.d) ? -1 : lebihBaik(b.d, a.d) ? 1 : urutNama(a, b)));
  sudah.forEach((o, i) => (o.no = i && !lebihBaik(sudah[i - 1].d, o.d) ? sudah[i - 1].no : i + 1));
  return { sudah, belum: orang.filter((o) => !o.d).sort(urutNama) };
}

function bukaPeringkat() {
  for (const b of document.querySelectorAll("#tabs button")) b.setAttribute("aria-selected", String(b.dataset.l === tab));
  const berjalan = sesiAktif();
  $("#berjalan").hidden = !berjalan;
  if (berjalan) $("#berjalan-info").textContent = `${S.nama} · sisa ${Math.ceil((S.akhir - Date.now()) / 60000)} menit`;
  gambarPeringkat();
  muatPeringkat();
}

function gambarPeringkat() {
  const { sudah, belum } = susunPeringkat(peringkat?.data, tab);
  const total = sudah.length + belum.length;
  const kali = sudah.reduce((t, o) => t + (o.d.percobaan || 0), 0);
  const rata = sudah.length ? Math.round(sudah.reduce((t, o) => t + o.d.skor, 0) / sudah.length) : 0;
  $("#ringkas").textContent = `${SINGKAT[tab]}: ${sudah.length} dari ${total} peserta sudah ujian` + (sudah.length ? ` · rata-rata nilai terbaik ${rata} · ${kali} kali try out` : "");
  $("#rank").replaceChildren(...sudah.map(barisNilai), ...belum.map(barisBelum));
}

function barisNilai(o) {
  const d = o.d;
  const li = h("li", { class: o.id === pilihan.pid ? "saya" : null });
  const tombol = h("button", { class: "row", type: "button", "aria-expanded": "false", onclick: () => riwayat(li, tombol, o) },
    h("span", { class: "pos" + (o.no <= 3 ? " p" + o.no : ""), text: o.no }),
    h("span", { class: "who" }, h("b", { text: o.nama }), h("small", { text: `${d.percobaan} kali · terakhir ${d.terakhir}` })),
    h("span", { class: "val" }, h("b", { text: d.skor }), h("small", { text: `${d.benar}/${d.total} benar` })));
  li.append(tombol);
  if (terbuka.has(o.id)) tampilRiwayat(li, tombol, o); // tetap terbuka saat daftar diperbarui
  return li;
}

function barisBelum(o) {
  return h("li", { class: "belum" + (o.id === pilihan.pid ? " saya" : "") },
    h("div", { class: "row" }, h("span", { class: "pos", text: "–" }),
      h("span", { class: "who" }, h("b", { text: o.nama }), h("small", { text: "Belum ujian" })),
      h("span", { class: "val" }, h("b", { text: "–" }))));
}

function riwayat(li, tombol, o) {
  const ada = li.querySelector(".riwayat");
  if (ada) {
    ada.remove();
    terbuka.delete(o.id);
    tombol.setAttribute("aria-expanded", "false");
    return;
  }
  terbuka.add(o.id);
  tampilRiwayat(li, tombol, o);
}

async function tampilRiwayat(li, tombol, o) {
  tombol.setAttribute("aria-expanded", "true");
  const kotak = h("div", { class: "riwayat" });
  li.append(kotak);
  const isi = (daftar) => {
    const t = o.d;
    kotak.replaceChildren(h("div", {},
      h("p", {}, "Terbaik: ", h("b", { text: `${t.skor}` }), ` (${t.benar}/${t.total} benar, ${Math.round(t.durasi / 60)} menit)`),
      h("table", {}, h("tbody", {}, ...daftar.slice(0, 10).map((r) => h("tr", {},
        h("td", { text: tanggal(r.at) }), h("td", { text: `${r.benar}/${r.total} · ${Math.round(r.durasi / 60)} mnt` }), h("td", {}, h("b", { text: r.skor })))))),
      daftar.length > 10 ? h("p", { class: "mut", text: `+${daftar.length - 10} percobaan lain` }) : null));
  };
  if (riwayatTersimpan.has(o.id)) isi(riwayatTersimpan.get(o.id));
  else kotak.append(h("p", { class: "mut", text: "Memuat riwayat…" }));
  try {
    const daftar = await ambilRiwayat(o.id);
    riwayatTersimpan.set(o.id, daftar);
    if (kotak.isConnected) isi(daftar);
  } catch {
    if (kotak.isConnected && !riwayatTersimpan.has(o.id))
      kotak.replaceChildren(h("p", { class: "mut", text: "Riwayat belum bisa dimuat. Periksa koneksi internet." }));
  }
}

async function muatPeringkat() {
  const pesan = $("#rank-msg");
  if (!aktif) {
    pesan.textContent = "Penyimpanan online belum aktif.";
    return;
  }
  if (!peringkat) pesan.textContent = "Memuat peringkat…";
  try {
    await kirimAntrean();
    const data = await ambilPeringkat();
    const berubah = JSON.stringify(data) !== JSON.stringify(peringkat?.data);
    peringkat = { waktu: Date.now(), data };
    simpan(KUNCI.cache, peringkat);
    const antre = jumlahAntrean();
    pesan.textContent = antre ? `${antre} nilai dari perangkat ini menunggu dikirim.` : "";
    if (berubah && document.body.dataset.layar === "peringkat") gambarPeringkat();
  } catch (e) {
    console.warn("Peringkat gagal dimuat:", e);
    pesan.textContent = peringkat
      ? `Belum tersambung ke internet. Menampilkan data ${tanggal(peringkat.waktu)}.`
      : "Peringkat belum bisa dimuat. Periksa koneksi internet, lalu muat ulang halaman.";
  }
}

// ---------- pilih jenjang & nama ----------
function bukaMulai() {
  const berjalan = Boolean(S);
  $("#lanjut").hidden = !berjalan;
  $("#baru").hidden = berjalan;
  $("#mulai-dock").hidden = berjalan;
  if (berjalan) {
    const dijawab = S.q.filter((id) => S.a[id] !== undefined).length;
    $("#lanjut-info").textContent = `${S.nama} (${SINGKAT[S.l]}) sudah menjawab ${dijawab} dari ${S.q.length} soal. Sisa waktu ${Math.ceil((S.akhir - Date.now()) / 60000)} menit.`;
    return;
  }
  for (const e of document.querySelectorAll("#lv em")) e.textContent = `${PESERTA.filter((p) => p.l === e.dataset.n).length} orang`;
  $("#auto").checked = baca(KUNCI.auto, true);
  pilihJenjang(tab);
}

function pilihJenjang(l) {
  tab = l;
  simpan(KUNCI.tab, tab);
  for (const i of document.querySelectorAll("#lv input")) {
    i.checked = i.value === l;
    i.closest("label").classList.toggle("on", i.checked);
  }
  const orang = PESERTA.filter((p) => p.l === l).sort(urutNama);
  const sel = $("#nama");
  sel.replaceChildren(h("option", { value: "", text: `Pilih nama (${orang.length} orang ${SINGKAT[l]})` }), ...orang.map((p) => h("option", { value: p.id, text: p.nama })));
  sel.value = PESERTA_ID.get(pilihan.pid)?.l === l ? pilihan.pid : "";
  const pool = [...SOAL.values()].filter((q) => q[0].includes(l)).length;
  $("#aturan").replaceChildren(
    h("li", {}, h("b", { text: `${Math.min(JUMLAH, pool)} soal` }), ` diambil acak dari ${pool} soal ${SINGKAT[l]}; urutan soal dan pilihan jawaban selalu diacak.`),
    h("li", {}, "Soal yang belum pernah kamu lihat di perangkat ini didahulukan."),
    h("li", {}, h("b", { text: `${MENIT} menit` }), "; ujian berakhir otomatis saat waktu habis."),
    h("li", {}, "Setiap jawaban ", h("b", { text: "langsung dikoreksi" }), ". Jika salah, jawaban yang benar ditampilkan. Jawaban tidak bisa diubah."),
    h("li", {}, `Materi: ${MATERI.TKA} ${KOMPOSISI.TKA}, ${MATERI.TWK} ${KOMPOSISI.TWK}, ${MATERI.TEK} ${KOMPOSISI.TEK} soal (perkiraan, untuk latihan).`));
  cekSiap();
}

const cekSiap = () => ($("#go").disabled = !$("#nama").value);

function pilihSoal(l) {
  const lihat = baca(KUNCI.lihat, {});
  const pool = [...SOAL.keys()].filter((id) => SOAL.get(id)[0].includes(l));
  // Yang paling jarang dilihat didahulukan; yang sama seringnya diacak.
  const urut = (ids) => ids.map((id) => [id, (lihat[id] || 0) + Math.random()]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  const ambil = [];
  for (const [k, n] of Object.entries(KOMPOSISI)) ambil.push(...urut(pool.filter((id) => komponen(SOAL.get(id)) === k)).slice(0, n));
  if (ambil.length < JUMLAH) {
    const ada = new Set(ambil);
    ambil.push(...urut(pool.filter((id) => !ada.has(id))).slice(0, JUMLAH - ambil.length));
  }
  return acak(ambil);
}

function mulaiUjian() {
  const p = PESERTA_ID.get($("#nama").value);
  if (!p) return;
  pilihan = { l: p.l, pid: p.id };
  simpan(KUNCI.pilih, pilihan);
  simpan(KUNCI.auto, $("#auto").checked);
  const q = pilihSoal(p.l);
  const o = {};
  for (const id of q) o[id] = acak(SOAL.get(id)[3].split("|").map((_, k) => k));
  const kini = Date.now();
  S = { v: 3, pid: p.id, nama: p.nama, l: p.l, q, o, a: {}, i: 0, dilihat: {}, auto: $("#auto").checked, mulai: kini, akhir: kini + MENIT * 60000 };
  simpanSesi();
  pergi("ujian");
}

// ---------- ujian ----------
function bukaUjian() {
  S.q = S.q.filter((id) => SOAL.has(id)); // jika bank soal diperbarui di tengah sesi
  if (!S.q.length) return selesai();
  S.i = Math.min(S.i, S.q.length - 1);
  $("#u-nama").textContent = S.nama;
  $("#u-lv").textContent = LV[S.l];
  gambarSoal();
  clearInterval(detak);
  detak = setInterval(hitungMundur, 1000);
  hitungMundur();
}

function hitungMundur() {
  if (!S) return;
  const sisa = Math.max(0, Math.ceil((S.akhir - Date.now()) / 1000));
  const t = $("#tm");
  t.textContent = `${pad(Math.floor(sisa / 60))}:${pad(sisa % 60)}`;
  t.classList.toggle("low", sisa <= 300);
  if (sisa <= 0) selesai(true);
}

function gambarSoal() {
  clearTimeout(lanjutOtomatis);
  const id = S.q[S.i], q = SOAL.get(id), teks = q[3].split("|"), a = S.a[id], dijawab = a !== undefined;
  if (!S.dilihat[id]) {
    S.dilihat[id] = 1;
    const lihat = baca(KUNCI.lihat, {});
    lihat[id] = (lihat[id] || 0) + 1;
    simpan(KUNCI.lihat, lihat);
    simpanSesi();
  }
  $("#u-kat").textContent = q[1];
  $("#u-no").textContent = `Soal ${S.i + 1} dari ${S.q.length}`;
  $("#u-teks").textContent = q[2];
  $("#u-ops").replaceChildren(...S.o[id].map((k, pos) => {
    const kelas = !dijawab ? "" : k === 0 ? " benar" : k === a ? " salah" : " redup";
    return h("button", { type: "button", class: "op" + kelas, "data-k": k, disabled: dijawab }, h("b", { text: HURUF[pos] }), h("span", { text: teks[k] }));
  }));
  const fb = $("#u-fb");
  fb.hidden = !dijawab;
  if (!dijawab) fb.replaceChildren();
  else if (a === 0) {
    fb.className = "fb ok";
    fb.replaceChildren(h("b", { text: "Benar!" }), " Jawabanmu tepat.", q[4] ? h("small", { class: "mut", text: " Pembahasan: " + q[4] }) : null);
  } else {
    fb.className = "fb bad";
    fb.replaceChildren(h("b", { text: "Kurang tepat. " }), "Jawaban yang benar: ", h("b", { class: "benar-t", text: `${HURUF[S.o[id].indexOf(0)]}. ${teks[0]}` }),
      q[4] ? h("small", { class: "mut", text: " Pembahasan: " + q[4] }) : null);
  }
  gambarStatus();
}

function gambarStatus() {
  let benar = 0, salah = 0;
  for (const id of S.q) {
    const a = S.a[id];
    if (a === 0) benar++;
    else if (a !== undefined) salah++;
  }
  const dijawab = benar + salah;
  $("#u-benar").textContent = benar;
  $("#u-salah").textContent = salah;
  $("#u-sisa").textContent = S.q.length - dijawab;
  $("#u-prog").style.width = `${(dijawab / S.q.length) * 100}%`;
  $("#u-daftar-n").textContent = `${dijawab}/${S.q.length}`;
  $("#u-prev").disabled = S.i === 0;
  $("#u-next").textContent = S.i === S.q.length - 1 ? "Selesai" : "Selanjutnya";
}

function jawab(k) {
  const id = S.q[S.i];
  if (S.a[id] !== undefined) return;
  S.a[id] = k;
  simpanSesi();
  gambarSoal();
  if (k === 0 && S.auto && S.i < S.q.length - 1) {
    const i = S.i;
    lanjutOtomatis = setTimeout(() => S && S.i === i && ke(i + 1), 700);
  }
}

function ke(i) {
  if (!S) return;
  S.i = Math.max(0, Math.min(S.q.length - 1, i));
  simpanSesi();
  gambarSoal();
  window.scrollTo(0, 0);
}

function bukaDaftar() {
  const grid = $("#grid");
  grid.replaceChildren(...S.q.map((id, i) => {
    const a = S.a[id];
    const kelas = (a === undefined ? "" : a === 0 ? "ok" : "bad") + (i === S.i ? " ini" : "");
    return h("button", { type: "button", class: kelas || null, "data-i": i, text: i + 1 });
  }));
  $("#daftar").showModal();
  grid.children[S.i]?.scrollIntoView({ block: "center" });
}

function belumBerikutnya() {
  const n = S.q.length;
  for (let j = 1; j <= n; j++) {
    const i = (S.i + j) % n;
    if (S.a[S.q[i]] === undefined) return i;
  }
  return -1;
}

function konfirmasi(pesan, labelYa, aksi) {
  $("#k-pesan").textContent = pesan;
  $("#k-ya").textContent = labelYa;
  aksiKonfirmasi = aksi;
  $("#konfirmasi").showModal();
}

function tanyaSelesai() {
  const kosong = S.q.filter((id) => S.a[id] === undefined).length;
  konfirmasi((kosong ? `Masih ada ${kosong} soal yang belum dijawab. ` : "Semua soal sudah dijawab. ") + "Akhiri ujian dan simpan nilai?", "Ya, selesai", () => selesai());
}

function selesai(waktuHabis = false) {
  if (!S) return;
  clearInterval(detak);
  clearTimeout(lanjutOtomatis);
  const q = S.q.filter((id) => SOAL.has(id));
  const kategori = {}, materi = {};
  let benar = 0, salah = 0;
  for (const id of q) {
    const soal = SOAL.get(id), a = S.a[id], ok = a === 0 ? 1 : 0, m = komponen(soal);
    benar += ok;
    if (a !== undefined && !ok) salah++;
    kategori[soal[1]] = [(kategori[soal[1]]?.[0] || 0) + ok, (kategori[soal[1]]?.[1] || 0) + 1];
    materi[m] = [(materi[m]?.[0] || 0) + ok, (materi[m]?.[1] || 0) + 1];
  }
  const total = q.length;
  const durasi = Math.max(0, Math.min(MENIT * 60, Math.round((Math.min(Date.now(), S.akhir) - S.mulai) / 1000)));
  const r = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
    pid: S.pid, nama: S.nama, jenjang: S.l,
    skor: nilai(benar, total), benar, salah, kosong: total - benar - salah, total, durasi, kategori,
  };
  simpan(KUNCI.hasil, { ...r, materi, waktuHabis, q, o: S.o, a: S.a });
  if (total) antrekan(r);
  tab = S.l;
  simpan(KUNCI.tab, tab);
  buang(KUNCI.sesi);
  S = null;
  pergi("hasil", true);
}

// ---------- hasil ----------
function bukaHasil() {
  const r = baca(KUNCI.hasil);
  $("#h-siapa").textContent = `${r.nama} · ${LV[r.jenjang]}`;
  $("#h-nilai").textContent = r.skor;
  $("#h-ringkas").textContent = `Benar ${r.benar} · Salah ${r.salah} · Kosong ${r.kosong} dari ${r.total} soal`;
  $("#h-waktu").textContent = (r.waktuHabis ? "Waktu habis. " : "") + `Lama mengerjakan ${durasiTeks(r.durasi)}`;
  $("#h-materi").replaceChildren(...Object.keys(MATERI).filter((k) => r.materi[k]).map((k) => {
    const [b, t] = r.materi[k];
    return h("div", { class: "mbar" }, h("div", { class: "lbl" }, h("span", { text: MATERI[k] }), h("b", { text: `${b}/${t}` })),
      h("div", { class: "track" }, h("i", { style: `width:${(b / t) * 100}%` })));
  }));
  // Kategori terlemah dihitung dari soal yang dijawab saja (yang kosong belum tentu tidak dikuasai).
  const dijawab = {};
  for (const id of r.q) {
    const q = SOAL.get(id), a = r.a[id];
    if (!q || a === undefined) continue;
    const x = (dijawab[q[1]] ||= [0, 0]);
    x[0] += a === 0 ? 1 : 0;
    x[1]++;
  }
  const lemah = Object.entries(dijawab).filter(([, [b, t]]) => t >= 3 && b < t).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1]).slice(0, 5);
  $("#h-lemah-box").hidden = !lemah.length;
  $("#h-lemah").replaceChildren(...lemah.map(([k, [b, t]]) => h("li", {}, h("b", { text: k }), ` · ${b} dari ${t} dijawab benar (${nilai(b, t)}%)`)));
  $("#h-semua").checked = false;
  gambarPembahasan();
  laporSimpan(r);
}

function gambarPembahasan() {
  const r = baca(KUNCI.hasil);
  const semua = $("#h-semua").checked;
  const isi = [];
  r.q.forEach((id, n) => {
    const q = SOAL.get(id);
    if (!q) return;
    const a = r.a[id], ok = a === 0;
    if (ok && !semua) return;
    const t = q[3].split("|"), urut = r.o[id], pilih = (k) => `${HURUF[urut.indexOf(k)]}. ${t[k]}`;
    isi.push(h("details", {},
      h("summary", {}, h("span", { class: "tag " + (ok ? "ok" : "bad"), text: ok ? "Benar" : a === undefined ? "Kosong" : "Salah" }), `${n + 1}. ${q[2]}`),
      h("p", {}, "Jawabanmu: ", h("b", { text: a === undefined ? "tidak dijawab" : pilih(a) }), h("br"),
        "Jawaban benar: ", h("b", { class: "benar-t", text: pilih(0) }), h("br"), h("small", { class: "mut", text: q[1] })),
      q[4] ? h("p", { class: "mut", text: "Pembahasan: " + q[4] }) : null));
  });
  $("#h-bahas-n").textContent = `(${isi.length} soal)`;
  $("#h-bahas").replaceChildren(...(isi.length ? isi : [h("p", { class: "mut", text: "Semua jawaban benar. Mantap!" })]));
}

async function laporSimpan(r) {
  const st = $("#h-simpan");
  if (!aktif) {
    st.textContent = "Penyimpanan online belum aktif.";
    return;
  }
  st.textContent = "Menyimpan nilai…";
  await kirimAntrean();
  if (baca(KUNCI.hasil)?.id !== r.id) return;
  if (masihAntre(r.id)) {
    st.textContent = "Nilai belum terkirim. Akan dikirim otomatis saat internet tersambung.";
    return;
  }
  st.textContent = "Nilai tersimpan di peringkat.";
  try {
    const data = await ambilPeringkat();
    peringkat = { waktu: Date.now(), data };
    simpan(KUNCI.cache, peringkat);
    const { sudah, belum } = susunPeringkat(data, r.jenjang);
    const saya = sudah.find((o) => o.id === r.pid);
    if (saya && baca(KUNCI.hasil)?.id === r.id)
      st.textContent = `Nilai tersimpan. Peringkat nilai terbaikmu: #${saya.no} dari ${sudah.length + belum.length} peserta ${SINGKAT[r.jenjang]}.`;
  } catch {}
}

// ---------- pasang kejadian ----------
function pasang() {
  window.addEventListener("hashchange", tampilkan);
  window.addEventListener("online", () => kirimAntrean());

  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    tab = b.dataset.l;
    simpan(KUNCI.tab, tab);
    for (const x of document.querySelectorAll("#tabs button")) x.setAttribute("aria-selected", String(x === b));
    gambarPeringkat();
  });

  $("#lv").addEventListener("change", (e) => pilihJenjang(e.target.value));
  $("#nama").addEventListener("change", cekSiap);
  $("#go").addEventListener("click", mulaiUjian);
  $("#lanjut-stop").addEventListener("click", () =>
    konfirmasi("Akhiri ujian sekarang? Nilai dihitung dari soal yang sudah dijawab.", "Ya, akhiri", () => selesai()));

  $("#u-ops").addEventListener("click", (e) => {
    const b = e.target.closest(".op");
    if (b && !b.disabled) jawab(Number(b.dataset.k));
  });
  $("#u-prev").addEventListener("click", () => ke(S.i - 1));
  $("#u-next").addEventListener("click", () => (S.i === S.q.length - 1 ? tanyaSelesai() : ke(S.i + 1)));
  $("#u-daftar").addEventListener("click", bukaDaftar);
  $("#grid").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    $("#daftar").close();
    ke(Number(b.dataset.i));
  });
  $("#d-belum").addEventListener("click", () => {
    const i = belumBerikutnya();
    $("#daftar").close();
    if (i >= 0) ke(i);
    else tanyaSelesai();
  });
  $("#d-selesai").addEventListener("click", () => {
    $("#daftar").close();
    tanyaSelesai();
  });
  $("#k-ya").addEventListener("click", () => {
    $("#konfirmasi").close();
    const aksi = aksiKonfirmasi;
    aksiKonfirmasi = null;
    aksi?.();
  });
  for (const d of document.querySelectorAll("dialog")) {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-tutup]")) d.close();
    });
  }
  $("#h-semua").addEventListener("change", gambarPembahasan);

  // Papan ketik (laptop): A–E atau 1–5 menjawab, panah kiri/kanan pindah soal.
  document.addEventListener("keydown", (e) => {
    if (document.body.dataset.layar !== "ujian" || !S || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
    const pos = Math.max("abcde".indexOf(e.key.toLowerCase()), "12345".indexOf(e.key));
    if (e.key.length === 1 && pos >= 0) {
      const k = S.o[S.q[S.i]][pos];
      if (k !== undefined) jawab(k);
    } else if (e.key === "ArrowRight" && S.i < S.q.length - 1) ke(S.i + 1);
    else if (e.key === "ArrowLeft" && S.i > 0) ke(S.i - 1);
  });
}

// Data dari versi lama situs tidak dipakai lagi.
for (const k of ["cat-tpp-2027", "cat-tpp-2027-sesi-v2", "cat-tpp-2027-antrean"]) buang(k);
if (S && (S.v !== 3 || !Array.isArray(S.q) || !PESERTA_ID.has(S.pid))) {
  S = null;
  buang(KUNCI.sesi);
}
pasang();
tampilkan();
kirimAntrean();
