"use strict";
// Small dependency-free charts. All text is set with textContent because labels come from the web.
const NS = "http://www.w3.org/2000/svg";
const el = (t, a = {}, ...kids) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); for (const c of kids) n.append(c); return n; };
const fmt = v => v && Math.abs(v) < 1 ? +v.toFixed(3) + "" : Math.abs(v) >= 1e6 ? +(v / 1e6).toFixed(1) + "M" : Math.abs(v) >= 1e4 ? Math.round(v / 1e3) + "K" : v.toLocaleString("en-GB", { maximumFractionDigits: 1 });
const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const label = (d, s) => s.yearly ? d.slice(0, 4) : s.id.startsWith("arxiv") ? `Q${(+d.slice(5, 7) + 2) / 3} ${d.slice(0, 4)}` : `${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
const tip = document.getElementById("tip");
function showTip(x, y, rows) {
  tip.replaceChildren(...rows.map(([v, l]) => { const p = document.createElement("div"), b = document.createElement("b"); b.textContent = v; p.append(b, " " + l); return p; }));
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.min(innerWidth - r.width - 8, x + 14) + "px"; tip.style.top = Math.max(8, y - r.height - 12) + "px";
}
const hideTip = () => { tip.hidden = true; };
function ticks(max, n = 4) { const p = 10 ** Math.floor(Math.log10(max / n)), s = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => max / k <= n) || 10 * p; const out = []; for (let v = 0; v <= max * 1.001; v += s) out.push(+v.toFixed(6)); return out; }

// Lines over time. One series fills the card; several share one axis and are named at their ends.
function lineChart(list, { w = 260, h = 150, names = false } = {}) {
  const L = 34, R = names ? 158 : 10, T = 8, B = 20, dates = [...new Set(list.flatMap(s => s.pts.map(p => p[0])))].sort();
  const max = Math.max(...list.flatMap(s => s.pts.map(p => p[1]))) || 1, tk = ticks(max), top = Math.max(max, tk.at(-1));
  const x = d => L + (w - L - R) * dates.indexOf(d) / Math.max(1, dates.length - 1), y = v => T + (h - T - B) * (1 - v / top);
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, tabindex: 0, role: "img", "aria-label": list.map(s => `${s.title}: ${fmt(s.pts.at(-1)[1])} in ${label(s.pts.at(-1)[0], s)}`).join(". ") });
  for (const v of tk) svg.append(el("line", { x1: L, x2: w - R, y1: y(v), y2: y(v), stroke: "var(--line)" }), Object.assign(el("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }), { textContent: fmt(v) }));
  const yrs = dates.filter((d, i) => i === 0 || d.slice(0, 4) !== dates[i - 1].slice(0, 4)), step = Math.ceil(yrs.length / (names ? 8 : 4));
  yrs.filter((_, i) => i % step === 0).forEach(d => svg.append(Object.assign(el("text", { x: x(d), y: h - 4, "text-anchor": d === dates[0] ? "start" : "middle" }), { textContent: d.slice(0, 4) })));
  const ends = [];
  list.forEach((s, i) => {
    const strong = i === 0, P = s.pts.map(p => [x(p[0]), y(p[1])]), solid = s.partial ? P.slice(0, -1) : P, e = P.at(-1);
    if (list.length === 1) {
      const id = "dots-" + s.id;
      svg.append(el("defs", {}, el("pattern", { id, width: 4, height: 4, patternUnits: "userSpaceOnUse" }, el("circle", { cx: 1, cy: 1, r: .55, fill: "var(--mute)" }))),
        el("path", { d: `M${P.map(p => p.join()).join("L")}L${e[0]},${y(0)}L${P[0][0]},${y(0)}Z`, fill: `url(#${id})`, opacity: .5 }));
    }
    const st = { fill: "none", stroke: strong ? "var(--ink)" : "#9A9284", "stroke-width": strong && names ? 2.6 : 2, "stroke-linejoin": "round", "stroke-linecap": "round" };
    svg.append(el("path", { d: "M" + solid.map(p => p.join()).join("L"), ...st }));
    if (s.partial) svg.append(el("path", { d: `M${P.at(-2).join()}L${e.join()}`, ...st, "stroke-dasharray": "2 4" }));
    ends.push({ s, e, strong });
  });
  let last = -99;
  ends.sort((a, b) => a.e[1] - b.e[1]).forEach(({ s, e, strong }) => {
    const hot = strong ? "var(--vio)" : "#9A9284";
    if (strong) svg.append(el("circle", { cx: e[0], cy: e[1], r: 9, fill: "var(--glow)", style: "filter:blur(3px)" }));
    svg.append(el("circle", { cx: e[0], cy: e[1], r: 4, fill: s.partial ? "var(--bg)" : hot, stroke: s.partial ? hot : "var(--bg)", "stroke-width": 2 }));
    if (names) {
      const ly = last = Math.max(e[1], last + 17);
      svg.append(el("path", { d: `M${e[0] + 6},${e[1]}L${e[0] + 14},${ly}`, stroke: "var(--line)", fill: "none" }), Object.assign(el("text", { x: e[0] + 18, y: ly + 4, class: strong ? "lab" : "" }), { textContent: s.short || s.title }));
    }
  });
  const hair = el("line", { y1: T, y2: h - B, stroke: "var(--mute)", visibility: "hidden" }); svg.append(hair);
  let at = dates.length - 1;
  const show = i => {
    at = Math.max(0, Math.min(dates.length - 1, i)); const d = dates[at], r = svg.getBoundingClientRect();
    hair.setAttribute("x1", x(d)); hair.setAttribute("x2", x(d)); hair.setAttribute("visibility", "visible");
    showTip(r.left + x(d) * r.width / w, r.top + r.height * .45, list.map(s => [s, s.pts.find(p => p[0] === d)]).filter(a => a[1]).map(([s, p]) => [fmt(p[1]), (names ? s.short + ", " : "") + label(d, s) + (s.partial && p === s.pts.at(-1) ? " so far" : "")]));
  };
  const off = () => { hair.setAttribute("visibility", "hidden"); hideTip(); };
  svg.addEventListener("pointermove", e => { const r = svg.getBoundingClientRect(); show(Math.round(((e.clientX - r.left) * w / r.width - L) / (w - L - R) * (dates.length - 1))); });
  svg.addEventListener("pointerleave", off); svg.addEventListener("blur", off); svg.addEventListener("focus", () => show(at));
  svg.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(at + k); } });
  return svg;
}

