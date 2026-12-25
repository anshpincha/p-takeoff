"use strict";
const $ = s => document.querySelector(s);
const h = (t, a, ...kids) => { const n = document.createElement(t); for (const k in a || {}) k.startsWith("on") ? n.addEventListener(k.slice(2), a[k]) : a[k] === true ? n.setAttribute(k, "") : a[k] != null && a[k] !== false && n.setAttribute(k, a[k]); n.append(...kids.flat().filter(c => c != null && c !== false)); return n; };
const link = (u, ...kids) => h("a", { href: /^https?:\/\//.test(u) ? u : "#", target: "_blank", rel: "noopener noreferrer" }, ...kids);

const PERIODS = [["last", "Last refresh"], ["2", "2 days"], ["7", "7 days"], ["30", "30 days"], ["all", "All"]];
const TYPES = { benchmark: ["Benchmark", "BENCH", "Bench"], launch: ["Launch", "LAUNCH", "Launches"], funding: ["Funding", "FUND", "Funding"], company: ["Company", "COMPANY", "Companies"], deployment: ["In use", "IN USE", "In use"], paper: ["Paper", "PAPER", "Papers"], article: ["Article", "ARTICLE", "Articles"], post: ["Post", "POST", "Posts"], opinion: ["Opinion", "OPINION", "Opinion"],
  incident: ["Incident", "INCIDENT", "Incidents"], policy: ["Policy", "POLICY", "Policy"], law: ["Law", "LAW", "Laws"] };
const MAT = { research: "Research", product: "Product", production: "In production" };
const cap = s => s && s[0].toUpperCase() + s.slice(1);

let D = {}, CH = { series: [] }, codes = {}, list = [], over = [], local = false, busy = "", page = "home", S = null;
const states = {}, SITE = $("h1").textContent, every = () => IDS.flatMap(f => D[f].items), laws = () => page === "safety" && S.scope === "laws";
const scopes = f => f === "safety" ? { news: "News", laws: "Laws" } : FIELDS[f]?.tag ? { [FIELDS[f].tag]: cap(FIELDS[f].tag) } : {}; // parts of a field with their own button and address
const major = i => i.major ?? (i.tier === "main" && (i.src.length > 1 || i.sig.hn >= 150 || i.amt >= 100)); // two or more outlets, 150 Hacker News points or a $100M round
const nameOf = f => f === "major" ? "Major news" : FIELDS[f].name, low = s => s.toLowerCase().replace(/\bai\b/g, "AI");
const isoToday = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; };
const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const nextDate = i => (i.dates || []).find(x => x.d >= isoToday());
function fresh(f) { // open on what is new, unless the last refresh found nothing or was a long catch-up
  const R = D[f]?.refreshes[0], per = R?.added && new Date(R.at) - new Date(R.since) < 5 * 864e5 ? "last" : "7";
  return { per, was: per, type: "", area: "", q: "", also: true, tag: null, scope: "all", sel: 0 };
}

const day = d => `${+d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]}`;
const longDay = (d, o) => new Date(d + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", ...o });
const stamp = s => new Date(s).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const code = n => codes[n] || n.replace(/^(www|blog|news)\./, "").replace(/\.[a-z]{2,4}$/, "").replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
const dot = i => D[i.f].refreshes.length > 1 && i.r === D[i.f].refreshes[0].at && h("span", { class: "new", title: "New in the last refresh" });
const money = i => i.amt ? `$${fmt(i.amt)}${i.amt >= 1000 ? "" : "M"}${i.round ? " " + i.round : ""}` : "";
const signal = i => [i.sig?.hn && `${i.sig.hn} Hacker News points`, i.sig?.likes && `${i.sig.likes} likes`, i.sig?.up > 4 && `${i.sig.up} Hugging Face upvotes`, i.acc && `${i.acc} company`].filter(Boolean).join(", ");

const kind = i => laws() ? i.status : i.type, area = i => page === "major" ? i.f : laws() ? i.place : i.stage;
function pool() {
  if (page === "major") return S.q || S.tag ? every() : every().filter(i => major(i) && !i.twin && i.type !== "law"); // searching here covers every field
  const l = D[page].items; return S.scope === "all" ? l : S.scope === FIELDS[page].tag ? l.filter(i => i.topics.includes(S.scope)) : l.filter(i => (i.type === "law") === (S.scope === "laws"));
}
function items(anyType) {
  const law = laws(), cut = +S.per ? daysAgo(S.per) : "", q = S.q.toLowerCase().split(/\s+/).filter(Boolean), order = Object.keys(STATUS), next = i => nextDate(i)?.d || "9";
  return pool().filter(i => (law || ((S.per !== "last" || i.r === D[i.f].refreshes[0]?.at) && i.d >= cut)) && (anyType || !S.type || kind(i) === S.type) && (!S.area || area(i) === S.area) && (S.also || i.tier === "main")
    && (!S.tag || i[S.tag.k].some(v => v.toLowerCase() === S.tag.v.toLowerCase())) && q.every(w => i.hay.includes(w)))
    .sort(law ? (a, b) => order.indexOf(a.status) - order.indexOf(b.status) || next(a).localeCompare(next(b)) : (a, b) => b.d.localeCompare(a.d) || !!a.undated - !!b.undated);
}

// ---------- Related: shared companies and benchmarks first, then rare topics and wording in common ----------
const STOP = new Set("the and for with that this from into its are was has have can using uses use based new model models system systems method methods paper data company says said which their than more not but all via how show shows across between under over also only when where what each per one two three first both they them been being other such while our through without within ai".split(" "));
function index(all) {
  const n = all.length, wordN = {}, t = {}, P = { all, n, wordN };
  for (const i of all) {
    i.P = P; i.topics ||= []; i.cos ||= [];
    i.hay = [i.head, i.facts, i.place, ...i.cos, ...i.topics, ...i.src.map(s => s.n)].join(" ").toLowerCase();
    i.words = new Set((i.head + " " + i.facts).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g)?.filter(w => !STOP.has(w)));
    i.words.forEach(w => wordN[w] = (wordN[w] || 0) + 1); i.topics.forEach(x => t[x] = (t[x] || 0) + 1);
  }
  P.topicW = Object.fromEntries(Object.entries(t).map(([k, c]) => [k, Math.log(n / c)]));
  for (const i of all) { i.norm = 0; i.words.forEach(w => { if (wordN[w] > 1) i.norm += Math.log(n / wordN[w]) ** 2; }); i.norm = Math.sqrt(i.norm) || 1; }
}
function related(i) {
  const { n, wordN, topicW, all } = i.P, low = i.cos.map(c => c.toLowerCase()), bench = new Set(i.scores.map(s => s.benchmark.toLowerCase())), same = [], like = [];
  for (const o of all) {
    if (o === i) continue;
    const cos = o.cos.filter(c => low.includes(c.toLowerCase())), b = o.scores.find(s => bench.has(s.benchmark.toLowerCase())), top = o.topics.filter(t => i.topics.includes(t));
    let dotp = 0; for (const w of i.words) if (o.words.has(w)) dotp += Math.log(n / wordN[w]) ** 2;
    const text = dotp / (i.norm * o.norm), score = (b ? 6 : 0) + top.reduce((a, t) => a + topicW[t], 0) + 14 * text + (o.f === i.f && o.stage === i.stage ? .4 : 0) + (o.tier === "main" ? .4 : 0);
    if (cos.length) same.push({ o, score: score + 5 * cos.length, why: cos.join(", ") });
    else if (b || text > .16 || (top.length && score > 3.6)) like.push({ o, score, why: b ? `Same benchmark, ${b.benchmark}` : top.length ? cap(top.join(", ")) : "Similar wording" });
  }
  const best = (l, k) => l.sort((a, b) => b.score - a.score).slice(0, k);
  return { same: best(same, 5), like: best(like, 7) };
}

// ---------- List ----------
const wordsIn = t => new Set(t.toLowerCase().match(/[a-z0-9.$]{3,}/g)?.filter(w => !/^(the|and|for|with|from|into|its|that|raises|launch|launches|releases|million|series|seed|funding)$/.test(w)));
const alike = (a, b) => { if (Math.abs(new Date(a.d) - new Date(b.d)) > 4 * 864e5) return false; const x = wordsIn(a.head), y = wordsIn(b.head); return [...x].filter(w => y.has(w)).length >= .75 * Math.min(x.size, y.size); }; // the same event, filed by both lists of websites
const shortDate = d => `${day(d)} ${d.slice(0, 4)}`;
const field = f => h("span", { class: "fd", style: `--acc:var(--c-${f})` }, FIELDS[f].name);
function drawList() {
  const law = laws(), all = page === "major", cell = (c, ...t) => h("span", { class: c }, ...t);
  const heads = law ? ["No.", "Updated", "Place", "Status", "Law", "Next date"] : ["No.", "Date", "Source", "Type", "Headline", all ? "Field" : S.scope === "all" && page === "safety" ? "Area or status" : FIELDS[page].area];
  $("#rows").className = law ? "laws" : all ? "all" : ""; $("#cols").replaceChildren(...heads.map((t, n) => cell("ndckts"[n], t)));
  let was = ""; const out = [];
  list.forEach((i, n) => {
    const g = law ? i.status : i.d;
    if (g !== was) out.push(h("div", { class: "day", role: "presentation" }, law ? `${STATUS[g]} ${list.filter(x => x.status === g).length}` : longDay(g, { weekday: "long" })));
    was = g; const nx = law && nextDate(i);
    out.push(h("div", { class: "row " + i.tier, role: "option", id: "r" + n, "aria-selected": String(n === S.sel), "data-n": n }, cell("n", n + 1 + ")"), cell("d", law && i.d.slice(0, 4) !== isoToday().slice(0, 4) ? `${MON[+i.d.slice(5, 7) - 1]} ${i.d.slice(0, 4)}` : day(i.d)),
      ...(law ? [cell("c", i.place), cell("k", STATUS[i.status]), cell("t", dot(i), i.head), cell("s", nx ? shortDate(nx.d) : "None set")]
        : [cell("c", code(i.src[0].n)), cell("k", TYPES[i.type][1]), cell("t", dot(i), i.head), cell("s", all ? field(i.f) : i.type === "law" ? STATUS[i.status] : FIELDS[i.f].areas[i.stage])])));
  });
  $("#list").replaceChildren(...(list.length ? out : [h("p", { class: "empty" }, D[page] && !D[page].items.length ? "No data yet." : "Nothing matches these filters.")]));
}
function pick(n, show) {
  if (!list[n]) return;
  $("#r" + S.sel)?.setAttribute("aria-selected", "false"); S.sel = n; over = [];
  const r = $("#r" + n); r.setAttribute("aria-selected", "true"); r.scrollIntoView({ block: "nearest" }); $("#list").setAttribute("aria-activedescendant", "r" + n);
  drawPane(show);
}
const openSource = () => { const i = over.at(-1) || list[S.sel]; if (i?.src) open(i.src[0].u, "_blank", "noopener"); };
const rowOf = e => list[e.target.closest(".row")?.dataset.n];
$("#list").addEventListener("click", e => { if (rowOf(e)) pick(+e.target.closest(".row").dataset.n, true); });
$("#list").addEventListener("dblclick", e => { if (rowOf(e)) openSource(); });
$("#list").addEventListener("pointerover", e => {
  const c = !laws() && e.target.closest(".c"), i = c && rowOf(e); if (!i) return hideTip();
  const r = c.getBoundingClientRect(), more = i.src.slice(1).map(s => s.n);
  showTip(r.left - 14, r.top + 6, [[i.src[0].n === "X" ? "X (formerly Twitter)" : i.src[0].n, ""], ...(more.length ? [["", "Also: " + [...new Set(more)].join(", ")]] : [])]);
});
$("#list").addEventListener("pointerleave", hideTip);
$("#rows").addEventListener("scroll", hideTip, { passive: true });

// ---------- Details: the selected line, or whatever was opened on top of it ----------
function drawPane(show) {
  const top = over.at(-1), i = top || list[S.sel], p = $("#pane");
  p.replaceChildren(h("div", { class: "nav" }, over.length > 0 && h("button", { onclick: back }, over.length > 1 || !list[S.sel] ? "← Back" : `← Back to ${S.sel + 1})`), h("button", { class: "close", onclick: () => { over = []; p.classList.remove("open"); } }, "Close")), ...(!i ? [] : i.draw ? i.draw().filter(Boolean) : detail(i)));
  p.scrollTop = 0; if (show) p.classList.add("open");
  document.querySelectorAll("#tick button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === top?.id && !!top?.draw)));
  hideTip();
}
const push = x => { over.push(x); drawPane(true); $("#pane").focus({ preventScroll: true }); };
const back = () => { over.pop(); drawPane(true); };
let relNow = [];
const lawOf = i => i.law && D[i.f].items.find(l => l.id === i.law);
function track(i) { // the steps a law goes through, then its dates
  const ks = Object.keys(STEPS), at = ks.indexOf(i.status), nx = nextDate(i);
  return [at >= 0 && h("ol", { class: "steps", "aria-label": `Status: ${STATUS[i.status]}` }, ks.map((k, n) => h("li", { class: (n <= at ? "done" : "") + (n === at ? " now" : "") }, STEPS[k]))),
    h("div", { class: "dates" }, i.dates.flatMap(x => [h("span", { class: x === nx ? "next" : "" }, shortDate(x.d)), h("span", { class: x === nx ? "next" : "" }, x.t)]))].filter(Boolean);
}
function detail(i) {
  const law = i.type === "law", news = law ? D[i.f].items.filter(o => o.law === i.id).map(o => ({ o, why: "" })) : [], r = related(i), mine = new Set(news.map(x => x.o));
  const same = r.same.filter(x => !mine.has(x.o)), like = r.like.filter(x => !mine.has(x.o)); relNow = [...news, ...same, ...like];
  const tag = (k, v) => () => { S.was = S.tag ? S.was : S.per; S.tag = { k, v }; S.per = "all"; S.type = S.area = S.q = ""; S.also = true; if (S.scope !== "all") location.hash = page; else go(); };
  const rel = (r, n) => h("button", { class: "rel", onclick: () => push(r.o) }, h("span", {}, n < 9 ? n + 1 : ""), h("span", {}, r.o.head), h("small", {}, [`${day(r.o.d)}, ${TYPES[r.o.type][0].toLowerCase()}${r.o.f !== i.f ? " in " + low(FIELDS[r.o.f].name) : ""}.`, r.why].filter(Boolean).join(" ")));
  const group = (t, l, from) => l.length ? [h("p", { class: "grp" }, t), ...l.map((x, n) => rel(x, n + from))] : [];
  const facts = [["Field", i.f !== page && h("a", { href: "#" + i.f }, FIELDS[i.f].name)], ["Date", !law && (i.undated ? "Listed, undated" : longDay(i.d, { year: "numeric" }))], ["Updated", law && longDay(i.d, { year: "numeric" })], ["Type", !law && TYPES[i.type][0]], ["Place", i.place], ["Status", law && STATUS[i.status]], ["Applies to", i.applies],
    [FIELDS[i.f].area, FIELDS[i.f].areas[i.stage]], ["Maturity", MAT[i.mat]], ["Evidence", cap(i.ev)], ["Round", money(i)], ["Law", lawOf(i) && h("button", { class: "co", onclick: () => push(lawOf(i)) }, lawOf(i).head)],
    ["Companies", i.cos.length > 0 && i.cos.flatMap((c, n) => [n ? ", " : "", h("button", { class: "co", title: `Show everything about ${c}`, onclick: tag("cos", c) }, c)])], ["Signal", signal(i)], ["Sources", i.src.map(s => h("div", {}, link(s.u, s.n)))]];
  return [h("h2", {}, i.head), i.facts && h("p", { class: "lead" }, i.facts), ...(law ? track(i) : []), i.topics.length > 0 && h("div", { class: "chips" }, i.topics.map(t => h("button", { class: "chip", title: `Show everything on ${t}`, onclick: tag("topics", t) }, t))),
    h("dl", {}, facts.filter(r => r[1]).flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)])),
    relNow.length > 0 && h("h3", {}, "Related"), ...group("News about this law", news, 0), ...group("Same company", same, news.length), ...group("Same subject", like, news.length + same.length),
    h("p", { class: "keys" }, "j k move, Enter opens the source, 1 to 9 opens a related item, b goes back, / searches, [ ] change field, t changes theme")].filter(Boolean);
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
const shown = () => page === "major" ? every() : D[page].items;
function benchmarks() {
  const by = {};
  for (const i of shown()) for (const s of i.scores) if (!/highest|lowest|average|range|\bagents\b/i.test(s.system)) ((by[s.benchmark + "|" + s.unit] ||= { name: s.benchmark, unit: s.unit, i, rows: {} }).rows[s.system] ??= s.value);
  return Object.values(by).map(b => { const pct = /^(%|percent)/.test(b.unit); return { ...b, pct, rows: Object.entries(b.rows).map(([name, v]) => ({ name, v, text: fmt(v) + (pct ? "%" : "") })).sort((a, c) => c.v - a.v) }; }).filter(b => b.rows.length > 1).sort((a, b) => b.i.d.localeCompare(a.i.d));
}
const benchFig = b => h("div", { class: "fig" }, h("h2", {}, b.name), h("div", { class: "mute" }, `${b.pct ? "Score, %" : cap(b.unit)}, reported ${day(b.i.d)}`), barChart(b.rows, { max: b.pct ? 100 : 0 }), h("p", {}, h("button", { class: "co", onclick: () => push(b.i) }, "Open the entry"), ", or the source: ", link(b.i.src[0].u, b.i.src[0].n)));
function roundsFig() {
  const f = shown().filter(i => i.type === "funding" && i.amt).sort((a, b) => b.amt - a.amt);
  return h("div", { class: "fig" }, h("h2", {}, "Largest rounds"), h("div", { class: "mute" }, "US$ million, rounds stated in dollars"), barChart(f.slice(0, 12).map(i => ({ name: i.cos[0] || i.head, v: i.amt, text: `$${fmt(i.amt)}M`, tip: i.head, go: () => push(i) }))), table(["Company", "Round", "Date"], f.map(i => [link(i.src[0].u, i.cos[0] || i.head), money(i), day(i.d)])));
}
function drawTick() {
  const open = (id, draw) => () => { over = []; push({ id, draw }); }, btn = (id, draw, ...t) => h("button", { "data-id": id, "aria-pressed": "false", onclick: open(id, draw) }, ...t), b = benchmarks(), n = shown().filter(i => i.type === "funding" && i.amt).length, one = CH.series.filter(s => (s.field || "engineering") === page);
  $("#tick").replaceChildren(...[n > 1 && btn("rounds", () => [roundsFig()], "Largest rounds", h("b", {}, n)), b.length > 0 && btn("bench", () => b.map(benchFig), "Benchmark scores", h("b", {}, b.length)), ...one.map(s => btn(s.id, () => [seriesFig(s)], s.title, h("b", {}, fmt(last(s)[1])), " " + change(s)))].filter(Boolean)); $("#tick").hidden = !$("#tick").children.length;
}

