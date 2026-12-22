"use strict";
const $ = s => document.querySelector(s);
const h = (t, a, ...kids) => { const n = document.createElement(t); for (const k in a || {}) k.startsWith("on") ? n.addEventListener(k.slice(2), a[k]) : a[k] === true ? n.setAttribute(k, "") : a[k] != null && a[k] !== false && n.setAttribute(k, a[k]); n.append(...kids.flat().filter(c => c != null && c !== false)); return n; };
const link = (u, ...kids) => h("a", { href: /^https?:\/\//.test(u) ? u : "#", target: "_blank", rel: "noopener noreferrer" }, ...kids);

const PERIODS = [["last", "Last refresh"], ["2", "2 days"], ["7", "7 days"], ["30", "30 days"], ["all", "All"]];
const TYPES = { benchmark: ["Benchmark", "BENCH", "Bench"], launch: ["Launch", "LAUNCH", "Launches"], funding: ["Funding", "FUND", "Funding"], company: ["Company", "COMPANY", "Companies"], deployment: ["In use", "IN USE", "In use"], paper: ["Paper", "PAPER", "Papers"], article: ["Article", "ARTICLE", "Articles"], post: ["Post", "POST", "Posts"], opinion: ["Opinion", "OPINION", "Opinion"] };
const STAGES = { concept: "Concept", cad: "CAD", sim: "Simulation", electronics: "Electronics", materials: "Materials", process: "Process planning", production: "Production", inspect: "Inspection", build: "Construction", endtoend: "End to end" };
const MAT = { research: "Research", product: "Product", production: "In production" };
const cap = s => s && s[0].toUpperCase() + s.slice(1);

let DB = { items: [], refreshes: [], sources: [] }, CH = { series: [] }, codes = {}, list = [], sel = 0, over = [], local = false;
const S = { per: "7", type: "", stage: "", q: "", also: true, tag: null, was: "7" };

const day = d => `${+d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]}`;
const longDay = (d, o) => new Date(d + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", ...o });
const stamp = s => new Date(s).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const code = n => codes[n] || n.replace(/^(www|blog|news)\./, "").replace(/\.[a-z]{2,4}$/, "").replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
const dot = i => DB.refreshes.length > 1 && i.r === DB.refreshes[0].at && h("span", { class: "new", title: "New in the last refresh" });
const money = i => i.amt ? `$${fmt(i.amt)}${i.amt >= 1000 ? "" : "M"}${i.round ? " " + i.round : ""}` : "";
const signal = i => [i.sig?.hn && `${i.sig.hn} Hacker News points`, i.sig?.likes && `${i.sig.likes} likes`, i.sig?.up > 4 && `${i.sig.up} Hugging Face upvotes`, i.acc && `${i.acc} company`].filter(Boolean).join(", ");

function items(anyType) {
  const cut = +S.per ? new Date(Date.now() - S.per * 864e5).toISOString().slice(0, 10) : "", q = S.q.toLowerCase().split(/\s+/).filter(Boolean);
  return DB.items.filter(i => (S.per !== "last" || i.r === DB.refreshes[0]?.at) && i.d >= cut && (anyType || !S.type || i.type === S.type) && (!S.stage || i.stage === S.stage) && (S.also || i.tier === "main")
    && (!S.tag || i[S.tag.k].some(v => v.toLowerCase() === S.tag.v.toLowerCase())) && q.every(w => i.hay.includes(w)))
    .sort((a, b) => b.d.localeCompare(a.d) || !!a.undated - !!b.undated);
}

// ---------- Related: shared companies and benchmarks first, then rare topics and wording in common ----------
const STOP = new Set("the and for with that this from into its are was has have can using uses use based new model models system systems method methods paper data company says said which their than more not but all via how show shows across between under over also only when where what each per one two three first both they them been being other such while our through without within ai".split(" "));
let topicW = {}, wordN = {};
function index() {
  const n = DB.items.length, t = {}; wordN = {};
  for (const i of DB.items) {
    i.topics ||= []; i.cos ||= [];
    i.hay = [i.head, i.facts, ...i.cos, ...i.topics, ...i.src.map(s => s.n)].join(" ").toLowerCase();
    i.words = new Set((i.head + " " + i.facts).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g)?.filter(w => !STOP.has(w)));
    i.words.forEach(w => wordN[w] = (wordN[w] || 0) + 1); i.topics.forEach(x => t[x] = (t[x] || 0) + 1);
  }
  topicW = Object.fromEntries(Object.entries(t).map(([k, c]) => [k, Math.log(n / c)]));
  for (const i of DB.items) { i.norm = 0; i.words.forEach(w => { if (wordN[w] > 1) i.norm += Math.log(n / wordN[w]) ** 2; }); i.norm = Math.sqrt(i.norm) || 1; }
}
function related(i) {
  const n = DB.items.length, low = i.cos.map(c => c.toLowerCase()), bench = new Set(i.scores.map(s => s.benchmark.toLowerCase())), same = [], like = [];
  for (const o of DB.items) {
    if (o === i) continue;
    const cos = o.cos.filter(c => low.includes(c.toLowerCase())), b = o.scores.find(s => bench.has(s.benchmark.toLowerCase())), top = o.topics.filter(t => i.topics.includes(t));
    let dotp = 0; for (const w of i.words) if (o.words.has(w)) dotp += Math.log(n / wordN[w]) ** 2;
    const text = dotp / (i.norm * o.norm), score = (b ? 6 : 0) + top.reduce((a, t) => a + topicW[t], 0) + 14 * text + (o.stage === i.stage ? .4 : 0) + (o.tier === "main" ? .4 : 0);
    if (cos.length) same.push({ o, score: score + 5 * cos.length, why: cos.join(", ") });
    else if (b || text > .16 || (top.length && score > 3.6)) like.push({ o, score, why: b ? `Same benchmark, ${b.benchmark}` : top.length ? cap(top.join(", ")) : "Similar wording" });
  }
  const best = (l, k) => l.sort((a, b) => b.score - a.score).slice(0, k);
  return { same: best(same, 5), like: best(like, 7) };
}

// ---------- List ----------
function drawList() {
  let d = ""; const out = [];
  list.forEach((i, n) => {
    if (i.d !== d) out.push(h("div", { class: "day", role: "presentation" }, longDay(d = i.d, { weekday: "long" })));
    out.push(h("div", { class: "row " + i.tier, role: "option", id: "r" + n, "aria-selected": String(n === sel), "data-n": n },
      h("span", { class: "n" }, n + 1 + ")"), h("span", { class: "d" }, day(i.d)), h("span", { class: "c" }, code(i.src[0].n)), h("span", { class: "k" }, TYPES[i.type][1]), h("span", { class: "t" }, dot(i), i.head), h("span", { class: "s" }, STAGES[i.stage])));
  });
  $("#list").replaceChildren(...(out.length ? out : [h("p", { class: "empty" }, DB.refreshes.length ? "Nothing matches these filters." : "No data yet. Press Refresh.")]));
}
function pick(n, show) {
  if (!list[n]) return;
  $("#r" + sel)?.setAttribute("aria-selected", "false"); sel = n; over = [];
  const r = $("#r" + n); r.setAttribute("aria-selected", "true"); r.scrollIntoView({ block: "nearest" }); $("#list").setAttribute("aria-activedescendant", "r" + n);
  drawPane(show);
}
const openSource = () => { const i = over.at(-1) || list[sel]; if (i?.src) open(i.src[0].u, "_blank", "noopener"); };
const rowOf = e => list[e.target.closest(".row")?.dataset.n];
$("#list").addEventListener("click", e => { if (rowOf(e)) pick(+e.target.closest(".row").dataset.n, true); });
$("#list").addEventListener("dblclick", e => { if (rowOf(e)) openSource(); });
$("#list").addEventListener("pointerover", e => {
  const c = e.target.closest(".c"), i = c && rowOf(e); if (!i) return hideTip();
  const r = c.getBoundingClientRect(), more = i.src.slice(1).map(s => s.n);
  showTip(r.left - 14, r.top + 6, [[i.src[0].n === "X" ? "X (formerly Twitter)" : i.src[0].n, ""], ...(more.length ? [["", "Also: " + [...new Set(more)].join(", ")]] : [])]);
});
$("#list").addEventListener("pointerleave", hideTip);
$("#rows").addEventListener("scroll", hideTip, { passive: true });

// ---------- Details: the selected line, or whatever was opened on top of it ----------
function drawPane(show) {
  const top = over.at(-1), i = top || list[sel], p = $("#pane");
  p.replaceChildren(h("div", { class: "nav" }, over.length > 0 && h("button", { onclick: back }, over.length > 1 || !list[sel] ? "← Back" : `← Back to ${sel + 1})`), h("button", { class: "close", onclick: () => { over = []; p.classList.remove("open"); } }, "Close")), ...(!i ? [] : i.draw ? i.draw().filter(Boolean) : detail(i)));
  p.scrollTop = 0; if (show) p.classList.add("open");
  document.querySelectorAll("#tick button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === top?.id && !!top?.draw)));
  hideTip();
}
const push = x => { over.push(x); drawPane(true); $("#pane").focus({ preventScroll: true }); };
const back = () => { over.pop(); drawPane(true); };
let relNow = [];
function detail(i) {
  const { same, like } = related(i); relNow = [...same, ...like];
  const tag = (k, v) => () => { S.was = S.tag ? S.was : S.per; S.tag = { k, v }; S.per = "all"; S.type = S.stage = S.q = ""; S.also = true; go(); };
  const rel = (r, n) => h("button", { class: "rel", onclick: () => push(r.o) }, h("span", {}, n < 9 ? n + 1 : ""), h("span", {}, r.o.head), h("small", {}, `${day(r.o.d)}, ${TYPES[r.o.type][0].toLowerCase()}. ${r.why}`));
  const facts = [["Date", i.undated ? "Listed, undated" : longDay(i.d, { year: "numeric" })], ["Type", TYPES[i.type][0]], ["Stage", STAGES[i.stage]], ["Maturity", MAT[i.mat]], ["Evidence", cap(i.ev)], ["Round", money(i)],
    ["Companies", i.cos.length && i.cos.flatMap((c, n) => [n ? ", " : "", h("button", { class: "co", title: `Show everything about ${c}`, onclick: tag("cos", c) }, c)])], ["Signal", signal(i)], ["Sources", i.src.map(s => h("div", {}, link(s.u, s.n)))]];
  return [h("h2", {}, i.head), i.facts && h("p", { class: "lead" }, i.facts), i.topics.length > 0 && h("div", { class: "chips" }, i.topics.map(t => h("button", { class: "chip", title: `Show everything on ${t}`, onclick: tag("topics", t) }, t))),
    h("dl", {}, facts.filter(r => r[1]).flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)])),
    relNow.length > 0 && h("h3", {}, "Related"), same.length > 0 && h("p", { class: "grp" }, "Same company"), ...same.map(rel), like.length > 0 && h("p", { class: "grp" }, "Same subject"), ...like.map((r, n) => rel(r, n + same.length)),
    h("p", { class: "keys" }, "j k move, Enter opens the source, 1 to 9 opens a related item, b goes back, / searches, t changes theme")].filter(Boolean);
}

