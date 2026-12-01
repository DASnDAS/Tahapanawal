const session = Auth.current(); if (!session) location.replace("index.html");
const DAY = 86400000;
const S = { period: 30, platform: "semua", gran: "harian", showAll: true, showNeg: true, unread: 3, inbox: { tab: "semua", q: "", platform: "", urgency: "", sentiment: "", status: "", sort: "urgensi", dir: "desc", page: 1, pageSize: 10 } };
const URG = { tinggi: 3, sedang: 2, rendah: 1 }, SENT_C = { positif: "var(--ok)", netral: "var(--muted)", negatif: "var(--bad)" };
const PF = { google: "G", instagram: "IG", tiktok: "TT" };
const STOP = new Set("yang dan di ke dari ini itu untuk dengan pada atau juga tidak karena saya kami kita sudah belum masih sangat banget terus bisa akan ada saat padahal agar oleh lagi sama mana apa mohon terima kasih nya sih deh harus untung hampir".split(" "));

/* ---------- komponen kecil ---------- */
const pfChip = p => `<span class="pf" style="--c:${PC[p]}" title="${PL[p]}">${PF[p]}</span>`;
const urgBadge = u => `<span class="badge u-${u}">${u === "tinggi" ? ic("alert", 12) : '<i class="bd"></i>'}${u[0].toUpperCase() + u.slice(1)}</span>`;
const sentBadge = s => `<span class="badge s-${s}">${s === "negatif" ? ic("down", 12) : s === "positif" ? ic("up", 12) : '<i class="bd"></i>'}${s[0].toUpperCase() + s.slice(1)}</span>`;
const statBadge = s => `<span class="badge st-${s}">${{ baru: "Baru", diproses: "Diproses", selesai: "Selesai" }[s]}</span>`;
const slaChip = t => { if (!t.due) return '<span class="sm muted">—</span>'; const late = isLate(t), p = slaPct(t), c = late ? "bad" : p >= 50 ? "warn" : "ok"; return `<span class="sla ${c}">${ic("clock", 12)}${late ? "Terlambat " + dur(Date.now() - t.due) : dur(t.due - Date.now()) + " lagi"}</span>`; };
const delta = (cur, prev, goodUp, pct) => { const d = pct ? (prev ? (cur - prev) / prev * 100 : 0) : cur - prev; if (Math.abs(d) < .05) return `<span class="dl flat">— tetap</span>`; const up = d > 0, good = goodUp === null ? null : (up === goodUp); return `<span class="dl ${good === null ? "flat" : good ? "good" : "bad"}">${ic(up ? "up" : "down", 12)}${num(Math.abs(d), pct ? 0 : 1)}${pct ? "%" : ""}</span>`; };