// ---------- Page ----------
function render() {
  const press = (on, fn, ...t) => h("button", { "aria-pressed": String(on), onclick: () => { fn(); go(); } }, ...t), law = laws(), all = page === "major";
  const some = items(true), kinds = law ? Object.entries(STATUS) : Object.entries(TYPES).map(([k, t]) => [k, t[2]]);
  const areas = all ? IDS.map(f => [f, FIELDS[f].name]) : law ? [...new Set(pool().map(i => i.place))].sort().map(p => [p, p]) : Object.entries(FIELDS[page].areas);
  const parts = Object.entries(scopes(page)), scope = (parts.length > 1 ? [["all", "Everything"], ...parts] : parts).map(([k, n]) => h("button", { "aria-pressed": String(S.scope === k), onclick: () => location.hash = k === "all" || (S.scope === k && parts.length < 2) ? page : `${page}/${k}` }, n)); // a single part is a button that turns on and off
  const periods = PERIODS.filter(([k]) => k !== "last" || (!all && D[page].refreshes.length)), what = all ? "All fields" : law ? "All places" : `All ${FIELDS[page].area.toLowerCase()}s`;
  if ($("#q").value !== S.q) $("#q").value = S.q; $("#q").placeholder = all ? "Search all fields  /" : `Search ${low(nameOf(page))}  /`;
  $("#filters").replaceChildren(...[scope.length > 0 && h("div", { class: "scope", role: "group", "aria-label": "Show" }, scope), !law && h("div", { class: "seg" }, periods.map(([k, n]) => press(S.per === k, () => S.per = k, n))),
    h("div", { class: "seg" }, press(!S.type, () => S.type = "", `${law ? "All" : "All types"} ${some.length}`), kinds.map(([k, n]) => [k, n, some.filter(i => kind(i) === k).length]).filter(([k, , c]) => c || S.type === k).map(([k, n, c]) => press(S.type === k, () => S.type = k, `${n} ${c}`))),
    h("select", { "aria-label": what, onchange: e => { S.area = e.target.value; go(); } }, h("option", { value: "" }, what), areas.map(([k, n]) => h("option", { value: k, selected: S.area === k }, n))),
    !law && !all && h("div", { class: "seg" }, press(S.also, () => S.also = !S.also, "Minor items")),
    S.tag && h("button", { class: "chip", title: "Remove this filter", onclick: () => { S.tag = null; S.per = S.was; go(); } }, `${S.tag.v} ×`)].filter(Boolean));
  list = items(); drawList(); drawPane();
}
const go = () => { S.sel = 0; over = []; $("#pane").classList.remove("open"); render(); $("#rows").scrollTop = 0; };
function status() {
  const all = page === "major", d = D[page], R = all ? IDS.map(f => D[f].refreshes[0]).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at))[0] : d?.refreshes[0], bad = all ? [] : R?.failed || [];
  $("#status").replaceChildren(h("span", {}, busy || (R ? `Refreshed ${stamp(R.at)}` : "Not fetched yet")), ...(!busy && bad.length ? [h("span", { title: `${bad.join(", ")}. Retried on the next refresh.` }, `${bad.length} of ${d.sources.length} sources not read`)] : []),
    ...(local ? [h("button", { id: "refresh", title: "Fetch what is new in all fields", disabled: !!busy, onclick: refresh }, busy ? "Refreshing" : "Refresh")] : []));
}
const saved = {}; // when each data file on show was last written
async function data() {
  const get = async u => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw r.status; const d = await r.json(); saved[u] = r.headers.get("last-modified"); return d; };
  const [ch, ...got] = await Promise.all([get("data/series.json").catch(() => CH), ...IDS.map(f => get(`data/${f}.json`).catch(() => D[f] || { items: [], refreshes: [], sources: [] }))]); CH = ch;
  IDS.forEach((f, n) => { const d = D[f] = got[n]; d.items = [...d.items, ...(d.laws || [])]; delete d.laws; d.items.forEach(i => i.f = f); });
  const seen = new Set(), kept = []; // one story can be in Engineering and in another field: Major news shows it once, from the entry with most sources
  every().filter(i => i.type !== "law" && major(i)).sort((a, b) => b.src.length - a.src.length).forEach(i => { i.twin = i.src.some(s => seen.has(s.u)) || kept.some(k => alike(i, k)); i.src.forEach(s => seen.add(s.u)); if (!i.twin) kept.push(i); });
  codes = Object.fromEntries(IDS.flatMap(f => D[f].sources.map(s => [s.name, s.code]))); index(every());
  landing();
}
function landing() { // the latest day first; within a day main stories before minor ones, then what the last refresh found
  const news = f => f === "major" ? every().filter(i => major(i) && !i.twin && i.type !== "law") : D[f].items.filter(i => i.type !== "law");
  drawHome(Object.fromEntries(["major", ...IDS].map(f => [f, news(f).sort((a, b) => b.d.localeCompare(a.d) || !!a.undated - !!b.undated || (b.tier === "main") - (a.tier === "main") || b.r.localeCompare(a.r)).slice(0, 5)])));
}
async function renew() { // a landing page left open takes in a refresh run in Terminal, or a newly published one, on returning to it
  if (listed() || busy || !Object.keys(saved).length) return;
  const now = await Promise.all(Object.keys(saved).map(u => fetch(u, { method: "HEAD", cache: "no-store" }).then(r => r.ok && r.headers.get("last-modified")).catch(() => null)));
  if (listed() || busy || !Object.values(saved).some((t, n) => now[n] && now[n] !== t)) return;
  await data(); for (const f in states) delete states[f]; if (listed()) route();
}
function route() {
  const [f, sub] = location.hash.slice(1).split("/"), known = f === "major" || FIELDS[f]; page = known ? f : "home";
  document.body.dataset.page = page; document.documentElement.style.setProperty("--acc", known ? `var(--c-${f})` : "var(--brand)"); document.title = known ? `${nameOf(f)} | ${SITE}` : SITE; hideTip();
  $("#tabs").replaceChildren(...["major", ...IDS].map(x => h("a", { href: "#" + x, style: `--acc:var(--c-${x})`, "aria-current": x === f && "page" }, nameOf(x)))); const a = $("#tabs [aria-current]"); if (a) $("#tabs").scrollLeft = a.offsetLeft - (innerWidth - a.offsetWidth) / 2;
  if (!known) { scrollTo(0, 0); return fitHome(); }
  S = states[f] ||= fresh(f); over = []; const scope = Object.keys(scopes(f)).includes(sub) ? sub : "all";
  if (S.scope !== scope) Object.assign(S, { scope, type: "", area: "", sel: 0 });
  if (S.per === "last" && scope !== "all" && !laws() && !pool().some(i => i.r === D[f].refreshes[0].at)) S.per = "7"; // the last refresh found nothing for this part
  $("#pane").classList.remove("open"); status(); drawTick(); render(); $("#rows").scrollTop = 0; $("#r" + S.sel)?.scrollIntoView({ block: "nearest" }); if (innerWidth <= 900 && !S.sel) scrollTo(0, 0);
}
const listed = () => page !== "home";
async function poll() {
  for (;;) {
    const s = await fetch("/api/status").then(r => r.json()).catch(() => null);
    if (!s) { busy = "Lost contact with the local server"; status(); return; }
    if (!s.running) { busy = ""; await data(); for (const f in states) delete states[f]; route(); if (s.ok === false && listed()) $("#status").firstChild.textContent = "Refresh failed: " + s.line; return; }
    busy = s.line || "Starting"; if (listed()) status(); await new Promise(r => setTimeout(r, 1200));
  }
}
const refresh = () => { busy = "Starting"; status(); fetch("/api/refresh", { method: "POST", headers: { "X-Refresh": "1" } }).then(poll); };
function theme(next) {
  const r = document.documentElement; if (next) { r.dataset.theme = r.dataset.theme === "light" ? "dark" : "light"; try { localStorage.setItem("theme", r.dataset.theme); } catch { /* private window: the choice lasts until the page closes */ } }
  const t = `Switch to ${r.dataset.theme === "light" ? "dark" : "light"} mode`; $("#theme").title = t; $("#theme").setAttribute("aria-label", t);
}
$("#q").addEventListener("input", e => { S.q = e.target.value; go(); });
$("#theme").addEventListener("click", () => theme(true));
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/INPUT|SELECT/.test(e.target.tagName)) { if (e.key === "Escape") e.target.blur(); return; }
  if (!listed()) { if (e.key === "t") theme(true); return; }
  const step = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }[e.key];
  if (step) { e.preventDefault(); pick(S.sel + step); }
  else if (e.key === "/") { e.preventDefault(); $("#q").focus(); }
  else if (e.key === "t") theme(true);
  else if (e.key === "[" || e.key === "]") { const all = ["major", ...IDS]; location.hash = all[(all.indexOf(page) + (e.key === "]" ? 1 : all.length - 1)) % all.length]; }
  else if ((e.key === "b" || e.key === "Escape") && over.length) back();
  else if (+e.key >= 1 && !over.at(-1)?.draw && relNow[e.key - 1]) push(relNow[e.key - 1].o);
  else if ((e.key === "Enter" && !e.target.closest?.("a,button,summary,svg")) || e.key === "o") openSource();
});
addEventListener("hashchange", route);
addEventListener("focus", renew);
(async () => {
  theme(); await data(); route();
  const s = ["localhost", "127.0.0.1"].includes(location.hostname) ? await fetch("/api/status").then(r => r.ok ? r.json() : null).catch(() => null) : null;
  local = !!s; if (listed()) status(); if (s?.running) poll();
})();
