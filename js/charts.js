/* Grafik SVG tanpa pustaka (bekerja offline) */
const Charts = {
  spark(vals, color) {
    const W = 96, H = 32, max = Math.max(1, ...vals), x = i => i * W / Math.max(1, vals.length - 1), y = v => H - 3 - v / max * (H - 6);
    const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" "), id = "sp" + Math.random().toString(36).slice(2, 7);
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="0,${H} ${pts} ${W},${H}" fill="url(#${id})"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  },
  /* area chart interaktif: series=[{name,color,vals}] */
  area(el, labels, series, spikes = []) {
    const W = 720, H = 250, L = 34, R = 12, T = 12, B = 26, max = Math.max(4, ...series.flatMap(s => s.vals)), nice = Math.ceil(max / 4) * 4, n = labels.length;
    const x = i => L + i * (W - L - R) / Math.max(1, n - 1), y = v => H - B - v / nice * (H - T - B);
    const smooth = vals => vals.map((v, i) => { if (!i) return `M${x(i)},${y(v)}`; const cx = (x(i - 1) + x(i)) / 2; return `C${cx},${y(vals[i - 1])} ${cx},${y(v)} ${x(i)},${y(v)}`; }).join("");
    const grid = [0, 1, 2, 3, 4].map(k => `<line x1="${L}" x2="${W - R}" y1="${y(nice * k / 4)}" y2="${y(nice * k / 4)}" class="gl"/><text x="${L - 6}" y="${y(nice * k / 4) + 3}" text-anchor="end" class="gt">${nice * k / 4}</text>`).join("");
    const step = Math.ceil(n / 8), xl = labels.map((l, i) => i % step === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="gt">${l}</text>` : "").join("");
    const defs = series.map((s, k) => `<linearGradient id="ag${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".28"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`).join("");
    const paths = series.map((s, k) => `<path d="${smooth(s.vals)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)}Z" fill="url(#ag${k})"/><path d="${smooth(s.vals)}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" class="draw"/>`).join("");
    const sp = spikes.map(i => `<circle cx="${x(i)}" cy="${y(series[0].vals[i])}" r="6" class="spike"/><circle cx="${x(i)}" cy="${y(series[0].vals[i])}" r="11" class="spike-ring"/>`).join("");
    el.innerHTML = `<div class="chart-wrap"><svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Grafik tren komplain"><defs>${defs}</defs>${grid}${xl}${paths}${sp}<line class="xh" y1="${T}" y2="${H - B}" x1="0" x2="0" style="opacity:0"/>${series.map((s, k) => `<circle class="hd" r="4.5" fill="${s.color}" style="opacity:0" data-k="${k}"/>`).join("")}</svg><div class="tip" hidden></div></div>`;
    const svg = $("svg", el), tip = $(".tip", el), xh = $(".xh", svg), dots = $$(".hd", svg);
    svg.addEventListener("mousemove", e => {
      const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * W, i = Math.max(0, Math.min(n - 1, Math.round((px - L) / ((W - L - R) / Math.max(1, n - 1)))));
      xh.setAttribute("x1", x(i)); xh.setAttribute("x2", x(i)); xh.style.opacity = 1; dots.forEach(d => { d.setAttribute("cx", x(i)); d.setAttribute("cy", y(series[+d.dataset.k].vals[i])); d.style.opacity = 1; });
      tip.hidden = false; tip.innerHTML = `<b>${labels[i]}</b>${series.map(s => `<div><i style="background:${s.color}"></i>${s.name}<strong>${s.vals[i]}</strong></div>`).join("")}`;
      const left = x(i) / W * b.width; tip.style.left = Math.min(b.width - tip.offsetWidth - 4, Math.max(4, left + 12)) + "px"; tip.style.top = "8px";
    });
    svg.addEventListener("mouseleave", () => { xh.style.opacity = 0; dots.forEach(d => d.style.opacity = 0); tip.hidden = true; });
  },
  donut(data, colors, labels = {}, center = "") {
    const total = Object.values(data).reduce((a, b) => a + b, 0), R = 54, C = 2 * Math.PI * R; let off = 0;
    const arcs = Object.entries(data).map(([k, v]) => { const len = total ? v / total * C : 0, s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${colors[k]}" stroke-width="16" stroke-dasharray="${Math.max(0, len - 3)} ${C - Math.max(0, len - 3)}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" stroke-linecap="round"><title>${labels[k] || k}: ${v}</title></circle>`; off += len; return s; }).join("");
    const leg = Object.entries(data).map(([k, v]) => `<li><i style="background:${colors[k]}"></i><span>${esc(labels[k] || k)}</span><b>${total ? Math.round(v / total * 100) : 0}%</b><small>${v}</small></li>`).join("");
    return `<div class="donut"><svg viewBox="0 0 140 140" role="img"><circle r="${R}" cx="70" cy="70" fill="none" class="track" stroke-width="16"/>${arcs}<text x="70" y="68" text-anchor="middle" class="dn">${center || total}</text><text x="70" y="85" text-anchor="middle" class="ds">total</text></svg><ul class="legend">${leg}</ul></div>`;
  },
  gauge(pct, label) {
    const R = 70, C = Math.PI * R, v = Math.max(0, Math.min(100, pct)), col = v >= 90 ? "var(--ok)" : v >= 75 ? "var(--warn)" : "var(--bad)";
    return `<div class="gauge"><svg viewBox="0 0 180 105"><path d="M20,90 A70,70 0 0 1 160,90" fill="none" class="track" stroke-width="14" stroke-linecap="round"/><path d="M20,90 A70,70 0 0 1 160,90" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - v / 100)}" class="gfill"/><line x1="${20 + 140 * .9}" y1="38" x2="${20 + 140 * .9}" y2="0" stroke="none"/></svg><div class="gv"><strong>${num(v, 1)}%</strong><span>${label}</span></div></div><div class="gtarget"><i style="left:90%"></i><small>Target ≥ 90%</small></div>`;
  },
  bars(data, max) {
    const e = Object.entries(data).sort((a, b) => b[1] - a[1]), m = max || (e[0] ? e[0][1] : 1);
    return e.map(([k, v], i) => `<div class="hbar" style="--d:${i * 40}ms"><span>${esc(k)}</span><div class="btrack"><i style="width:${v / m * 100}%"></i></div><b>${v}</b></div>`).join("") || `<p class="empty">Belum ada data</p>`;
  },
  heat(grid) {
    const max = Math.max(1, ...grid.flat());
    return `<div class="heat"><div class="hh">${Array.from({ length: 24 }, (_, h) => `<span>${h % 3 === 0 ? p2(h) : ""}</span>`).join("")}</div>${grid.map((row, d) => `<div class="hr"><em>${DAYS[d].slice(0, 3)}</em>${row.map((v, h) => `<i title="${DAYS[d]} ${p2(h)}.00 — ${v} komplain" style="--a:${(v / max).toFixed(2)}"></i>`).join("")}</div>`).join("")}</div>`;
  },
  cloud(words) {
    const max = Math.max(...words.map(w => w[1])), min = Math.min(...words.map(w => w[1])), pal = ["var(--brand)", "var(--ink2)", "var(--bad)", "var(--accent)"];
    return `<div class="cloud">${[...words].sort(() => 0).sort((a, b) => a[0].localeCompare(b[0])).map(([w, c], i) => `<button data-w="${esc(w)}" title="${c} komplain" style="font-size:${12 + (c - min) / Math.max(1, max - min) * 20}px;color:${pal[i % 4]}">${esc(w)}</button>`).join("")}</div>`;
  }
};
