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

// One series over time. An unfinished last period is dashed with an open circle.
function lineChart(s, { w = 420, h = 210 } = {}) {
  const L = 40, R = 12, T = 10, B = 22, pts = s.pts, max = Math.max(...pts.map(p => p[1])) || 1, tk = ticks(max), top = Math.max(max, tk.at(-1));
  const x = i => L + (w - L - R) * i / Math.max(1, pts.length - 1), y = v => T + (h - T - B) * (1 - v / top), P = pts.map((p, i) => [x(i), y(p[1])]), e = P.at(-1), id = "dots-" + s.id;
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, tabindex: 0, role: "img", "aria-label": `${s.title}: ${fmt(pts.at(-1)[1])} in ${label(pts.at(-1)[0], s)}` });
  for (const v of tk) svg.append(el("line", { x1: L, x2: w - R, y1: y(v), y2: y(v), stroke: "var(--line)" }), Object.assign(el("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }), { textContent: fmt(v) }));
  const yrs = pts.map((p, i) => i).filter(i => i === 0 || pts[i][0].slice(0, 4) !== pts[i - 1][0].slice(0, 4)), step = Math.ceil(yrs.length / 6);
  yrs.filter((_, i) => i % step === 0).forEach(i => svg.append(Object.assign(el("text", { x: x(i), y: h - 4, "text-anchor": i ? "middle" : "start" }), { textContent: pts[i][0].slice(0, 4) })));
  const st = { fill: "none", stroke: "var(--ink)", "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" };
  svg.append(el("defs", {}, el("pattern", { id, width: 4, height: 4, patternUnits: "userSpaceOnUse" }, el("circle", { cx: 1, cy: 1, r: .6, fill: "var(--acc)" }))),
    el("path", { d: `M${P.map(p => p.join()).join("L")}L${e[0]},${y(0)}L${P[0][0]},${y(0)}Z`, fill: `url(#${id})`, opacity: .55 }), el("path", { d: "M" + (s.partial ? P.slice(0, -1) : P).map(p => p.join()).join("L"), ...st }));
  if (s.partial) svg.append(el("path", { d: `M${P.at(-2).join()}L${e.join()}`, ...st, "stroke-dasharray": "2 4" }));
  svg.append(el("circle", { cx: e[0], cy: e[1], r: 10, fill: "var(--glow)", style: "filter:blur(3px)" }), el("circle", { cx: e[0], cy: e[1], r: 4, fill: s.partial ? "var(--bg)" : "var(--acc)", stroke: s.partial ? "var(--acc)" : "var(--bg)", "stroke-width": 2 }));
  const hair = el("line", { y1: T, y2: h - B, stroke: "var(--mute)", visibility: "hidden" }); svg.append(hair);
  let at = pts.length - 1;
  const show = i => {
    at = Math.max(0, Math.min(pts.length - 1, i)); const r = svg.getBoundingClientRect();
    hair.setAttribute("x1", x(at)); hair.setAttribute("x2", x(at)); hair.setAttribute("visibility", "visible");
    showTip(r.left + x(at) * r.width / w, r.top + r.height * .45, [[fmt(pts[at][1]), label(pts[at][0], s) + (s.partial && at === pts.length - 1 ? " so far" : "")]]);
  };
  const off = () => { hair.setAttribute("visibility", "hidden"); hideTip(); };
  svg.addEventListener("pointermove", e => { const r = svg.getBoundingClientRect(); show(Math.round(((e.clientX - r.left) * w / r.width - L) / (w - L - R) * (pts.length - 1))); });
  svg.addEventListener("pointerleave", off); svg.addEventListener("blur", off); svg.addEventListener("focus", () => show(at));
  svg.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(at + k); } });
  return svg;
}

// Ranked horizontal bars: [{name, v, text, tip, go}]
function barChart(rows, { w = 420, max } = {}) {
  const rh = 30, h = rows.length * rh + 2, m = max || Math.max(...rows.map(r => r.v)) || 1, svg = el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": rows.map(r => `${r.name} ${r.text}`).join(", ") });
  rows.forEach((r, i) => {
    const y = i * rh, bw = Math.max(3, (w - 62) * r.v / m), g = el("g", { tabindex: 0, ...(r.go ? { style: "cursor:pointer", role: "button" } : {}) });
    const name = Object.assign(el("text", { x: 0, y: y + 10 }), { textContent: r.name.length > 58 ? r.name.slice(0, 57) + "…" : r.name });
    const bar = el("path", { d: `M0,${y + 14}h${bw - 3}a3,3 0 0 1 3,3v2a3,3 0 0 1 -3,3h-${bw - 3}z`, fill: "var(--ink)", opacity: .82 });
    g.append(el("rect", { x: 0, y, width: w, height: rh, fill: "transparent" }), name, bar, Object.assign(el("text", { x: bw + 6, y: y + 22, class: "lab" }), { textContent: r.text }));
    const on = () => { const b = g.getBoundingClientRect(); bar.setAttribute("opacity", 1); showTip(b.left + 40, b.top, [[r.text, r.tip || r.name]]); }, off = () => { bar.setAttribute("opacity", .82); hideTip(); };
    g.addEventListener("pointerenter", on); g.addEventListener("focus", on); g.addEventListener("pointerleave", off); g.addEventListener("blur", off);
    if (r.go) { g.addEventListener("click", r.go); g.addEventListener("keydown", e => { if (e.key === "Enter") r.go(); }); }
    svg.append(g);
  });
  return svg;
}