// ---------- Charts ----------
function change(s) {
  const p = s.partial ? s.pts.slice(0, -1) : s.pts, a = p.at(-1), b = p.find(x => x[0] === `${a[0].slice(0, 4) - 1}${a[0].slice(4)}`);
  if (!b || !b[1]) return "";
  const pp = s.unit.startsWith("%"), v = pp ? a[1] - b[1] : 100 * (a[1] / b[1] - 1);
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}${pp ? " pts" : "%"} in a year`;
}
const table = (head, rows) => h("details", {}, h("summary", {}, "All data"), h("div", { class: "tbl" }, h("table", {}, h("tr", {}, head.map(c => h("th", {}, c))), rows.map(r => h("tr", {}, r.map(c => h("td", {}, c)))))));
const last = s => s.partial ? s.pts.at(-2) : s.pts.at(-1);
const seriesFig = s => h("div", { class: "fig" }, h("h2", {}, s.title), h("div", { class: "mute" }, s.unit), lineChart(s), h("div", { class: "cap" }, h("span", {}, h("b", {}, fmt(last(s)[1])), " " + label(last(s)[0], s)), h("span", {}, change(s))),
  h("p", { style: "margin-top:14px" }, s.note), h("p", {}, "Source: ", link(s.src.u, s.src.n)), table(["Period", s.unit], s.pts.slice().reverse().map(x => [label(x[0], s), fmt(x[1])])));
function benchmarks() {
  const by = {};
  for (const i of DB.items) for (const s of i.scores) if (!/highest|lowest|average|range|\bagents\b/i.test(s.system)) ((by[s.benchmark + "|" + s.unit] ||= { name: s.benchmark, unit: s.unit, i, rows: {} }).rows[s.system] ??= s.value);
  return Object.values(by).map(b => { const pct = /^(%|percent)/.test(b.unit); return { ...b, pct, rows: Object.entries(b.rows).map(([name, v]) => ({ name, v, text: fmt(v) + (pct ? "%" : "") })).sort((a, c) => c.v - a.v) }; }).filter(b => b.rows.length > 1).sort((a, b) => b.i.d.localeCompare(a.i.d));
}
const benchFig = b => h("div", { class: "fig" }, h("h2", {}, b.name), h("div", { class: "mute" }, `${b.pct ? "Score, %" : cap(b.unit)}, reported ${day(b.i.d)}`), barChart(b.rows, { max: b.pct ? 100 : 0 }), h("p", {}, h("button", { class: "co", onclick: () => push(b.i) }, "Open the entry"), ", or the source: ", link(b.i.src[0].u, b.i.src[0].n)));
function roundsFig() {
  const f = DB.items.filter(i => i.type === "funding" && i.amt).sort((a, b) => b.amt - a.amt);
  return h("div", { class: "fig" }, h("h2", {}, "Largest rounds"), h("div", { class: "mute" }, "US$ million, rounds stated in dollars"), barChart(f.slice(0, 12).map(i => ({ name: i.cos[0] || i.head, v: i.amt, text: `$${fmt(i.amt)}M`, tip: i.head, go: () => push(i) }))), table(["Company", "Round", "Date"], f.map(i => [link(i.src[0].u, i.cos[0] || i.head), money(i), day(i.d)])));
}
function drawTick() {
  const open = (id, draw) => () => { over = []; push({ id, draw }); }, btn = (id, draw, ...t) => h("button", { "data-id": id, "aria-pressed": "false", onclick: open(id, draw) }, ...t), b = benchmarks(), n = DB.items.filter(i => i.type === "funding" && i.amt).length;
  $("#tick").replaceChildren(...[n > 1 && btn("rounds", () => [roundsFig()], "Largest rounds", h("b", {}, n)), b.length > 0 && btn("bench", () => b.map(benchFig), "Benchmark scores", h("b", {}, b.length)), ...CH.series.map(s => btn(s.id, () => [seriesFig(s)], s.title, h("b", {}, fmt(last(s)[1])), " " + change(s)))].filter(Boolean));
}

// ---------- Page ----------
function render() {
  const press = (on, fn, ...t) => h("button", { "aria-pressed": String(on), onclick: () => { fn(); go(); } }, ...t);
  const pool = items(true); if ($("#q").value !== S.q) $("#q").value = S.q;
  $("#filters").replaceChildren(h("div", { class: "seg" }, PERIODS.map(([k, n]) => press(S.per === k, () => S.per = k, n))),
    h("div", { class: "seg" }, press(!S.type, () => S.type = "", `All types ${pool.length}`), Object.entries(TYPES).map(([k, [, , n]]) => press(S.type === k, () => S.type = k, `${n} ${pool.filter(i => i.type === k).length}`))),
    h("select", { "aria-label": "Stage", onchange: e => { S.stage = e.target.value; go(); } }, h("option", { value: "" }, "All stages"), Object.entries(STAGES).map(([k, n]) => h("option", { value: k, selected: S.stage === k }, n))),
    h("div", { class: "seg" }, press(S.also, () => S.also = !S.also, "Minor items")),
    ...(S.tag ? [h("button", { class: "chip", title: "Remove this filter", onclick: () => { S.tag = null; S.per = S.was; go(); } }, `${S.tag.v} ×`)] : []));
  list = items(); drawList(); drawPane();
}
const go = () => { sel = 0; over = []; $("#pane").classList.remove("open"); render(); $("#rows").scrollTop = 0; };
function status(line) {
  const R = DB.refreshes[0], bad = R?.failed || [];
  $("#status").replaceChildren(h("span", {}, line || (R ? `Refreshed ${stamp(R.at)}` : "")), ...(!line && bad.length ? [h("span", { title: `${bad.join(", ")}. Retried on the next refresh.` }, `${bad.length} of ${DB.sources.length} sources not read`)] : []), ...(local ? [h("button", { id: "refresh", disabled: !!line, onclick: refresh }, line ? "Refreshing" : "Refresh")] : []));
}
async function data() {
  const get = async u => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw r.status; return r.json(); };
  [DB, CH] = await Promise.all([get("data/items.json").catch(() => DB), get("data/series.json").catch(() => CH)]);
  codes = Object.fromEntries(DB.sources.map(s => [s.name, s.code])); index(); drawTick();
  const R = DB.refreshes[0]; // open on what is new, unless the last refresh found nothing or was a long catch-up
  if (!S.tag) S.per = R?.added && new Date(R.at) - new Date(R.since) < 5 * 864e5 ? "last" : "7";
}
async function poll() {
  for (;;) {
    const s = await fetch("/api/status").then(r => r.json()).catch(() => null);
    if (!s) { status("Lost contact with the local server"); return; }
    if (!s.running) { S.tag = null; await data(); status(); if (s.ok === false) $("#status").firstChild.textContent = "Refresh failed: " + s.line; go(); return; }
    status(s.line); await new Promise(r => setTimeout(r, 1200));
  }
}
const refresh = () => { status("Starting"); fetch("/api/refresh", { method: "POST", headers: { "X-Refresh": "1" } }).then(poll); };
function theme(next) {
  const r = document.documentElement; if (next) { r.dataset.theme = r.dataset.theme === "light" ? "dark" : "light"; try { localStorage.setItem("theme", r.dataset.theme); } catch { /* private window: the choice lasts until the page closes */ } }
  const t = `Switch to ${r.dataset.theme === "light" ? "dark" : "light"} mode`; $("#theme").title = t; $("#theme").setAttribute("aria-label", t);
}
$("#q").addEventListener("input", e => { S.q = e.target.value; go(); });
$("#theme").addEventListener("click", () => theme(true));
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/INPUT|SELECT/.test(e.target.tagName)) { if (e.key === "Escape") e.target.blur(); return; }
  const step = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }[e.key];
  if (step) { e.preventDefault(); pick(sel + step); }
  else if (e.key === "/") { e.preventDefault(); $("#q").focus(); }
  else if (e.key === "t") theme(true);
  else if ((e.key === "b" || e.key === "Escape") && over.length) back();
  else if (+e.key >= 1 && !over.at(-1)?.draw && relNow[e.key - 1]) push(relNow[e.key - 1].o);
  else if ((e.key === "Enter" && !e.target.closest?.("a,button,summary,svg")) || e.key === "o") openSource();
});
(async () => {
  theme(); await data();
  const s = ["localhost", "127.0.0.1"].includes(location.hostname) ? await fetch("/api/status").then(r => r.ok ? r.json() : null).catch(() => null) : null;
  local = !!s; status(); render(); if (s?.running) poll();
})();
