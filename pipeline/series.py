"""Chart data from public datasets. No AI is involved: every point is counted or copied from the linked source. Updated at most once a week."""
import csv, datetime as dt, io, json, re, time
from collections import Counter, defaultdict
from urllib.parse import urlencode

LLM = '(abs:LLM OR abs:"language model" OR abs:"language models" OR abs:"foundation model" OR abs:"foundation models")'
NOT_MED = ' ANDNOT (abs:diagnosis OR abs:coronary OR abs:clinical OR abs:patients)'
PAPERS = [
    ("arxiv-cad", "Papers: language models for CAD and engineering design", f'(abs:CAD OR abs:"computer-aided design" OR abs:"engineering design" OR abs:"mechanical design") AND {LLM}{NOT_MED}'),
    ("arxiv-sim", "Papers: neural surrogates for engineering simulation", '(abs:"neural operator" OR abs:"neural operators" OR abs:"physics-informed neural") AND (abs:CFD OR abs:"finite element" OR abs:"fluid dynamics" OR abs:aerodynamic OR abs:"solid mechanics")'),
    ("arxiv-mfg", "Papers: language models for manufacturing", f'(abs:manufacturing OR abs:CNC OR abs:"additive manufacturing" OR abs:"smart factory") AND {LLM}{NOT_MED}'),
    ("arxiv-chip", "Papers: language models for chip and circuit design", f'(abs:Verilog OR abs:"chip design" OR abs:"circuit design" OR abs:"analog circuit" OR abs:"circuit board") AND {LLM}'),
]
JOBS = [("Mechanical Engineering", "US job postings: mechanical engineering"), ("Industrial Engineering", "US job postings: industrial engineering"),
        ("Electrical Engineering", "US job postings: electrical engineering"), ("Production & Manufacturing", "US job postings: production and manufacturing")]


def papers(fetch):
    out = []
    for i, (id, title, q) in enumerate(PAPERS):
        if i:
            time.sleep(3)
        x = fetch("https://export.arxiv.org/api/query?" + urlencode(dict(search_query=q, max_results=2000, sortBy="submittedDate", sortOrder="descending")), 90)
        total = int(re.search(r"totalResults[^>]*>(\d+)", x)[1])
        ds = re.findall(r"<entry>.*?<published>(\d{4})-(\d\d)", x, re.S)
        c = Counter(f"{y}-{(int(m) - 1) // 3 * 3 + 1:02d}" for y, m in ds)
        first = min(c)
        if len(ds) < total:
            del c[first]  # the oldest quarter is cut off by the 2,000-result limit
        now = dt.date.today()
        this = f"{now.year}-{(now.month - 1) // 3 * 3 + 1:02d}"
        qs = [f"{y}-{m:02d}" for y in range(max(2020, int(min(c)[:4])), now.year + 1) for m in (1, 4, 7, 10) if min(c) <= f"{y}-{m:02d}" <= this]
        out.append(dict(id=id, title=title, unit="papers per quarter", kind="line", partial=True, pts=[[k + "-01", c.get(k, 0)] for k in qs],
                        src=dict(n="arXiv", u="https://arxiv.org/search/advanced"), note=f"Abstracts matching a fixed search. Last point is the current, incomplete quarter. Search: {q}"))
    return out


def jobs(fetch):
    rows = defaultdict(list)
    for r in csv.DictReader(io.StringIO(fetch("https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master/US/job_postings_by_sector_US.csv", 60))):
        if r["variable"] == "total postings":
            rows[r["display_name"], r["date"][:7]].append(float(r["indeed_job_postings_index"]))
    return [dict(id="jobs-" + k.split()[0].lower(), title=t, unit="index, 1 Feb 2020 = 100", kind="line", pts=[[m + "-01", round(sum(v) / len(v), 1)] for (n, m), v in sorted(rows.items()) if n == k],
                 src=dict(n="Indeed Hiring Lab", u="https://github.com/hiring-lab/job_postings_tracker"), note="Monthly average of the daily index of job postings on Indeed. Last point is the latest month available and may be partial.") for k, t in JOBS]


def yc(fetch):
    n, mfg = Counter(), Counter()
    for c in json.loads(fetch("https://yc-oss.github.io/api/companies/all.json", 60)):
        if m := re.search(r"20\d\d", c["batch"] or ""):
            y = int(m[0])
            n[y] += 1
            mfg[y] += c.get("industry") == "Industrials"
    ys = [y for y in sorted(n) if 2012 <= y <= dt.date.today().year]
    src = dict(n="YC company directory", u="https://www.ycombinator.com/companies?industry=Industrials")
    return [dict(id="yc-share", title="Y Combinator: share of companies in Industrials", unit="% of companies in the year's batches", kind="line", pts=[[f"{y}-01-01", round(100 * mfg[y] / n[y], 1)] for y in ys], yearly=True, src=src,
                 note="Companies YC lists under Industrials (manufacturing, robotics, aerospace, energy, defence and similar) as a share of all listed companies, by batch year. Counted from the yc-oss copy of the directory.")]


def robots(fetch):
    rows = [r for r in csv.DictReader(io.StringIO(fetch("https://ourworldindata.org/grapher/annual-industrial-robots-installed.csv", 40))) if r["Entity"] == "World"]
    col = next(k for k in rows[0] if k not in ("Entity", "Code", "Year"))
    return [dict(id="robots", title="Industrial robots installed worldwide", unit="robots per year", kind="line", yearly=True, pts=[[r["Year"] + "-01-01", float(r[col])] for r in rows if r[col]],
                 src=dict(n="Our World in Data, from IFR", u="https://ourworldindata.org/grapher/annual-industrial-robots-installed"), note="International Federation of Robotics figures, as published by Our World in Data.")]


def update(data, fetch, say, force=False):
    path = data / "series.json"
    db = json.loads(path.read_text()) if path.exists() else dict(at="", series=[])
    if not force and db["at"] and (dt.date.today() - dt.date.fromisoformat(db["at"])).days < 7:
        return
    say("Updating charts")
    got = {s["id"]: s for s in db["series"]}
    for part in (papers, jobs, yc, robots):
        try:
            got.update({s["id"]: s for s in part(fetch)})
        except Exception as e:
            say(f"  {part.__name__} charts kept as they were: {e}")
    order = [p[0] for p in PAPERS] + ["yc-share", "robots"] + ["jobs-" + k.split()[0].lower() for k, _ in JOBS]
    path.write_text(json.dumps(dict(at=dt.date.today().isoformat(), series=[got[k] for k in order if k in got]), separators=(",", ":")))
