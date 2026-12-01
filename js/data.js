/* Data tiruan (mock) — nanti diganti data dari backend */
const UNITS = ["Pendaftaran", "Instalasi Farmasi", "Rawat Jalan", "Rawat Inap", "IGD", "Penunjang Medis", "Kasir & Klaim", "Umum & Sarana"];
const STAFF = ["Rina Pramesti", "Budi Santoso", "Dewi Lestari", "Rizky Ramadhan", "Putri Maharani", "Agus Setiawan"];
const SLA = { tinggi: { first: 4, resolve: 24 }, sedang: { first: 24, resolve: 72 }, rendah: { first: 24, resolve: 168 } }; // jam
const TEMPLATES = [
  ["Antri pendaftaran sampai 3 jam, pelayanan lambat banget.", "negatif", "sedang", 0, ["antrean", "pendaftaran"]],
  ["Loket pendaftaran cuma buka satu, antrean mengular.", "negatif", "sedang", 0, ["loket", "antrean"]],
  ["Obat BPJS sering kosong, harus bolak-balik ke apotek.", "negatif", "sedang", 1, ["obat kosong", "bpjs"]],
  ["Nunggu resep obat hampir 2 jam, apoteknya lambat.", "negatif", "sedang", 1, ["resep", "lambat"]],
  ["Dokter poli anak datang telat terus, pasien menunggu lama.", "negatif", "sedang", 2, ["dokter", "telat"]],
  ["Anak saya hampir diberi obat yang salah oleh perawat, untung ibu saya cek. Ini bahaya!", "negatif", "tinggi", 3, ["salah obat", "perawat"]],
  ["Pasien jatuh dari tempat tidur dan tidak ada perawat yang berjaga. Mohon diusut!", "negatif", "tinggi", 3, ["pasien jatuh"]],
  ["Ayah saya ditolak di IGD padahal sesak napas. Saya akan lapor ke media.", "negatif", "tinggi", 4, ["ditolak", "igd"]],
  ["Hasil lab ditunggu seharian tidak keluar-keluar.", "negatif", "sedang", 5, ["hasil lab", "lambat"]],
  ["Antrean rontgen lama sekali, petugas tidak memberi kabar.", "negatif", "sedang", 5, ["rontgen", "antrean"]],
  ["Biaya tagihan tidak sesuai estimasi, klaim BPJS ribet.", "negatif", "sedang", 6, ["biaya", "klaim"]],
  ["Kasir lambat, antre bayar sampai sejam.", "negatif", "sedang", 6, ["kasir", "antrean"]],
  ["Parkir motor penuh, tukang parkirnya tidak ramah.", "negatif", "rendah", 7, ["parkir"]],
  ["Toilet lantai 2 kotor dan bau.", "negatif", "rendah", 7, ["toilet", "kotor"]],
  ["AC di ruang tunggu mati, panas banget.", "negatif", "rendah", 7, ["ac"]],
  ["Perawat kurang ramah dan lama merespons saat dipanggil.", "negatif", "sedang", 3, ["perawat", "tidak ramah"]],
  ["Pelayanannya mengecewakan.", "negatif", "sedang", null, ["pelayanan"]],
  ["Jadwal dokter di aplikasi beda dengan di lokasi.", "netral", "sedang", 2, ["jadwal dokter"]],
  ["Hasil lab bisa diambil online atau harus datang langsung?", "netral", "rendah", 5, ["hasil lab"]],
  ["Lokasi parkir mobil sebelah mana ya?", "netral", "rendah", 7, ["parkir"]],
  ["Dokternya ramah dan menjelaskan dengan jelas. Terima kasih!", "positif", "rendah", 2, ["dokter", "ramah"]],
  ["Perawat sigap dan sabar, terima kasih banyak!", "positif", "rendah", 3, ["perawat"]],
  ["Pendaftaran cepat, petugas ramah.", "positif", "rendah", 0, ["pendaftaran"]],
  ["Tim IGD tanggap, ibu saya langsung ditangani. Terima kasih.", "positif", "rendah", 4, ["igd"]],
  ["Fasilitas bersih dan nyaman, recommended!", "positif", "rendah", 7, ["fasilitas"]]
];
const NAMES = ["Ahmad Pratama", "Siti Rahma", "Budi Hartono", "Dewi Anjani", "Rizky Hidayat", "Putri Utami", "Agus Wijaya", "Nur Permata", "Eko Nugroho", "Fitri Kusuma", "Yusuf Setiawan", "Maya Saputri"];
const PL = { google: "Google", instagram: "Instagram", tiktok: "TikTok" };
const PC = { google: "#4285F4", instagram: "#E1306C", tiktok: "#8B5CF6" };
const TICKETS = (() => {
  let seed = 20261123; const r = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }, pick = a => a[Math.floor(r() * a.length)];
  const now = Date.now(), day = 86400000, list = [], neg = TEMPLATES.filter(t => t[1] === "negatif"), oth = TEMPLATES.filter(t => t[1] !== "negatif");
  const spike = (() => { let d = new Date(now - 18 * day); d.setHours(8, 0, 0, 0); while (d.getDay() !== 1) d = new Date(+d - day); return +d; })();
  for (let i = 0; i < 320; i++) {
    const tpl = r() < 0.5 ? pick(neg) : pick(oth); let date;
    if (i < 14) date = spike + r() * 4 * 3600000, list.push(mk(neg[i % 2], date, i));       // lonjakan antrean (Senin pagi)
    else { date = now - Math.pow(r(), 1.25) * 90 * day; list.push(mk(tpl, date, i)); }
  }
  function mk(t, date, i) {
    const age = (now - date) / day, plat = r() < .45 ? "google" : r() < .64 ? "instagram" : "tiktok";
    let status = age < 1 ? (r() < .6 ? "baru" : "diproses") : age < 4 ? (r() < .3 ? "diproses" : r() < .04 ? "baru" : "selesai") : (age < 14 && r() < .12 ? "diproses" : "selesai");
    if (t[2] === "tinggi" && age < 10 && r() < .5) status = "diproses";
    const s = SLA[t[2]], first = status === "baru" ? null : date + r() * (s.first * 1.15) * 3600000;
    const due = status === "baru" ? date + s.first * 3600000 : status === "diproses" ? date + s.resolve * 3600000 : null;
    const name = pick(NAMES), un = t[3] === null ? null : UNITS[t[3]];
    return { id: "", platform: plat, author: name, handle: "@" + name.toLowerCase().replace(" ", "_") + Math.floor(r() * 99), text: t[0], sentiment: t[1], urgency: t[2], unit: un, topics: t[4], status,
      date, firstResp: first, due, assignee: status === "baru" ? null : pick(STAFF), rating: plat === "google" ? (t[1] === "positif" ? 5 : t[1] === "netral" ? 3 : r() < .6 ? 1 : 2) : null, conf: un ? .62 + r() * .36 : .4 + r() * .15,
      timeline: [], notes: [], replied: status === "selesai" };
  }
  list.sort((a, b) => a.date - b.date).forEach((t, i) => { t.id = "KMP-2026-" + String(i + 1).padStart(5, "0"); buildTimeline(t); });
  return list.reverse();
})();
function buildTimeline(t) {
  t.timeline = [{ at: t.date, who: "Sistem", txt: `Tiket masuk dari ${PL[t.platform]}`, k: "in" }, { at: t.date + 40000, who: "AI", txt: `Sentimen ${t.sentiment}, urgensi ${t.urgency}`, k: "ai" },
    { at: t.date + 45000, who: "AI", txt: t.unit ? `Diteruskan ke ${t.unit}` : "Tidak ada kecocokan — perlu triase manual", k: "ai" }];
  if (t.firstResp) t.timeline.push({ at: t.firstResp, who: t.assignee, txt: "Status: Baru → Sedang Diproses", k: "st" });
  if (t.status === "selesai") t.timeline.push({ at: Math.min(Date.now() - 60000, t.firstResp + 6 * 3600000), who: t.assignee, txt: "Status: Selesai — keluhan sudah ditindaklanjuti dan dibalas", k: "ok" });
}
const isLate = t => t.due && Date.now() > t.due;
const slaPct = t => !t.due ? 100 : Math.max(0, (Date.now() - t.date) / (t.due - t.date) * 100);
