"""python3 pipeline/test_refresh.py   Checks the parts that keep the site accurate. No network, no Claude."""
import datetime as dt
import unittest

import refresh as R


def c(title="T", text="", tier="main", type="launch", url="https://arxiv.org/abs/2612.00001", **k):
    return dict(src="arxiv", name="arXiv", url=url, title=title, text=text, date="2026-12-20T00:00:00+00:00", tier=tier, type=type, stage="cad", maturity="product", **k)


def e(headline="", facts="", **k):
    return dict(headline=headline, facts=facts, evidence="reported", companies=[], amount_usd_m=0, round="", scores=[], **k)


class Checks(unittest.TestCase):
    def test_manufacturing_tag_is_asked_in_engineering_only_and_added_to_the_topics(self):
        self.assertIn("manufacturing", R.tags("engineering"))
        self.assertIn("manufacturing: true if", R.labels("engineering"))
        self.assertNotIn("manufacturing", R.S.TOPICS)  # only the question decides it
        yes, no = (R.finish([c("A tool")], e("A tool", "It cuts.", topics=["welding", "CNC and CAM", "metrology"], manufacturing=m))[0]["topics"] for m in (True, False))
        self.assertEqual((yes, no), (["manufacturing", "welding", "CNC and CAM", "metrology"], ["welding", "CNC and CAM", "metrology"]))
        R.use(R.sources_fields)
        try:
            self.assertNotIn("manufacturing", R.tags("robotics"))
            self.assertNotIn("manufacturing: true", R.labels("robotics"))
        finally:
            R.use(R.sources)
        page = (R.ROOT / "docs" / "fields.js").read_text()
        self.assertIn(f'tag: "{R.sources.FIELDS["engineering"]["tag"]["name"]}"', page)

    def test_serial_predictions_and_year_reviews_in_the_trade_press_are_dropped(self):
        for bad in ("Crystal Ball 2027: Why enterprise AI will demand a chief governance officer", "2026 spotlight #6: Honeywell, Nvidia chart new path for industrial autonomy"):
            self.assertFalse(R.passes(c(bad), "ai"), bad)
        self.assertTrue(R.passes(c("Siemens says AI agent for process sector can perform tasks 60% faster"), "ai"))

    def test_wrong_number_in_a_fact_is_removed_and_the_rest_kept(self):
        it, cut = R.finish([c("A tool", "It scored 60.3% on 50 tasks.")], e("Tool scores 60.3%", "It ran 50 tasks. It beat rivals by 12.5 points."))
        self.assertEqual((it["head"], it["facts"], cut), ("Tool scores 60.3%", "It ran 50 tasks.", 1))

    def test_wrong_number_in_headline_falls_back_to_source_title(self):
        self.assertEqual(R.finish([c("A tool", "It scored 60.3%.")], e("Tool scores 63.0%"))[0]["head"], "A tool")

    def test_number_words_and_thousands_match(self):
        self.assertLessEqual(R.nums("three runs, 1200 prompts"), R.nums("3 runs of 1,200 prompts"))

    def test_rounds_under_1m_dropped_unless_accelerator(self):
        small = dict(e("X raises $0.5M"), amount_usd_m=.5)
        self.assertIsNone(R.finish([c("X raises $0.5M", type="funding")], small)[0])
        self.assertIsNotNone(R.finish([c("X raises $0.5M", type="funding", acc="YC")], small)[0])

    def test_amount_must_be_in_the_source(self):
        self.assertNotIn("amt", R.finish([c("X raises seed", type="funding")], dict(e("X raises seed"), amount_usd_m=15))[0])
        self.assertEqual(R.finish([c("X raises $15m", type="funding")], dict(e("X raises $15m"), amount_usd_m=15))[0]["amt"], 15)

    def test_only_listed_websites_can_be_linked(self):
        for bad in ("https://example.com/a", "javascript:alert(1)", "https://arxiv.org.evil.com/x", "https://evilarxiv.org/x"):
            self.assertFalse(R.on_domain(bad, R.ALLOWED), bad)
        self.assertTrue(R.on_domain("https://www.therobotreport.com/a", R.ALLOWED))
        self.assertIsNone(R.finish([c(url="https://example.com/a")], None)[0])

    def test_same_page_has_one_key(self):
        self.assertEqual(R.key("https://www.arxiv.org/pdf/2612.00001v2"), R.key("http://arxiv.org/abs/2612.00001"))
        self.assertEqual(R.key("https://twitter.com/a/status/2057203608207466982?lang=en"), R.key("https://x.com/b/status/2057203608207466982"))
        self.assertEqual(R.key("https://a.com/p/?utm_source=x"), R.key("https://www.a.com/p"))
        self.assertNotEqual(R.key("https://news.ycombinator.com/item?id=1"), R.key("https://news.ycombinator.com/item?id=2"))

    def test_post_ids_give_dates(self):
        self.assertEqual(R.id_date("https://x.com/a/status/2057203608207466982").date(), dt.date(2026, 5, 20))
        self.assertEqual(R.id_date("https://www.linkedin.com/posts/a_b-activity-7493676715307642880--sWe").date(), dt.date(2026, 8, 13))

    def test_opinion_bar_is_enforced_in_code(self):
        ask, R.ask = R.ask, lambda *a, **k: {"keep": [dict(i=i, type="opinion", tier="also", stage="cad", maturity="research") for i in range(4)]}
        try:
            rows = [dict(c(), src="hn", hn=199), dict(c(), src="hn", hn=200), dict(c(), src="metr"), dict(c(), src="x")]
            for r in rows:
                del r["type"]
            kept, _ = R.sort_items(rows)
        finally:
            R.ask = ask
        self.assertEqual([(k["src"], k["tier"]) for k in kept], [("hn", "main"), ("metr", "main")])

    def test_lists_and_roundups_are_dropped_but_news_is_not(self):
        for bad in ("17 AI manufacturing startups to watch, according to VCs", "Top 10: Europe’s biggest funding rounds of 2026", "VIDEO YEAR IN REVIEW: AI Transforms Manufacturing Operations", "Five predictions for physical AI in 2027",
                    "Oliver (@o): Here are 9 GitHub projects for CAD your agent can drive", "Startup Funding News Today, December 15, 2026: assemblean", "2026 In Review: Faster Design, Harder To Trust", "2027 Predictions and Outlook: 3D Printing Software",
                    "⚡ Recap: WeChat 0-Click, Microsoft 365 Spoofing", "In Other News: Tanker Cyberattacks, EU Quantum Act", "30th November – Threat Intelligence Report"):
            self.assertFalse(R.passes(c(bad), "none"), bad)
        for good in ("Vertical raises $15m to develop autonomous AI engineer", "Two robots weld a bridge in Oslo", "PTC announces Orion AI platform and 10+ AI agents", "Siemens adds three tools to NX", "Hexagon study reveals gap between industrial autonomy ambitions and adoption"):
            self.assertTrue(R.passes(c(good), "none"), good)
        self.assertTrue(R.passes(c("Top 10 failure modes of LLM agents", kind="paper"), "none"))

    def test_general_sites_pass_on_security_news_without_ai(self):
        for good in ("Hackers steal 8.5 million records from tax agency", "Undersea cable cut slows internet in Finland", "Cloud provider offline for six hours after fire", "Government orders internet shutdown", "NIST picks a post-quantum standard", "CVE-2026-1234 is being exploited", "$90M drained from exchange"):
            self.assertTrue(R.passes(c(good), "cyber"), good)
        for bad in ("Bitcoin passes $200,000", "New phone has a better camera", "AI model writes poems"):
            self.assertFalse(R.passes(c(bad), "cyber"), bad)
        self.assertTrue(R.passes(c("AI model writes poems"), "ai/cyber"))
        self.assertTrue(R.passes(c("Ransomware shuts hospital"), "ai/cyber"))
        self.assertFalse(R.passes(c("Ransomware shuts hospital"), "ai"))
        self.assertFalse(R.passes(c("New phone has a better camera"), "ai/cyber"))
        self.assertEqual({s["need"] for s in R.sources_fields.SOURCES} - {"ai", "none", "cyber", "ai/cyber"}, set())

    def test_minor_item_keeps_its_title_and_gets_a_checked_description(self):
        it, cut = R.finish([c("Narrow paper", "It is 3 times faster.", tier="also")], dict(g=0, facts="It is 3 times faster. It costs 9 dollars.", companies=["Acme"], topics=["CFD"]))
        self.assertEqual((it["head"], it["facts"], it["cos"], it["topics"], cut), ("Narrow paper", "It is 3 times faster.", ["Acme"], ["CFD"], 1))

    def test_remarks_about_the_source_are_removed(self):
        text = "Acme launched a CAD agent. The source gives no further detail."
        self.assertEqual(R.checked(text, set()), ("Acme launched a CAD agent.", 0))
        self.assertEqual(R.checked("The open-source tool does not need a licence.", set())[0], "The open-source tool does not need a licence.")

    def test_filler_is_left_out_but_papers_and_accelerator_companies_stay(self):
        gs = [[c("Trend piece", "x" * 600, tier="also", type="article")], [c("A paper", "x" * 600, tier="also", type="paper")], [c("Acme", "x" * 600, tier="also", type="company", acc="YC Fall 2026")]]
        for n, g in enumerate(gs):
            g[0]["url"] += str(n)
        old, R.describe = R.describe, lambda groups, field: {i: dict(facts="A fact.", filler=True, companies=[], topics=[]) for i in range(len(groups))}
        try:
            self.assertEqual([i["head"] for i in R.write_items(gs, "engineering")[0]], ["A paper", "Acme"])
        finally:
            R.describe = old

    def test_nine_fields_share_one_list_and_file_each_headline_once(self):
        ask, R.ask = R.ask, lambda *a, **k: {"keep": [dict(i=0, type="policy", tier="main", stage="safety/governance", maturity="product"), dict(i=1, type="launch", tier="also", stage="law/contracts", maturity="product"),
                                                      dict(i=1, type="launch", tier="also", stage="finance/markets", maturity="product"), dict(i=2, type="paper", tier="also", stage="cad", maturity="research"),
                                                      dict(i=3, type="article", tier="also", stage="cyber/flaws", maturity="product")]}
        R.use(R.sources_fields)
        try:
            rows = [c(), c(), c(), c()]
            for r in rows:
                del r["type"]
            kept, _ = R.sort_items(rows)
            self.assertEqual([(k["field"], k["stage"], k["maturity"]) for k in kept], [("safety", "governance", ""), ("law", "contracts", "product"), ("cyber", "flaws", "")])
            it = R.finish([c("A law passes", url="https://www.wired.com/a")], dict(e("A law passes"), major=True))[0]
            self.assertIs(it["major"], True)
            self.assertNotIn("major", R.finish([c("Small", tier="also", url="https://www.wired.com/b")], e("Small"))[0])
        finally:
            R.ask = ask
            R.use(R.sources)
        self.assertNotIn("major", R.finish([c("A tool")], e("A tool"))[0])

    def test_one_event_in_two_fields_is_kept_where_it_has_most_coverage(self):
        a, b, d = [dict(c("Bill signed"), field="law", stage="courts")], [dict(c("Governor signs bill"), field="safety", stage="governance"), dict(c("Bill now law"), field="safety", stage="governance")], [dict(c("Other"), field="law", stage="firms")]
        ask, R.ask = R.ask, lambda *x, **k: {"groups": [dict(new=[0, 1, 99])]}
        groups = {"law": [a, d], "safety": [b]}
        try:
            self.assertEqual(R.merge_fields(groups), 1)
        finally:
            R.ask = ask
        self.assertEqual(sum(len(g) for g in groups["safety"]) + sum(len(g) for g in groups["law"]), 4)
        self.assertEqual(len(groups["law"]) + len(groups["safety"]), 2)

    def test_two_written_entries_about_one_event_become_one(self):
        item = lambda n, d, head, src, **k: dict(id=n, d=d, type="launch", tier="main", head=head, src=[dict(n=u, u=u) for u in src], sig={}, **k)
        a, b = item("a", "2026-12-21", "Lab launches Model 5", ["https://a.com/1", "https://b.com/1"]), item("b", "2026-12-20", "Lab introduces Model 5", ["https://c.com/1", "https://a.com/1"], major=True)
        o, z = item("o", R.NOW.date().isoformat(), "Firm buys Shop", ["https://a.com/2"]), item("z", R.NOW.date().isoformat(), "Firm acquires Shop", ["https://d.com/2", "https://e.com/2"])
        new, dbs, ask = {"general": [a], "software": [b, z]}, {"general": {"items": [o]}, "software": {"items": []}}, R.ask
        R.ask = lambda *_, **__: {"groups": [dict(same=[0, 1]), dict(same=[2, 3, 99])]}
        try:
            self.assertEqual(R.merge_written(new, dbs), 2)
        finally:
            R.ask = ask
        self.assertEqual((new["general"], new["software"]), ([], [b]))
        self.assertEqual((len(b["src"]), b["d"], b["major"]), (3, "2026-12-20", True))
        self.assertEqual(len(o["src"]), 3)  # what is already on the page stays, and gains the new links

    def test_no_entry_is_left_without_a_description_and_links_are_named(self):
        it, _ = R.finish([c("A tool", "It scored 60%.")], e("Tool scores 60%", "It beat rivals by 12.5 points."))
        self.assertEqual(it["facts"], "Published on arxiv.org under the title “A tool”.")
        h = c("Why X", url="https://news.ycombinator.com/item?id=1", noread=True, links_to="https://www.example.com/why")
        self.assertIn("(a link to example.com)", R.label(h))
        self.assertIsNone(R.readable(h))
        self.assertEqual(R.readable(dict(h, links_to="https://arxiv.org/abs/2612.00002")), "https://arxiv.org/abs/2612.00002")

    def test_every_area_and_website_of_the_shared_fields_is_known_to_the_page(self):
        js = (R.ROOT / "docs" / "fields.js").read_text()
        for f, d in {**R.sources.FIELDS, **R.sources_fields.FIELDS}.items():
            block = js.split(f"  {f}: {{")[1].split("} }")[0]
            self.assertEqual([a for a in d["areas"] if f"{a}: " not in block], [], f)
        self.assertEqual({s["home"] for s in R.sources_fields.SOURCES}, set(R.sources_fields.FIELDS))

    def test_x_api_reply_is_read(self):
        j = {"data": [{"id": "2057203608207466982", "author_id": "7", "text": "New CAD agent", "created_at": "2026-12-20T10:00:00.000Z", "public_metrics": {"like_count": 42}}], "includes": {"users": [{"id": "7", "username": "maker", "name": "Maker"}]}}
        p = R.parse_x_api(j)[0]
        self.assertEqual((p["url"], p["likes"], p["title"]), ("https://x.com/maker/status/2057203608207466982", 42, "Maker (@maker): New CAD agent"))
        self.assertEqual(R.parse_x_api({"meta": {"result_count": 0}}), [])
        with self.assertRaises(R.Blocked):
            R.parse_x_api({"title": "Unauthorized"})


if __name__ == "__main__":
    unittest.main()
