"""python3 pipeline/test_refresh.py   Checks the parts that keep the site accurate. No network, no Claude."""
import datetime as dt
import unittest

import refresh as R


def c(title="T", text="", tier="main", type="launch", url="https://arxiv.org/abs/2612.00001", **k):
    return dict(src="arxiv", name="arXiv", url=url, title=title, text=text, date="2026-12-20T00:00:00+00:00", tier=tier, type=type, stage="cad", maturity="product", **k)


def e(headline="", facts="", **k):
    return dict(headline=headline, facts=facts, evidence="reported", companies=[], amount_usd_m=0, round="", scores=[], **k)


class Checks(unittest.TestCase):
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

    def test_x_api_reply_is_read(self):
        j = {"data": [{"id": "2057203608207466982", "author_id": "7", "text": "New CAD agent", "created_at": "2026-12-20T10:00:00.000Z", "public_metrics": {"like_count": 42}}], "includes": {"users": [{"id": "7", "username": "maker", "name": "Maker"}]}}
        p = R.parse_x_api(j)[0]
        self.assertEqual((p["url"], p["likes"], p["title"]), ("https://x.com/maker/status/2057203608207466982", 42, "Maker (@maker): New CAD agent"))
        self.assertEqual(R.parse_x_api({"meta": {"result_count": 0}}), [])
        with self.assertRaises(R.Blocked):
            R.parse_x_api({"title": "Unauthorized"})


if __name__ == "__main__":
    unittest.main()
