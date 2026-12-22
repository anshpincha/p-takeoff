"use strict";
const $ = s => document.querySelector(s);
const h = (t, a, ...kids) => { const n = document.createElement(t); for (const k in a || {}) k.startsWith("on") ? n.addEventListener(k.slice(2), a[k]) : a[k] === true ? n.setAttribute(k, "") : a[k] != null && a[k] !== false && n.setAttribute(k, a[k]); n.append(...kids.flat().filter(c => c != null && c !== false)); return n; };
const link = (u, ...kids) => h("a", { href: /^https?:\/\//.test(u) ? u : "#", target: "_blank", rel: "noopener noreferrer" }, ...kids);

const VIEWS = { index: "Index", terminal: "Terminal", brief: "Brief", frontier: "Frontier" };
const PERIODS = [["last", "Last refresh"], ["2", "2 days"], ["7", "7 days"], ["30", "30 days"], ["all", "All"]];
const TYPES = { benchmark: ["Benchmarks", "BENCH"], launch: ["Launches", "LAUNCH"], funding: ["Funding", "FUND"], company: ["Companies", "COMPANY"], deployment: ["In use", "IN USE"], paper: ["Papers", "PAPER"], article: ["Articles", "ARTICLE"], post: ["Posts", "POST"], opinion: ["Opinion", "OPINION"] };
const STAGES = { concept: ["Concept", "Requirements and concept design"], cad: ["CAD", "Geometry, parts, assemblies, drawings"], sim: ["Simulation", "CFD, FEA, physics, optimisation"], electronics: ["Electronics", "PCB and chip design"], materials: ["Materials", "Discovery and selection"], process: ["Process planning", "CAM, manufacturability, quoting"], production: ["Production", "Making, assembly, running the factory"], inspect: ["Inspection", "Test, metrology, quality"], build: ["Construction", "Civil and building"], endtoend: ["End to end", "Several stages, or an AI engineer"] };
const MAT = { research: ["Research", "Shown in a paper, prototype or demo"], product: ["Product", "Available, or a company building it"], production: ["Production", "Used by a named customer or factory"] };
const EV = { "company claim": "Company claim", "independent test": "Independent test", "peer reviewed": "Peer reviewed", preprint: "Preprint", reported: "Reported", opinion: "Opinion" };

let DB = { items: [], refreshes: [], sources: [] }, CH = { series: [] }, codes = {}, sel = 0, local = false;
const S = { view: "brief", per: { index: "7", terminal: "7", brief: "last", frontier: "all" }, type: "", stage: "", q: "", also: true };

const day = d => `${+d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]}`;
const stamp = s => new Date(s).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const plural = (n, w) => `${n.toLocaleString("en-GB")} ${w}${n === 1 ? "" : "s"}`;
const isNew = i => DB.refreshes.length > 1 && i.r === DB.refreshes[0].at;
const dot = i => isNew(i) && h("span", { class: "new", title: "New in the last refresh" });
const money = i => i.amt ? `$${fmt(i.amt)}${i.amt >= 1000 ? "" : "M"}${i.round ? " " + i.round : ""}` : "";
const srcs = i => i.src.map((s, n) => [n ? " · " : "", link(s.u, s.n)]).flat();
const signal = i => [i.sig?.hn && `${i.sig.hn} HN points`, i.sig?.likes && `${i.sig.likes} likes`, i.sig?.up > 4 && `${i.sig.up} HF upvotes`, i.acc && `${i.acc} company`].filter(Boolean).join(" · ");

function items(o = {}) {
  const p = o.per || S.per[S.view], cut = +p ? new Date(Date.now() - p * 864e5).toISOString().slice(0, 10) : "", q = S.q.toLowerCase();
  return DB.items.filter(i => (p !== "last" || i.r === DB.refreshes[0]?.at) && (!cut || i.d >= cut) && (!S.type || o.anyType || i.type === S.type) && (!S.stage || i.stage === S.stage)
    && (S.also || i.tier === "main") && (!q || [i.head, i.facts, ...i.cos, ...i.src.map(s => s.n)].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => b.d.localeCompare(a.d) || !!a.undated - !!b.undated);
}
const meta = (i, d = true) => h("div", { class: "meta" }, d && h("span", {}, i.undated ? "Listed" : day(i.d)), i.ev && h("span", {}, EV[i.ev] || i.ev), h("span", {}, STAGES[i.stage][0]), money(i) && !i.head.includes("$") && h("span", {}, money(i)), signal(i) && h("span", {}, signal(i)), h("span", {}, srcs(i)));
const entry = i => h("div", { class: "it" }, h("h4", {}, dot(i), link(i.src[0].u, i.head)), i.facts && h("p", {}, i.facts), meta(i));

function openSheet(title, list) {
  const d = $("#sheet");
  d.replaceChildren(h("button", { class: "x", onclick: () => d.close() }, "Close"), h("h2", {}, title), ...list.map(entry));
  d.showModal(); d.scrollTop = 0;
}
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") e.target.close(); });

// ---------- Charts shared by the Index and the Terminal ----------
const shortNames = { "arxiv-cad": "CAD and design", "arxiv-sim": "Simulation", "arxiv-mfg": "Manufacturing", "arxiv-chip": "Chips and circuits" };
function change(s) {
  const p = s.partial ? s.pts.slice(0, -1) : s.pts, a = p.at(-1), b = p.find(x => x[0] === `${a[0].slice(0, 4) - 1}${a[0].slice(4)}`);
  if (!b || !b[1]) return "";
  const pp = s.unit.startsWith("%"), v = pp ? a[1] - b[1] : 100 * (a[1] / b[1] - 1);
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}${pp ? " pts" : "%"} in a year`;
}
const table = (head, rows) => h("details", {}, h("summary", {}, "Data and source"), h("div", { class: "tbl" }, h("table", {}, h("tr", {}, head.map(c => h("th", {}, c))), rows.map(r => h("tr", {}, r.map(c => h("td", {}, c)))))));
function seriesCard(s) {
  const p = s.partial ? s.pts.at(-2) : s.pts.at(-1), t = table(["Period", s.unit], s.pts.slice().reverse().map(x => [label(x[0], s), fmt(x[1])]));
  t.append(h("p", {}, s.note + " Source: ", link(s.src.u, s.src.n)));
  return h("div", { class: "card" }, h("h3", {}, s.title), h("div", { class: "unit" }, s.unit), lineChart([s]), h("div", { class: "cap" }, h("span", {}, h("b", {}, fmt(p[1])), " " + label(p[0], s)), h("span", {}, change(s))), t);
}
function benchmarks() {
  const by = {};
  for (const i of DB.items) for (const s of i.scores || []) if (!/highest|lowest|average|range|\bagents\b/i.test(s.system)) ((by[s.benchmark + "|" + s.unit] ||= { name: s.benchmark, unit: s.unit, src: i.src, d: i.d, rows: {} }).rows[s.system] ??= s.value);
  return Object.values(by).map(b => ({ ...b, rows: Object.entries(b.rows).map(([name, v]) => ({ name, v, text: fmt(v) + (/^(%|percent)/.test(b.unit) ? "%" : "") })).sort((a, c) => c.v - a.v) })).filter(b => b.rows.length > 1).sort((a, b) => b.d.localeCompare(a.d));
}
function benchCard(b) {
  const pct = /^(%|percent)/.test(b.unit), t = table(["System", b.unit], b.rows.map(r => [r.name, r.text])); t.append(h("p", {}, "Source: ", ...b.src.map((s, n) => [n ? " · " : "", link(s.u, s.n)]).flat()));
  return h("div", { class: "card" }, h("h3", {}, b.name), h("div", { class: "unit" }, `${pct ? "score, %" : b.unit} · reported ${day(b.d)}`), barChart(b.rows.slice(0, 5), { max: pct ? 100 : 0 }), b.rows.length > 5 && h("div", { class: "cap" }, h("span", {}, `Top 5 of ${b.rows.length}`)), t);
}
function fundCard() {
  const f = DB.items.filter(i => i.type === "funding" && i.amt).sort((a, b) => b.amt - a.amt);
  if (f.length < 2) return null;
  const t = table(["Company", "Round", "Date"], f.map(i => [link(i.src[0].u, i.cos[0] || i.head), money(i), day(i.d)]));
  return h("div", { class: "card" }, h("h3", {}, "Largest rounds: AI for engineering and manufacturing"), h("div", { class: "unit" }, `US$ million, rounds stated in dollars`), barChart(f.slice(0, 5).map(i => ({ name: i.cos[0] || i.head, v: i.amt, text: `$${fmt(i.amt)}M`, tip: i.head }))), h("div", { class: "cap" }, h("span", {}, `Top 5 of ${plural(f.length, "round")}`)), t);
}

// ---------- The four versions ----------
const RENDER = {
  index() {
    const all = items(), main = all.filter(i => i.tier === "main").sort((a, b) => !!a.undated - !!b.undated), pap = CH.series.filter(s => shortNames[s.id]).map(s => ({ ...s, short: shortNames[s.id] })), cut = Math.min(8, Math.ceil(main.length / 2));
    const side = (l, c) => h("div", { class: "side " + c }, l.map(i => h("p", {}, dot(i), link(i.src[0].u, i.head), h("span", {}, ` — ${i.src[0].n}, ${day(i.d)}`))));
    const hero = pap.length && h("div", {}, h("h3", { style: "font:400 17px var(--serif);margin:0" }, "Research papers per quarter, by engineering field"), h("div", { class: "unit", style: "color:var(--mute);font-size:12.5px;margin-bottom:6px" }, "AI papers on arXiv matching a fixed search. Open circle: current quarter, incomplete."), lineChart(pap, { w: 700, h: 318, names: true }));
    return [h("section", { class: "hero" }, side(main.slice(0, cut), "l"), hero || "", side(main.slice(cut, cut * 2), "r")),
      h("h2", {}, "Charts"), h("div", { class: "grid" }, fundCard(), benchmarks().map(benchCard), CH.series.map(seriesCard)),
      h("h2", {}, "Latest"), main.length ? h("div", { class: "news" }, main.map(entry)) : h("p", { class: "empty" }, "Nothing in this period."), alsoList(all.filter(i => i.tier === "also"))];
  },

  terminal() {
    const list = items(); sel = Math.min(sel, Math.max(0, list.length - 1));
    const rows = h("div", { class: "rows", role: "listbox", "aria-label": "Headlines" }), pane = h("div", { class: "pane" });
    let d = "";
    list.forEach((i, n) => {
      if (i.d !== d) rows.append(h("div", { class: "day" }, new Date((d = i.d) + "T12:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })));
      rows.append(h("div", { class: "row " + i.tier, role: "option", "aria-selected": String(n === sel), "data-n": n, onclick: () => pick(n), ondblclick: () => open(i.src[0].u, "_blank", "noopener") },
        h("span", { class: "n" }, n + 1 + ")"), h("span", { class: "d" }, day(i.d)), h("span", { class: "c" }, codes[i.src[0].n] || i.src[0].n.slice(0, 4).toUpperCase()), h("span", { class: "s" }, TYPES[i.type][1]), h("span", { class: "t" }, dot(i), i.head), h("span", { class: "s" }, STAGES[i.stage][0])));
    });
    if (!list.length) rows.append(h("p", { class: "empty" }, "Nothing matches these filters."));
    const detail = i => i ? [h("h3", {}, i.head), i.facts && h("p", {}, i.facts), h("dl", {}, ...[["Date", i.undated ? "Listed, undated" : new Date(i.d + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })], ["Type", TYPES[i.type][0]], ["Stage", STAGES[i.stage][0]], ["Maturity", MAT[i.mat][0]], ["Evidence", EV[i.ev]], ["Round", money(i)], ["Companies", i.cos.join(", ")], ["Signal", signal(i)]].filter(r => r[1]).flatMap(([a, b]) => [h("dt", {}, a), h("dd", {}, b)]), h("dt", {}, "Sources"), h("dd", {}, i.src.map(s => h("div", {}, link(s.u, s.n))))),
      ...relatedTo(i)] : [];
    const relatedTo = i => { const r = DB.items.filter(o => o !== i && o.cos.some(c => i.cos.includes(c))).slice(0, 5); return r.length ? [h("p", { class: "meta" }, "Related"), ...r.map(o => h("p", {}, link(o.src[0].u, o.head), h("span", { class: "meta" }, day(o.d))))] : []; };
    pick = n => { if (!list[n]) return; rows.querySelector("[aria-selected=true]")?.setAttribute("aria-selected", "false"); sel = n; const r = rows.querySelector(`[data-n="${n}"]`); r.setAttribute("aria-selected", "true"); r.scrollIntoView({ block: "nearest" }); pane.replaceChildren(...detail(list[n]).filter(Boolean)); pane.scrollTop = 0; };
    opened = () => list[sel] && open(list[sel].src[0].u, "_blank", "noopener");
    if (list.length) pane.append(...detail(list[sel]).filter(Boolean));
    return [h("div", { class: "term" }, rows, pane), h("div", { class: "tick" }, CH.series.map(s => { const p = s.partial ? s.pts.at(-2) : s.pts.at(-1); return h("span", {}, s.title, h("b", {}, fmt(p[1])), " ", change(s)); }))];
  },

  brief() {
    const all = items(), R = DB.refreshes[0], per = S.per.brief, words = all.reduce((n, i) => n + (i.tier === "main" ? (i.head + " " + i.facts).split(/\s+/).length + 4 : 0), 0), min = Math.max(1, Math.round(words / 230 + all.filter(i => i.tier === "also").length * 2.5 / 60));
    const since = per === "last" ? stamp(R.since) : per === "all" ? day(DB.items.at(-1).d) : day(new Date(Date.now() - per * 864e5).toISOString());
    const out = [h("p", { class: "lead" }, new Date(R.at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })), all.length ? h("p", { class: "sub" }, `${plural(all.length, "item")} since ${since}, about ${plural(min, "minute")} to read`) : ""];
    for (const [t, [name]] of Object.entries(TYPES)) {
      const l = all.filter(i => i.type === t); if (!l.length) continue;
      const m = l.filter(i => i.tier === "main"); if (t === "funding") m.sort((a, b) => (b.amt || 0) - (a.amt || 0));
      out.push(h("h2", {}, name), ...m.map(entry), alsoList(l.filter(i => i.tier === "also"), m.length));
    }
    out.push(h("p", { class: "end" }, all.length ? `That's everything since ${since}.` : `Nothing new since ${since}.`));
    return [h("div", { class: "brief" }, out)];
  },

  frontier() {
    const all = items({ anyType: true }).filter(i => i.type !== "opinion"), byBench = benchmarks();
    return [h("table", { class: "map" }, h("thead", {}, h("tr", {}, h("th", {}, "Stage"), Object.values(MAT).map(([a, b]) => h("th", {}, a, h("small", {}, b))))),
      h("tbody", {}, Object.entries(STAGES).map(([k, [name, desc]]) => {
        const row = all.filter(i => i.stage === k);
        return h("tr", {}, h("th", {}, h("b", {}, name), h("small", {}, desc), h("small", {}, plural(row.length, "item"))), Object.entries(MAT).map(([m, [ml]]) => {
          const c = row.filter(i => i.mat === m).sort((a, b) => (b.tier === "main") - (a.tier === "main") || b.d.localeCompare(a.d));
          return h("td", { "data-l": ml }, c.length ? [...c.slice(0, 3).map(i => h("p", { class: "ev" }, dot(i), link(i.src[0].u, i.head), " ", h("span", {}, day(i.d)))), c.length > 3 && h("button", { class: "more", onclick: () => openSheet(`${name}: ${ml.toLowerCase()}`, c) }, `All ${c.length}`)] : h("span", { class: "none" }, "Nothing found yet"));
        }));
      })))];
  },
};
let pick = () => {}, opened = () => {};

function alsoList(l, after) {
  if (!l.length) return null;
  const row = i => h("li", {}, h("div", {}, dot(i), link(i.src[0].u, i.head)), h("span", {}, `${i.src[0].n}, ${day(i.d)}`)), ul = h("ul", { class: "also" }, l.slice(0, 6).map(row)), box = h("div", { class: "brief", style: "margin-left:0;max-width:" + (S.view === "index" ? "900px" : "none") }, after || S.view === "index" ? h("p", { class: "sort", style: "margin:4px 0 0" }, "Also") : null, ul);
  if (l.length > 6) box.append(h("button", { class: "more", onclick: e => { ul.append(...l.slice(6).map(row)); e.target.remove(); } }, `Show ${l.length - 6} more`));
  return box;
}

// ---------- Page ----------
function render(keep) {
  document.body.dataset.view = S.view; hideTip();
  const press = (on, fn, ...t) => h("button", { "aria-pressed": String(on), onclick: fn }, ...t), go = f => () => { f(); sel = 0; render(true); };
  $("#views").replaceChildren(...Object.entries(VIEWS).map(([k, n], i) => h("button", { "aria-pressed": String(S.view === k), title: `Press ${i + 1}`, onclick: () => { location.hash = k; } }, n)));
  const pool = items({ anyType: true }), f = [h("div", { class: "seg" }, PERIODS.map(([k, n]) => press(S.per[S.view] === k, go(() => S.per[S.view] = k), n)))];
  if (S.view !== "frontier") {
    if (S.view === "terminal") f.push(h("div", { class: "seg" }, press(!S.type, go(() => S.type = ""), `All ${pool.length}`), Object.entries(TYPES).map(([k, [n]]) => press(S.type === k, go(() => S.type = k), `${k === "deployment" ? "In use" : n.slice(0, 5) === "Bench" ? "Bench" : n} ${pool.filter(i => i.type === k).length}`))));
    else f.push(h("select", { "aria-label": "Type", onchange: e => go(() => S.type = e.target.value)() }, h("option", { value: "" }, "All types"), Object.entries(TYPES).map(([k, [n]]) => h("option", { value: k, selected: S.type === k }, n))));
    f.push(h("select", { "aria-label": "Stage", onchange: e => go(() => S.stage = e.target.value)() }, h("option", { value: "" }, "All stages"), Object.entries(STAGES).map(([k, [n]]) => h("option", { value: k, selected: S.stage === k }, n))));
  }
  const old = $("#q"), focus = old && document.activeElement === old, at = old?.selectionStart;
  f.push(h("input", { id: "q", type: "search", placeholder: "Search  /", "aria-label": "Search", value: S.q, oninput: e => { S.q = e.target.value; sel = 0; render(true); } }), h("div", { class: "seg" }, press(S.also, go(() => S.also = !S.also), "Minor items")));
  $("#filters").replaceChildren(...f);
  if (focus) { $("#q").focus(); $("#q").setSelectionRange(at, at); }
  const y = scrollY;
  $("#view").replaceChildren(...(DB.refreshes.length ? RENDER[S.view]() : [h("p", { class: "empty" }, "No data yet. Press Refresh.")]).filter(Boolean));
  scrollTo(0, keep ? y : 0);
}
function status(line) {
  const R = DB.refreshes[0];
  $("#status").replaceChildren(h("span", {}, line || (R ? `Refreshed ${stamp(R.at)}` : "")), ...(local ? [h("button", { id: "refresh", disabled: !!line, onclick: refresh }, line ? "Refreshing" : "Refresh")] : []));
}
function foot() {
  const R = DB.refreshes[0]; if (!R) return;
  $("#foot").replaceChildren(h("p", {}, `Last refresh read ${plural(R.headlines, "headline")} from ${DB.sources.length} sources, added ${plural(R.added, "item")} and took ${Math.floor(R.secs / 60)} min ${R.secs % 60} s.`, R.failed.length ? ` Could not read: ${R.failed.join(", ")}. They are retried next time.` : ""),
    h("p", {}, "Entries are written by Claude from the linked sources. A sentence is removed if it contains a number that is not in the source."), h("details", {}, h("summary", {}, "Sources"), h("p", {}, [...new Set(DB.sources.map(s => s.name))].join(", "))));
}
async function data() {
  const get = async u => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw r.status; return r.json(); };
  DB = await get("data/items.json").catch(() => DB); CH = await get("data/series.json").catch(() => CH);
  codes = Object.fromEntries(DB.sources.map(s => [s.name, s.code]));
  const R = DB.refreshes[0];
  if (R && (!R.added || new Date(R.at) - new Date(R.since) > 5 * 864e5) && S.per.brief === "last") S.per.brief = "2"; // nothing new, or a first fill: show the last two days
  foot();
}
async function poll() {
  for (;;) {
    const s = await fetch("/api/status").then(r => r.json()).catch(() => null);
    if (!s) { status("Lost contact with the local server"); return; }
    if (!s.running) { await data(); if (s.ok && DB.refreshes.length > 1) S.per.brief = "last"; status(); if (s.ok === false) $("#status").firstChild.textContent = "Refresh failed: " + s.line; render(); return; }
    status(s.line); await new Promise(r => setTimeout(r, 1200));
  }
}
const refresh = () => { status("Starting"); fetch("/api/refresh", { method: "POST", headers: { "X-Refresh": "1" } }).then(poll); };
const route = () => { const v = location.hash.slice(1); S.view = VIEWS[v] ? v : S.view; S.type = ""; S.stage = ""; sel = 0; render(); };
addEventListener("hashchange", route);
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || $("#sheet").open) return;
  if (/INPUT|SELECT/.test(e.target.tagName)) { if (e.key === "Escape") e.target.blur(); return; }
  if (e.key === "/") { e.preventDefault(); $("#q").focus(); return; }
  if (+e.key >= 1 && +e.key <= 4) location.hash = Object.keys(VIEWS)[e.key - 1];
  if (S.view !== "terminal" || e.target.closest?.("svg,button,a")) return;
  const k = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }[e.key];
  if (k) { e.preventDefault(); pick(sel + k); } else if (e.key === "Enter" || e.key === "o") opened();
});
(async () => {
  await data();
  const s = ["localhost", "127.0.0.1"].includes(location.hostname) ? await fetch("/api/status").then(r => r.ok ? r.json() : null).catch(() => null) : null;
  local = !!s; status(); route(); if (s?.running) poll();
})();