// Ranked horizontal bars: [{name, v, text, tip}]
function barChart(rows, { w = 260, max } = {}) {
  const rh = 27, h = rows.length * rh + 2, m = max || Math.max(...rows.map(r => r.v)) || 1, svg = el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": rows.map(r => `${r.name} ${r.text}`).join(", ") });
  rows.forEach((r, i) => {
    const y = i * rh, bw = Math.max(3, (w - 62) * r.v / m), g = el("g", { tabindex: 0 });
    const name = Object.assign(el("text", { x: 0, y: y + 10 }), { textContent: r.name.length > 40 ? r.name.slice(0, 39) + "…" : r.name });
    const bar = el("path", { d: `M0,${y + 14}h${bw - 3}a3,3 0 0 1 3,3v2a3,3 0 0 1 -3,3h-${bw - 3}z`, fill: "var(--ink)", opacity: .82 });
    g.append(el("rect", { x: 0, y, width: w, height: rh, fill: "transparent" }), name, bar, Object.assign(el("text", { x: bw + 6, y: y + 22, class: "lab" }), { textContent: r.text }));
    const on = () => { const b = g.getBoundingClientRect(); bar.setAttribute("opacity", 1); showTip(b.left + 40, b.top, [[r.text, r.tip || r.name]]); }, off = () => { bar.setAttribute("opacity", .82); hideTip(); };
    g.addEventListener("pointerenter", on); g.addEventListener("focus", on); g.addEventListener("pointerleave", off); g.addEventListener("blur", off);
    svg.append(g);
  });
  return svg;
}