/* ---------- data ---------- */
const midnight = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; };
const fromMs = (days = S.period) => days === 1 ? midnight() : Date.now() - days * DAY;
const byPlat = (l, p = S.platform) => p === "semua" ? l : l.filter(t => t.platform === p);
const scope = () => byPlat(TICKETS).filter(t => t.date >= fromMs());
const prevScope = () => { const f = fromMs(), span = Date.now() - f; return byPlat(TICKETS).filter(t => t.date >= f - span && t.date < f); };
const avgResp = l => { const r = l.filter(t => t.firstResp); return r.length ? r.reduce((a, t) => a + (t.firstResp - t.date), 0) / r.length / 3600000 : 0; };
const slaOk = l => { const e = l.filter(t => t.firstResp || isLate(t)); const ok = e.filter(t => t.firstResp && t.firstResp - t.date <= SLA[t.urgency].first * 3600000); return e.length ? ok.length / e.length * 100 : 100; };
const count = (l, f) => l.reduce((m, t) => { const k = f(t); if (k != null) m[k] = (m[k] || 0) + 1; return m; }, {});
const metrics = l => ({ total: l.length, neg: l.length ? l.filter(t => t.sentiment === "negatif").length / l.length * 100 : 0, belum: l.filter(t => t.status === "baru").length, late: l.filter(isLate).length, resp: avgResp(l) });
function dailySeries(fn, n = 14) { const base = byPlat(TICKETS), out = []; for (let i = n - 1; i >= 0; i--) { const a = midnight() - i * DAY, l = base.filter(t => t.date >= a && t.date < a + DAY); out.push(fn(l)); } return out; }
function trendData(list) {
  const now = Date.now(); let n, step, label, start;
  if (S.period === 1) { n = 24; step = 3600000; start = now - n * step; label = i => p2(new Date(start + (i + 1) * step).getHours()) + ".00"; }
  else if (S.gran === "mingguan") { step = 7 * DAY; n = Math.max(2, Math.ceil(S.period / 7)); start = now - n * step; label = i => fmtD(start + i * step); }
  else { step = DAY; n = S.period; start = midnight() - (n - 1) * DAY; label = i => fmtD(start + i * DAY); }
  const all = Array(n).fill(0), neg = Array(n).fill(0);
  list.forEach(t => { const i = Math.floor((t.date - start) / step); if (i >= 0 && i < n) { all[i]++; if (t.sentiment === "negatif") neg[i]++; } });
  const m = all.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(all.reduce((a, b) => a + (b - m) ** 2, 0) / n);
  const spikes = all.map((v, i) => v > m + 2 * sd && v >= 5 ? i : -1).filter(i => i >= 0);
  const notes = spikes.map(i => { const a = start + i * step, l = list.filter(t => t.date >= a && t.date < a + step), top = Object.entries(count(l, t => t.topics[0])).sort((x, y) => y[1] - x[1])[0]; return `Lonjakan komplain “${top ? top[0] : "umum"}” — ${label(i)} (${all[i]} tiket)`; });
  return { labels: Array.from({ length: n }, (_, i) => label(i)), all, neg, spikes, notes };
}
const words = l => { const f = {}; l.filter(t => t.sentiment === "negatif").forEach(t => t.text.toLowerCase().split(/[^a-z]+/).forEach(w => { if (w.length > 3 && !STOP.has(w)) f[w] = (f[w] || 0) + 1; })); return Object.entries(f).sort((a, b) => b[1] - a[1]).slice(0, 28); };
function exportCSV(list, name) {
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`, rows = [["No. Tiket", "Tanggal", "Platform", "Pengguna", "Isi", "Sentimen", "Urgensi", "Unit", "Penanggung Jawab", "Status"]].concat(list.map(t => [t.id, fmtDT(t.date), PL[t.platform], t.author, t.text, t.sentiment, t.urgency, t.unit || "Perlu triase", t.assignee || "", t.status]));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(q).join(",")).join("\n")], { type: "text/csv" })); a.download = name; a.click(); toast(`${list.length} baris diekspor ke ${name}`, "ok");
}

/* ---------- shell ---------- */
function renderShell() {
  $("#sidebar").innerHTML = `<div class="brand"><span class="logo">${ic("shield", 20)}</span><div class="bt"><strong>${esc(APP_CONFIG.hospitalName)}</strong><small>Voice Monitor</small></div></div>
    <nav>${[["dashboard", "home", "Dasbor"], ["inbox", "inbox", "Kotak Masuk"], ["reports", "chart", "Laporan"]].map(([k, i, l]) => `<a href="#/${k}" data-nav="${k}">${ic(i)}<span>${l}</span>${k === "inbox" ? `<b class="nb" id="navBadge"></b>` : ""}</a>`).join("")}</nav>
    <div class="side-foot"><div class="sync"><span class="pulse"></span><div><b>Sinkronisasi aktif</b><small>Google · Instagram · TikTok</small></div></div><button class="collapse" id="collapseBtn">${ic("panel", 16)}<span>Ciutkan</span></button></div>`;
  $("#topbar").innerHTML = `<button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu">${ic("menu")}</button><div class="crumb"><small>Hospital Voice Monitor</small><h2 id="pageTitle"></h2></div>
    <button class="search-btn" id="searchBtn">${ic("search", 16)}<span>Cari komplain, halaman…</span><kbd>Ctrl K</kbd></button>
    <div class="tb-right"><button class="icon-btn" id="themeBtn" aria-label="Ganti tema"></button>
      <div class="dd"><button class="icon-btn" id="bellBtn" aria-label="Notifikasi">${ic("bell")}<b class="dot-n" id="bellN"></b></button><div class="dd-menu notif" id="bellMenu" hidden></div></div>
      <div class="dd"><button class="user" id="userBtn"><span class="avatar">${esc(session.name.replace(/^dr\.\s*/i, "")[0])}</span><span class="uinfo"><b>${esc(session.name)}</b><small>${esc(session.role)}</small></span></button>
        <div class="dd-menu" id="userMenu" hidden><div class="um-h"><b>${esc(session.name)}</b><small>@${esc(session.username)} · ${esc(session.role)}</small></div><button id="umTheme">${ic("sun", 16)}Ganti tema</button><button id="umOut" class="danger">${ic("logout", 16)}Keluar</button></div></div></div>`;
  const paint = () => $("#themeBtn").innerHTML = ic(theme.get() === "dark" ? "sun" : "moon");
  paint(); $("#themeBtn").onclick = () => { theme.toggle(); paint(); route(); };
  $("#umTheme").onclick = () => $("#themeBtn").click(); $("#umOut").onclick = () => { Auth.logout(); location.replace("index.html"); };
  $("#menuBtn").onclick = () => document.body.classList.toggle("nav-open"); $("#scrim").onclick = () => document.body.classList.remove("nav-open");
  $("#collapseBtn").onclick = () => document.body.classList.toggle("collapsed"); $("#searchBtn").onclick = openPalette;
  [["bellBtn", "bellMenu"], ["userBtn", "userMenu"]].forEach(([b, m]) => $("#" + b).onclick = e => { e.stopPropagation(); const open = $("#" + m).hidden; $$(".dd-menu").forEach(x => x.hidden = true); $("#" + m).hidden = !open; if (m === "bellMenu" && open) { S.unread = 0; paintBell(); } });
  document.addEventListener("click", () => $$(".dd-menu").forEach(x => x.hidden = true));
  paintBell(); paintBadge();
}
function paintBadge() { const n = TICKETS.filter(t => t.status === "baru").length; const b = $("#navBadge"); if (b) { b.textContent = n; b.hidden = !n; } }
function paintBell() {
  const n = $("#bellN"); n.textContent = S.unread; n.hidden = !S.unread;
  const urg = TICKETS.filter(t => t.urgency === "tinggi" && t.status !== "selesai").slice(0, 5), late = TICKETS.filter(isLate).length;
  $("#bellMenu").innerHTML = `<div class="dd-h">Notifikasi <small>${late} tiket melewati SLA</small></div>${urg.map(t => `<a href="#/inbox/${t.id}" class="ni"><span class="ni-i bad">${ic("alert", 16)}</span><div><b>Urgensi tinggi · ${t.id}</b><p>${esc(t.text.slice(0, 70))}…</p><small>${ago(t.date)}</small></div></a>`).join("") || '<p class="empty">Tidak ada notifikasi</p>'}`;
}

/* ---------- router ---------- */
const TITLES = { dashboard: "Dasbor Utama", inbox: "Kotak Masuk Terpadu", reports: "Laporan & Analitik" };
function route() {
  const [, page = "dashboard", id] = (location.hash || "#/dashboard").split("/"), pg = TITLES[page] ? page : "dashboard";
  document.body.classList.remove("nav-open"); $$("[data-nav]").forEach(a => a.classList.toggle("active", a.dataset.nav === pg)); $("#pageTitle").textContent = TITLES[pg];
  const v = $("#view"); v.className = "content enter"; ({ dashboard: viewDashboard, inbox: viewInbox, reports: viewReports })[pg](v);
  if (pg === "inbox" && id) openDrawer(id); else closeDrawer(true);
}

/* ---------- Dashboard ---------- */
function viewDashboard(v) {
  const L = scope(), P = prevScope(), m = metrics(L), pm = metrics(P), hr = new Date().getHours(), hi = hr < 11 ? "Selamat pagi" : hr < 15 ? "Selamat siang" : hr < 19 ? "Selamat sore" : "Selamat malam";
  const urgent = L.filter(t => t.urgency === "tinggi" && t.status !== "selesai").sort((a, b) => b.date - a.date), late = TICKETS.filter(isLate).length, td = trendData(L);
  const kpis = [
    { l: "Total Komplain", v: m.total, d: delta(m.total, pm.total, null, true), s: dailySeries(l => l.length), c: "#14B8A6", i: "inbox" },
    { l: "Persentase Negatif", v: m.neg, f: 1, suf: "%", d: delta(m.neg, pm.neg, false), s: dailySeries(l => l.filter(t => t.sentiment === "negatif").length), c: "#EF4444", i: "down" },
    { l: "Belum Direspons", v: m.belum, d: delta(m.belum, pm.belum, false), s: dailySeries(l => l.filter(t => t.status === "baru").length), c: "#F59E0B", i: "clock" },
    { l: "Melewati SLA", v: m.late, d: delta(m.late, pm.late, false), s: dailySeries(l => l.filter(isLate).length), c: "#F97316", i: "alert" },
    { l: "Rata-rata Respons", v: m.resp, f: 1, suf: " jam", d: delta(m.resp, pm.resp, false), s: dailySeries(avgResp), c: "#6366F1", i: "zap" }];
  const units = count(L, t => t.unit || "Perlu triase"), heat = Array.from({ length: 7 }, () => Array(24).fill(0)); L.forEach(t => { const d = new Date(t.date); heat[(d.getDay() + 6) % 7][d.getHours()]++; });
  const wk = words(L);
  v.innerHTML = `
  <div class="page-h"><div><h1>${hi}, ${esc(session.name.replace(/^dr\.\s*/i, "").split(" ")[0])} 👋</h1><p class="muted">${DAYS[(new Date().getDay() + 6) % 7]}, ${fmtD(Date.now())} ${new Date().getFullYear()} · berikut kondisi komplain terkini.</p></div>
    <div class="actions"><button class="btn ghost" id="refresh">${ic("refresh", 16)}Segarkan</button><button class="btn" id="exp">${ic("download", 16)}Ekspor CSV</button></div></div>
  ${urgent.length || late ? `<div class="banner" role="alert"><span class="bi">${ic("alert", 20)}</span><div><b>${urgent.length} tiket urgensi tinggi menunggu penanganan</b><span>${late} tiket telah melewati batas SLA. Tinjau segera untuk mencegah eskalasi.</span></div><a class="btn sm light" href="#/inbox" id="goUrgent">Tinjau sekarang ${ic("right", 14)}</a></div>` : ""}
  <div class="toolbar card"><div class="seg" id="segPeriod">${[[1, "Hari ini"], [7, "7 hari"], [30, "30 hari"], [90, "90 hari"]].map(([d, l]) => `<button data-v="${d}" class="${S.period === d ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="pfilter" id="segPlat">${["semua", "google", "instagram", "tiktok"].map(p => `<button data-v="${p}" class="${S.platform === p ? "on" : ""}">${p === "semua" ? "Semua platform" : `<i style="background:${PC[p]}"></i>${PL[p]}`}<small>${byPlat(TICKETS, p).filter(t => t.date >= fromMs()).length}</small></button>`).join("")}</div>
    <span class="muted sm ml-auto">Diperbarui ${fmtDT(Date.now())}</span></div>
  <section class="kpis">${kpis.map((k, i) => `<div class="card kpi" style="--i:${i};--c:${k.c}"><div class="kh"><span>${k.l}</span><i class="kic">${ic(k.i, 16)}</i></div><div class="kv"><strong data-to="${k.v}" data-f="${k.f || 0}" data-s="${k.suf || ""}">0</strong>${k.d}</div>${Charts.spark(k.s, k.c)}<small class="muted">vs periode sebelumnya</small></div>`).join("")}</section>
  <section class="grid">
    <div class="card c8"><div class="ch"><div><h3>Tren Komplain</h3><p class="muted sm">Jumlah tiket masuk per ${S.period === 1 ? "jam" : S.gran === "mingguan" ? "minggu" : "hari"}</p></div>
      <div class="ctl"><label class="tg"><input type="checkbox" id="tAll" ${S.showAll ? "checked" : ""}><i style="background:var(--brand)"></i>Semua</label><label class="tg"><input type="checkbox" id="tNeg" ${S.showNeg ? "checked" : ""}><i style="background:var(--bad)"></i>Negatif</label>
        ${S.period > 1 ? `<div class="seg sm" id="segGran">${["harian", "mingguan"].map(g => `<button data-v="${g}" class="${S.gran === g ? "on" : ""}">${g[0].toUpperCase() + g.slice(1)}</button>`).join("")}</div>` : ""}</div></div>
      <div id="trend"></div>${td.notes.map(n => `<p class="spike-note">${ic("alert", 14)}${esc(n)}</p>`).join("")}</div>
    <div class="card c4"><div class="ch"><h3>Sentimen</h3></div>${Charts.donut(count(L, t => t.sentiment), { positif: "#10B981", netral: "#94A3B8", negatif: "#EF4444" }, { positif: "Positif", netral: "Netral", negatif: "Negatif" })}</div>
    <div class="card c4"><div class="ch"><h3>Kepatuhan SLA</h3><span class="badge ${slaOk(L) >= 90 ? "st-selesai ok" : "u-tinggi"}">${slaOk(L) >= 90 ? "Sesuai target" : "Di bawah target"}</span></div>${Charts.gauge(slaOk(L), "respons pertama tepat waktu")}
      <div class="mstats"><div><b>${num(m.resp, 1)} j</b><small>rata-rata respons</small></div><div><b>${late}</b><small>terlambat</small></div><div><b>${L.filter(t => t.status === "selesai").length}</b><small>selesai</small></div></div></div>
    <div class="card c4"><div class="ch"><h3>Topik Keluhan</h3><p class="muted sm">klik kata untuk mencari</p></div>${wk.length ? Charts.cloud(wk) : '<p class="empty">Belum ada keluhan negatif</p>'}</div>
    <div class="card c4"><div class="ch"><h3>Perlu Perhatian Segera</h3><a href="#/inbox" class="lnk">Lihat semua</a></div><ul class="urgent">${urgent.slice(0, 4).map(t => `<li><a href="#/inbox/${t.id}">${pfChip(t.platform)}<div><p>${esc(t.text)}</p><div class="meta">${urgBadge(t.urgency)}${slaChip(t)}</div></div></a></li>`).join("") || '<p class="empty">Tidak ada tiket mendesak 🎉</p>'}</ul></div>
    <div class="card c4"><div class="ch"><h3>Komplain per Unit</h3></div>${Charts.bars(units)}</div>
    <div class="card c4"><div class="ch"><h3>Distribusi Platform</h3></div>${Charts.donut(count(L, t => t.platform), PC, PL)}</div>
    <div class="card c4"><div class="ch"><h3>Aktivitas Terbaru</h3><span class="live"><i></i>Live</span></div><ul class="feed">${TICKETS.slice(0, 6).map(t => `<li><a href="#/inbox/${t.id}">${pfChip(t.platform)}<div><p>${esc(t.text.slice(0, 64))}${t.text.length > 64 ? "…" : ""}</p><small>${esc(t.author)} · ${ago(t.date)}</small></div>${sentBadge(t.sentiment)}</a></li>`).join("")}</ul></div>
    <div class="card c12"><div class="ch"><div><h3>Pola Waktu Komplain</h3><p class="muted sm">Hari × jam masuk — makin pekat makin banyak</p></div></div>${Charts.heat(heat)}</div>
  </section>`;
  $$("[data-to]", v).forEach(e => countUp(e, +e.dataset.to, +e.dataset.f, e.dataset.s));
  Charts.area($("#trend"), td.labels, [S.showAll && { name: "Semua", color: "#14B8A6", vals: td.all }, S.showNeg && { name: "Negatif", color: "#EF4444", vals: td.neg }].filter(Boolean).length ? [S.showAll && { name: "Semua", color: "#14B8A6", vals: td.all }, S.showNeg && { name: "Negatif", color: "#EF4444", vals: td.neg }].filter(Boolean) : [{ name: "Semua", color: "#14B8A6", vals: td.all }], S.showAll ? td.spikes : []);
  const seg = (id, key) => $$(`#${id} button`, v).forEach(b => b.onclick = () => { S[key] = key === "period" ? +b.dataset.v : b.dataset.v; viewDashboard(v); });
  seg("segPeriod", "period"); seg("segPlat", "platform"); if ($("#segGran")) seg("segGran", "gran");
  $("#tAll").onchange = e => { S.showAll = e.target.checked; if (!S.showAll && !S.showNeg) S.showNeg = true; viewDashboard(v); }; $("#tNeg").onchange = e => { S.showNeg = e.target.checked; if (!S.showAll && !S.showNeg) S.showAll = true; viewDashboard(v); };
  $("#refresh").onclick = () => { paintBadge(); viewDashboard(v); toast("Data diperbarui", "ok"); }; $("#exp").onclick = () => exportCSV(L, "komplain-dasbor.csv");
  $$(".cloud button", v).forEach(b => b.onclick = () => { S.inbox = { ...S.inbox, q: b.dataset.w, tab: "semua", page: 1 }; location.hash = "#/inbox"; });
  const g = $("#goUrgent"); if (g) g.onclick = () => { S.inbox = { ...S.inbox, tab: "tinggi", page: 1 }; };
}

/* ---------- Kotak Masuk ---------- */
function inboxList() {
  const f = S.inbox, q = f.q.trim().toLowerCase();
  const base = TICKETS.filter(t => (!q || (t.text + t.author + t.id).toLowerCase().includes(q)) && (!f.platform || t.platform === f.platform) && (!f.urgency || t.urgency === f.urgency) && (!f.sentiment || t.sentiment === f.sentiment) && (!f.status || t.status === f.status));
  const tabs = { semua: () => true, baru: t => t.status === "baru", tinggi: t => t.urgency === "tinggi" && t.status !== "selesai", terlambat: isLate, saya: t => t.assignee === session.name, selesai: t => t.status === "selesai" };
  const counts = Object.fromEntries(Object.entries(tabs).map(([k, fn]) => [k, base.filter(fn).length])), dir = f.dir === "asc" ? 1 : -1;
  const due = t => t.due || Infinity, rows = base.filter(tabs[f.tab]).sort((a, b) => f.sort === "tanggal" ? (a.date - b.date) * dir : f.sort === "sla" ? (due(a) - due(b)) * (-dir) : ((URG[a.urgency] - URG[b.urgency]) * dir) || due(a) - due(b));
  return { rows, counts };
}
function viewInbox(v) {
  const f = S.inbox, { rows, counts } = inboxList(), ps = f.pageSize, pages = Math.max(1, Math.ceil(rows.length / ps)); f.page = Math.min(f.page, pages);
  const page = rows.slice((f.page - 1) * ps, f.page * ps), sel = (k, label, opts) => `<select data-f="${k}" aria-label="${label}"><option value="">${label}</option>${opts.map(([val, l]) => `<option value="${val}" ${f[k] === val ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  const th = (k, l) => `<th><button class="sortb ${f.sort === k ? "on" : ""}" data-s="${k}">${l}${f.sort === k ? ic(f.dir === "asc" ? "up" : "down", 12) : ""}</button></th>`;
  v.innerHTML = `<div class="page-h"><div><h1>Kotak Masuk</h1><p class="muted">Semua ulasan & komentar dari Google, Instagram, dan TikTok dalam satu tempat.</p></div><div class="actions"><button class="btn" id="exp">${ic("download", 16)}Ekspor CSV</button></div></div>
  <div class="card"><div class="tabs" id="tabs">${[["semua", "Semua"], ["baru", "Baru"], ["tinggi", "Urgensi Tinggi"], ["terlambat", "Terlambat SLA"], ["saya", "Ditugaskan ke Saya"], ["selesai", "Selesai"]].map(([k, l]) => `<button data-t="${k}" class="${f.tab === k ? "on" : ""}">${l}<b>${counts[k]}</b></button>`).join("")}</div>
    <div class="filters"><label class="sbox">${ic("search", 16)}<input id="q" value="${esc(f.q)}" placeholder="Cari isi, nama, atau nomor tiket…"></label>${sel("platform", "Semua platform", Object.entries(PL))}${sel("urgency", "Semua urgensi", [["tinggi", "Tinggi"], ["sedang", "Sedang"], ["rendah", "Rendah"]])}${sel("sentiment", "Semua sentimen", [["negatif", "Negatif"], ["netral", "Netral"], ["positif", "Positif"]])}${sel("status", "Semua status", [["baru", "Baru"], ["diproses", "Diproses"], ["selesai", "Selesai"]])}
      ${(f.q || f.platform || f.urgency || f.sentiment || f.status) ? `<button class="btn ghost sm" id="reset">${ic("x", 14)}Reset</button>` : ""}</div>
    ${page.length ? `<div class="tw"><table class="tbl"><thead><tr>${th("urgensi", "Urgensi")}<th>Komplain</th><th>Sentimen</th><th>Unit</th><th>Status</th>${th("sla", "SLA")}${th("tanggal", "Masuk")}</tr></thead><tbody>${page.map(t => `<tr tabindex="0" data-id="${t.id}"><td>${urgBadge(t.urgency)}</td><td class="cm">${pfChip(t.platform)}<div><b>${esc(t.author)}</b><p>${esc(t.text)}</p></div></td><td>${sentBadge(t.sentiment)}</td><td class="sm">${esc(t.unit || "⚠ Perlu triase")}</td><td>${statBadge(t.status)}</td><td>${slaChip(t)}</td><td class="sm nw">${ago(t.date)}<small class="muted block">${t.id}</small></td></tr>`).join("")}</tbody></table></div>
    <div class="pager"><span class="muted sm">${(f.page - 1) * ps + 1}–${Math.min(rows.length, f.page * ps)} dari ${rows.length} tiket</span><div><button class="btn ghost sm" id="prev" ${f.page <= 1 ? "disabled" : ""}>${ic("left", 14)}Sebelumnya</button><span class="pn">${f.page} / ${pages}</span><button class="btn ghost sm" id="next" ${f.page >= pages ? "disabled" : ""}>Berikutnya${ic("right", 14)}</button></div></div>` : `<div class="emptyx">${ic("inbox", 40)}<b>Tidak ada komplain yang cocok</b><p class="muted">Ubah atau reset filter untuk melihat lebih banyak tiket.</p></div>`}</div>`;
  const re = () => viewInbox(v), set = (k, val) => { f[k] = val; f.page = 1; re(); };
  $$("#tabs button", v).forEach(b => b.onclick = () => set("tab", b.dataset.t)); $$(".filters select", v).forEach(s => s.onchange = () => set(s.dataset.f, s.value));
  let tm; $("#q", v).oninput = e => { clearTimeout(tm); tm = setTimeout(() => { f.q = e.target.value; f.page = 1; re(); const i = $("#q"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
  const r = $("#reset", v); if (r) r.onclick = () => { Object.assign(f, { q: "", platform: "", urgency: "", sentiment: "", status: "", page: 1 }); re(); };
  $$(".sortb", v).forEach(b => b.onclick = () => { const k = b.dataset.s; f.dir = f.sort === k && f.dir === "desc" ? "asc" : "desc"; f.sort = k; re(); });
  $$("tbody tr", v).forEach(tr => { const go = () => location.hash = "#/inbox/" + tr.dataset.id; tr.onclick = go; tr.onkeydown = e => e.key === "Enter" && go(); });
  const pv = $("#prev", v), nx = $("#next", v); if (pv) pv.onclick = () => { f.page--; re(); }; if (nx) nx.onclick = () => { f.page++; re(); }; $("#exp", v).onclick = () => exportCSV(rows, "kotak-masuk.csv");
}

/* ---------- Drawer detail tiket ---------- */
function closeDrawer(silent) { $("#drawerWrap").innerHTML = ""; document.body.classList.remove("drawer-open"); if (!silent && /#\/inbox\//.test(location.hash)) history.pushState(null, "", "#/inbox"), route(); }
function openDrawer(id) {
  const t = TICKETS.find(x => x.id === id); if (!t) { toast("Tiket tidak ditemukan", "bad"); return location.hash = "#/inbox"; }
  const rows = inboxList().rows, i = rows.findIndex(x => x.id === id), p = pct => `<div class="bar"><i style="width:${Math.min(100, pct)}%"></i></div>`, sp = slaPct(t), late = isLate(t);
  const staffOpts = STAFF.map(s => `<option ${t.assignee === s ? "selected" : ""}>${s}</option>`).join(""), unitOpts = UNITS.map(u => `<option ${t.unit === u ? "selected" : ""}>${u}</option>`).join("");
  $("#drawerWrap").innerHTML = `<div class="dscrim" id="dscrim"></div><aside class="drawer" role="dialog" aria-label="Detail tiket ${t.id}">
    <header class="dh"><div><div class="dh-t">${pfChip(t.platform)}<span class="mono">${t.id}</span>${statBadge(t.status)}</div><h3>${esc(t.author)} <small class="muted">${esc(t.handle)}</small></h3><p class="muted sm">${fmtDT(t.date)} WIB · ${PL[t.platform]}${t.rating ? ` · ${"★".repeat(t.rating)}${"☆".repeat(5 - t.rating)}` : ""}</p></div>
      <div class="dh-a"><button class="icon-btn" id="dPrev" ${i <= 0 ? "disabled" : ""} aria-label="Tiket sebelumnya">${ic("up", 16)}</button><button class="icon-btn" id="dNext" ${i < 0 || i >= rows.length - 1 ? "disabled" : ""} aria-label="Tiket berikutnya">${ic("down", 16)}</button><button class="icon-btn" id="dClose" aria-label="Tutup">${ic("x")}</button></div></header>
    <div class="db">
      <div class="quote">${esc(t.text)}<a class="lnk" href="#" onclick="toast('Tautan platform asli tersedia setelah integrasi backend');return false">${ic("ext", 13)}Buka di ${PL[t.platform]}</a></div>
      <section class="box"><h4>${ic("spark", 16)}Analisis AI</h4><div class="ai"><div><small>Sentimen</small>${sentBadge(t.sentiment)}</div><div><small>Urgensi</small>${urgBadge(t.urgency)}</div><div><small>Unit disarankan</small><b class="sm">${esc(t.unit || "Perlu triase manual")}</b></div><div><small>Keyakinan AI</small><b>${Math.round(t.conf * 100)}%</b>${p(t.conf * 100)}</div></div>
        <div class="tags">${t.topics.map(k => `<span>${esc(k)}</span>`).join("")}</div>${!t.unit ? `<p class="note warn">${ic("alert", 14)}Keyakinan AI rendah — mohon tentukan unit secara manual.</p>` : ""}</section>
      <section class="box"><h4>${ic("clock", 16)}SLA</h4><div class="slarow ${late ? "bad" : sp >= 50 ? "warn" : "ok"}">${slaChip(t)}<small class="muted">${t.due ? "Batas: " + fmtDT(t.due) : "Tiket selesai"}</small></div>${t.due ? `<div class="bar sla-bar ${late ? "bad" : sp >= 50 ? "warn" : "ok"}"><i style="width:${Math.min(100, sp)}%"></i></div>` : ""}</section>
      <section class="box"><h4>Penanganan</h4><div class="form3"><label>Status<select id="dStatus"><option value="baru" ${t.status === "baru" ? "selected" : ""}>Baru</option><option value="diproses" ${t.status === "diproses" ? "selected" : ""}>Sedang Diproses</option><option value="selesai" ${t.status === "selesai" ? "selected" : ""}>Selesai</option></select></label>
        <label>Penanggung jawab<select id="dAssign"><option value="">Belum ditugaskan</option>${staffOpts}</select></label><label>Unit<select id="dUnit"><option value="">Perlu triase</option>${unitOpts}</select></label></div></section>
      <section class="box"><h4>${ic("send", 16)}Balasan</h4><div class="rtool"><select id="tone"><option value="hangat">Nada hangat</option><option value="formal">Formal</option><option value="singkat">Singkat</option></select><button class="btn ghost sm" id="gen">${ic("spark", 14)}Buat balasan (AI)</button></div>
        <textarea id="reply" rows="5" placeholder="Tulis atau buat balasan. Balasan tidak pernah terkirim otomatis — salin lalu kirim lewat platform asli."></textarea>
        <div class="ract"><button class="btn ghost sm" id="copy">${ic("copy", 14)}Salin</button><button class="btn sm" id="sent">${ic("check", 14)}Tandai sudah dibalas</button></div>${t.urgency === "tinggi" ? `<p class="note bad">Urgensi tinggi: balasan wajib ditinjau senior sebelum digunakan.</p>` : ""}</section>
      <section class="box"><h4>Catatan internal</h4><div class="nrow"><input id="note" placeholder="Tulis catatan (tidak tampil publik)…"><button class="btn sm" id="addNote">Tambah</button></div></section>
      <section class="box"><h4>Riwayat penanganan</h4><ol class="tl">${t.timeline.slice().sort((a, b) => b.at - a.at).map(e => `<li class="${e.k}"><i></i><div><p>${esc(e.txt)}</p><small>${esc(e.who)} · ${fmtDT(e.at)}</small></div></li>`).join("")}</ol></section></div></aside>`;
  document.body.classList.add("drawer-open");
  const push = (txt, k = "st") => { t.timeline.push({ at: Date.now(), who: session.name, txt, k }); }, again = () => { paintBadge(); paintBell(); openDrawer(id); const v = $("#view"); if (/inbox/.test(location.hash)) viewInbox(v); };
  $("#dClose").onclick = $("#dscrim").onclick = () => closeDrawer();
  $("#dPrev").onclick = () => location.hash = "#/inbox/" + rows[i - 1].id; $("#dNext").onclick = () => location.hash = "#/inbox/" + rows[i + 1].id;
  $("#dStatus").onchange = e => { const s = e.target.value; if (s === t.status) return; push(`Status: ${t.status} → ${s}`, s === "selesai" ? "ok" : "st"); if (s !== "baru" && !t.firstResp) t.firstResp = Date.now(); t.status = s; t.due = s === "baru" ? t.date + SLA[t.urgency].first * 3600000 : s === "diproses" ? t.date + SLA[t.urgency].resolve * 3600000 : null; toast(`Status diubah ke ${s}`, "ok"); again(); };
  $("#dAssign").onchange = e => { t.assignee = e.target.value || null; push(`Ditugaskan ke ${t.assignee || "—"}`); toast("Penanggung jawab diperbarui", "ok"); again(); };
  $("#dUnit").onchange = e => { t.unit = e.target.value || null; push(`Unit diubah ke ${t.unit || "Perlu triase"} (manual)`); toast("Unit diperbarui", "ok"); again(); };
  $("#gen").onclick = () => { const tone = $("#tone").value, n = t.author.split(" ")[0], u = t.unit || "unit terkait";
    const body = t.sentiment === "positif" ? "Terima kasih banyak atas apresiasi dan kepercayaan Anda. Kami akan menyampaikannya kepada tim agar semangat melayani terus terjaga." : t.urgency === "tinggi" ? "Terima kasih telah menyampaikan hal ini dan mohon maaf atas ketidaknyamanan yang Anda rasakan. Laporan ini telah kami teruskan untuk ditinjau secara serius. Mohon hubungi kanal pengaduan resmi kami agar dapat kami tindaklanjuti." : `Terima kasih atas masukan Anda dan mohon maaf atas pengalaman yang kurang menyenangkan. Keluhan Anda telah kami teruskan ke ${u} untuk segera ditindaklanjuti.`;
    const txt = `${tone === "formal" ? "Yth. Bapak/Ibu," : "Halo " + n + ","}\n\n${tone === "singkat" ? body.split(". ")[0] + "." : body}\n\nSalam hangat,\nUnit Pengaduan Masyarakat ${APP_CONFIG.hospitalName}`, ta = $("#reply"); ta.value = ""; $("#gen").disabled = true; let k = 0;
    const iv = setInterval(() => { ta.value = txt.slice(0, k += 6); if (k >= txt.length) { clearInterval(iv); ta.value = txt; $("#gen").disabled = false; toast("Draf dibuat — mohon tinjau sebelum dipakai"); } }, 14); };
  $("#copy").onclick = () => { const v = $("#reply").value; if (!v) return toast("Belum ada balasan", "bad"); navigator.clipboard?.writeText(v); toast("Balasan disalin", "ok"); };
  $("#sent").onclick = () => { if (!$("#reply").value.trim()) return toast("Tulis atau buat balasan dahulu", "bad"); t.replied = true; t.timeline.push({ at: Date.now(), who: session.name, txt: "Balasan ditandai sudah dikirim", k: "ok" }); if (!t.firstResp) { t.firstResp = Date.now(); if (t.status === "baru") { t.status = "diproses"; t.due = t.date + SLA[t.urgency].resolve * 3600000; } } toast("Balasan ditandai terkirim", "ok"); again(); };
  $("#addNote").onclick = () => { const n = $("#note").value.trim(); if (!n) return; t.timeline.push({ at: Date.now(), who: session.name, txt: "Catatan: " + n, k: "note" }); toast("Catatan ditambahkan", "ok"); again(); };
}

/* ---------- Laporan ---------- */
function viewReports(v) {
  const L = scope(), done = L.filter(t => t.status === "selesai"), m = metrics(L), res = done.filter(t => t.timeline.length > 3), avgRes = res.length ? res.reduce((a, t) => a + (t.timeline[t.timeline.length - 1].at - t.date), 0) / res.length / 3600000 : 0;
  const mon = {}; L.forEach(t => { const d = new Date(t.date), k = d.getFullYear() * 12 + d.getMonth(); (mon[k] ??= { n: MON[d.getMonth()], total: 0, selesai: 0 }).total++; if (t.status === "selesai") mon[k].selesai++; });
  const ms = Object.keys(mon).sort().map(k => mon[k]), mx = Math.max(1, ...ms.map(x => x.total));
  const vbars = `<div class="vbars">${ms.map(x => `<div class="vb"><div class="vcol"><i class="a" style="height:${x.total / mx * 100}%"><em>${x.total}</em></i><i class="b" style="height:${x.selesai / mx * 100}%"></i></div><span>${x.n}</span></div>`).join("")}</div><div class="legend inl"><span><i style="background:var(--brand)"></i>Masuk</span><span><i style="background:var(--ink2)"></i>Selesai</span></div>`;
  const grp = (f, names) => Object.entries(L.reduce((o, t) => { const k = f(t); (o[k] ??= { a: 0, d: 0 }).a++; if (t.status === "selesai") o[k].d++; return o; }, {})).sort((a, b) => b[1].a - a[1].a).map(([k, x]) => `<tr><td>${esc(names ? names[k] : k)}</td><td class="r">${x.a}</td><td class="r">${x.d}</td><td><div class="bar sm"><i style="width:${x.d / x.a * 100}%"></i></div></td><td class="r"><b>${num(x.d / x.a * 100)}%</b></td></tr>`).join("");
  const tbl = (t, rows) => `<div class="card"><div class="ch"><h3>${t}</h3></div><table class="tbl mini"><thead><tr><th>Kategori</th><th class="r">Masuk</th><th class="r">Selesai</th><th>Progres</th><th class="r">%</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  v.innerHTML = `<div class="page-h"><div><h1>Laporan Kinerja Resolusi</h1><p class="muted">Ringkasan untuk rapat evaluasi dan akreditasi · periode ${S.period === 1 ? "hari ini" : S.period + " hari terakhir"}</p></div>
    <div class="actions"><div class="seg" id="segPeriod">${[[7, "7 hari"], [30, "30 hari"], [90, "90 hari"]].map(([d, l]) => `<button data-v="${d}" class="${S.period === d ? "on" : ""}">${l}</button>`).join("")}</div><button class="btn ghost" id="print">${ic("file", 16)}Cetak / PDF</button><button class="btn" id="exp">${ic("download", 16)}Ekspor CSV</button></div></div>
  <section class="kpis six">${[["Total masuk", num(m.total)], ["Selesai", num(done.length)], ["% Resolusi", num(m.total ? done.length / m.total * 100 : 0, 1) + "%"], ["Rata-rata respons", num(m.resp, 1) + " jam"], ["Rata-rata penyelesaian", num(avgRes, 1) + " jam"], ["Kepatuhan SLA", num(slaOk(L), 1) + "%"]].map(([l, x], i) => `<div class="card kpi plain" style="--i:${i}"><span class="muted sm">${l}</span><strong>${x}</strong></div>`).join("")}</section>
  <div class="grid"><div class="card c8"><div class="ch"><h3>Komplain masuk vs selesai per bulan</h3></div>${vbars}</div><div class="card c4"><div class="ch"><h3>Per Urgensi</h3></div>${Charts.donut(count(L, t => t.urgency), { tinggi: "#EF4444", sedang: "#F59E0B", rendah: "#10B981" }, { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" })}</div>
    <div class="c6">${tbl("Per Unit", grp(t => t.unit || "Perlu triase"))}</div><div class="c6">${tbl("Per Platform", grp(t => t.platform, PL))}</div></div>`;
  $$("#segPeriod button", v).forEach(b => b.onclick = () => { S.period = +b.dataset.v; viewReports(v); }); $("#print").onclick = () => print(); $("#exp").onclick = () => exportCSV(L, "laporan-komplain.csv");
}

/* ---------- Command palette ---------- */
function openPalette() {
  const w = $("#palette"); w.hidden = false; w.innerHTML = `<div class="pscrim"></div><div class="pal" role="dialog" aria-label="Pencarian cepat"><div class="pin">${ic("search", 18)}<input id="pq" placeholder="Cari tiket, nama, atau ketik nama halaman…" autocomplete="off"><kbd>Esc</kbd></div><ul id="pres"></ul><div class="pf-h"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span></div></div>`;
  let items = [], cur = 0; const pages = [["Dasbor", "#/dashboard", "home"], ["Kotak Masuk", "#/inbox", "inbox"], ["Laporan", "#/reports", "chart"], ["Ganti tema", "theme", "sun"], ["Keluar", "logout", "logout"]];
  const paint = () => { $("#pres").innerHTML = items.map((x, i) => `<li class="${i === cur ? "on" : ""}" data-i="${i}">${x.ico}<div><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</div></li>`).join("") || `<li class="none">Tidak ada hasil</li>`; $$("#pres li[data-i]").forEach(li => { li.onclick = () => run(items[+li.dataset.i]); li.onmousemove = () => { cur = +li.dataset.i; $$("#pres li").forEach((e, k) => e.classList.toggle("on", k === cur)); }; }); };
  const find = q => { q = q.toLowerCase(); items = pages.filter(p => p[0].toLowerCase().includes(q)).map(p => ({ t: p[0], go: p[1], ico: ic(p[2], 16), s: "Halaman" })); if (q.length > 1) items = items.concat(TICKETS.filter(t => (t.text + t.author + t.id).toLowerCase().includes(q)).slice(0, 6).map(t => ({ t: t.text.slice(0, 70), s: `${t.id} · ${t.author}`, go: "#/inbox/" + t.id, ico: pfChip(t.platform) }))); cur = 0; paint(); };
  const run = x => { if (!x) return; closePalette(); if (x.go === "theme") { $("#themeBtn").click(); } else if (x.go === "logout") { Auth.logout(); location.replace("index.html"); } else location.hash = x.go; };
  find(""); const i = $("#pq"); i.focus(); i.oninput = () => find(i.value);
  i.onkeydown = e => { if (e.key === "ArrowDown") { cur = Math.min(items.length - 1, cur + 1); paint(); e.preventDefault(); } else if (e.key === "ArrowUp") { cur = Math.max(0, cur - 1); paint(); e.preventDefault(); } else if (e.key === "Enter") run(items[cur]); };
  $(".pscrim", w).onclick = closePalette;
}
const closePalette = () => { $("#palette").hidden = true; $("#palette").innerHTML = ""; };
addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#palette").hidden ? openPalette() : closePalette(); }
  else if (e.key === "Escape") { if (!$("#palette").hidden) closePalette(); else if (document.body.classList.contains("drawer-open")) closeDrawer(); }
  else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
});

/* ---------- sesi, live feed, mulai ---------- */
["click", "keydown", "mousemove"].forEach(e => addEventListener(e, () => Auth.touch()));
setInterval(() => { if (!Auth.current()) location.replace("index.html"); }, 15000);
if (APP_CONFIG.liveFeedSeconds > 0) setInterval(() => {
  const tpl = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)], plat = ["google", "instagram", "tiktok"][Math.floor(Math.random() * 3)], name = NAMES[Math.floor(Math.random() * NAMES.length)], n = TICKETS.length + 1;
  const t = { id: "KMP-2026-" + String(n).padStart(5, "0"), platform: plat, author: name, handle: "@" + name.toLowerCase().replace(" ", "_"), text: tpl[0], sentiment: tpl[1], urgency: tpl[2], unit: tpl[3] === null ? null : UNITS[tpl[3]], topics: tpl[4], status: "baru", date: Date.now(), firstResp: null, due: Date.now() + SLA[tpl[2]].first * 3600000, assignee: null, rating: plat === "google" ? (tpl[1] === "positif" ? 5 : 2) : null, conf: .8, timeline: [], notes: [], replied: false };
  buildTimeline(t); TICKETS.unshift(t); S.unread++; paintBell(); paintBadge(); toast(`Tiket baru ${t.id} (${PL[plat]})${t.urgency === "tinggi" ? " — URGENSI TINGGI" : ""}`, t.urgency === "tinggi" ? "bad" : "info");
  if (!document.body.classList.contains("drawer-open") && !$("#drawerWrap").innerHTML) route();
}, APP_CONFIG.liveFeedSeconds * 1000);
renderShell(); addEventListener("hashchange", route); route();
