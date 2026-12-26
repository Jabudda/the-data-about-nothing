"""Python-side checks: datasets, analytical claims, the examples and the workbook.

Run:  python -m unittest tests.test_python -v      (from the repository root)
"""
import json
import os
import statistics
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))

import generate_datasets  # noqa: E402
from tdan import load  # noqa: E402


def rows(key):
    return load("datasets")[key]["table"]["rows"]


class Datasets(unittest.TestCase):
    def test_generator_reproduces_the_committed_registry(self):
        built = json.loads(json.dumps(generate_datasets.build()))
        self.assertEqual(built, load("datasets"))

    def test_seeded_generators_are_deterministic(self):
        self.assertEqual(generate_datasets.gen_wait_times(1989), generate_datasets.gen_wait_times(1989))
        self.assertNotEqual(generate_datasets.gen_wait_times(1), generate_datasets.gen_wait_times(2))

    def test_csv_files_exist_for_every_dataset(self):
        for key, item in load("datasets").items():
            self.assertTrue((ROOT / "public" / item["file"]).exists(), key)

    def test_monthly_categories_sum_to_their_totals(self):
        orgs = load("datasets")["org_monthly"]["orgs"]
        for org_id in ("latte-larry", "mocha-joe", "chemical-bank"):
            org = orgs[org_id]
            metric = next(m for m in org["metrics"] if m["key"] == org["categories"]["metric"])
            for month, parts in enumerate(org["categories"]["values"]):
                self.assertEqual(sum(parts), metric["values"][month], f"{org_id} month {month}")


class Claims(unittest.TestCase):
    """Numbers quoted in the registry text must match the data."""

    def test_wait_times(self):
        waits = [r[2] for r in rows("wait_times")]
        self.assertAlmostEqual(statistics.mean(waits), 6.3, delta=0.05)
        self.assertAlmostEqual(statistics.median(waits), 2.6, delta=0.05)
        self.assertAlmostEqual(sum(w > 15 for w in waits) / len(waits), 0.10, delta=0.01)

    def test_meeting_index_confounder(self):
        import numpy as np
        data = rows("meeting_index")
        size, hours, delivered = (np.array([r[i] for r in data], dtype=float) for i in (1, 2, 3))
        self.assertAlmostEqual(np.corrcoef(hours, delivered)[0, 1], 0.70, delta=0.005)
        residual = lambda v: v - np.polyval(np.polyfit(size, v, 1), size)  # noqa: E731
        self.assertLess(abs(np.corrcoef(residual(hours), residual(delivered))[0, 1]), 0.1)

    def test_trade(self):
        data = rows("trade")
        totals = [sum(r[1:]) for r in data]
        self.assertEqual((totals[0], totals[-1]), (500, 672))
        self.assertEqual(round(data[0][1] / totals[0] * 100), 62)
        self.assertEqual(round(data[-1][1] / totals[-1] * 100), 28)
        self.assertEqual(round(data[-1][2] / totals[-1] * 100), 38)
        self.assertEqual(round(data[-1][4] / totals[-1] * 100), 22)
        first_month_exports_lead = next(r[0] for r in data if r[2] > r[1])
        self.assertEqual(first_month_exports_lead, "Oct")
        self.assertEqual(data[-1][4] / data[0][4], 5)

    def test_forecast(self):
        gaps = [(f - a) / a * 100 for _, f, a in rows("forecast")]
        self.assertAlmostEqual(gaps[0], 1.0, delta=0.05)
        self.assertEqual(round(gaps[-1]), 138)
        self.assertGreater(gaps[3], 20)           # April
        self.assertLess(gaps[2], 20)              # March
        self.assertGreater(gaps[2], 15)           # a 15% rule triggers in March
        self.assertLess(gaps[1], 15)

    def test_loyalty(self):
        active = [r[1] for r in rows("loyalty")]
        self.assertEqual((max(active), active[-1]), (1310, 610))
        self.assertEqual(round((active[-1] - 1310) / 1310 * 100), -53)
        self.assertTrue(all(b < a for a, b in zip(active[3:], active[4:])))

    def test_policy_workflow(self):
        steps = rows("policy_workflow")
        self.assertEqual(sum(s[2] for s in steps), 492)                     # 8.2 minutes
        self.assertEqual(sum(s[2] for s in steps if s[1] == "Value-adding"), 60)
        self.assertEqual(len(steps), 9)

    def test_pending_transaction(self):
        stages = rows("pending_transaction")
        work = sum(end - start for _, kind, start, end in stages if kind == "Work")
        self.assertAlmostEqual(work, 2.0, places=6)
        self.assertEqual(stages[-1][3], 68.0)

    def test_automation_and_refills(self):
        automation = rows("automation")
        self.assertEqual((sum(r[1] for r in automation), sum(r[2] for r in automation)), (27, 30))
        refills = rows("refills")
        self.assertEqual(sum(r[1] for r in refills), 5690)
        self.assertEqual(round(5690 / load("datasets")["refills"]["refills_poured"], 2), 0.60)
        self.assertEqual(refills[0][0], "Labor (pour time)")

    def test_portfolio_and_inventory(self):
        projects = sorted(rows("innovation_portfolio"), key=lambda r: -r[1])[:3]
        self.assertEqual((sum(p[3] for p in projects), sum(p[2] for p in projects)), (790, 45))
        missing = [r[1] for r in rows("missing_inventory")]
        self.assertEqual(round((missing[0] + missing[1]) / sum(missing) * 100), 94)

    def test_coffee_rush(self):
        data = load("datasets")["coffee_rush"]
        cube = data["cube"]
        for month in cube:
            totals = [sum(day) for day in month]
            self.assertEqual(totals.index(max(totals)), 4, "Friday is the busiest day")
        self.assertEqual(data["hours"][cube[0][0].index(max(cube[0][0]))], "8a")
        self.assertEqual(data["hours"][cube[5][0].index(max(cube[5][0]))], "7a")
        self.assertGreater(cube[5][0][9], 2 * cube[0][0][9])       # Monday 3 p.m. more than doubles
        self.assertEqual(max(max(day) for day in cube[5][:5]), 76)
        self.assertEqual(max(max(day) for day in cube[5][5:]), 54)

    def test_chart_crime_numbers(self):
        crimes = {c["id"]: c for c in load("crimes")["items"]}
        d = crimes["missing-denominator"]["data"]
        rates = [c / t * 1000 for c, t in zip(d["complaints"], d["transactions"])]
        self.assertEqual([round(r) for r in rates], [10, 15, 32, 8, 25])
        p = crimes["misleading-percent"]["data"]
        change = [c - b for b, c in zip(p["previous"], p["current"])]
        self.assertEqual(change, [6, 80, 48, 536, 192])
        self.assertEqual(round(change[0] / p["previous"][0] * 100), 100)
        monthly = load("datasets")["org_monthly"]["orgs"]["mocha-joe"]["metrics"]
        revenue = next(m for m in monthly if m["key"] == "revenue")["values"]
        price = next(m for m in monthly if m["key"] == "price")["values"]
        self.assertEqual((round(revenue[-1] / revenue[0] * 100), round(price[-1] / price[0] * 100)), (82, 115))


class Examples(unittest.TestCase):
    def test_every_example_renders(self):
        """Run all 31 examples and the foundational charts into a temporary folder."""
        with tempfile.TemporaryDirectory() as folder:
            env = dict(os.environ, TDAN_CHARTS_DIR=folder, MPLBACKEND="Agg")
            result = subprocess.run([sys.executable, str(ROOT / "python" / "generate_assets.py")],
                                    capture_output=True, text=True, env=env, cwd=ROOT)
            self.assertEqual(result.returncode, 0, result.stdout[-2000:] + result.stderr[-2000:])
            made = {p.name for p in Path(folder).iterdir()}
            for n in range(1, 32):
                self.assertIn(f"vis-{n:03d}.png", made)
            for name in ("vis-015.gif", "vis-016.gif", "vis-023.svg", "vis-023-before.svg", "vis-031-statuses.png",
                         "foundation-bar.png", "foundation-waterfall.pdf", "vis-005.svg", "vis-005.pdf"):
                self.assertIn(name, made)
            self.assertIn('filter="url(#glow)"', (Path(folder) / "vis-023.svg").read_text())
            self.assertNotIn("url(#glow)", (Path(folder) / "vis-023-before.svg").read_text())

    def test_icon_paths_parse(self):
        from tdan.svgpath import icon_path
        for name in load("icons")["icons"]:
            path = icon_path(name)
            self.assertGreater(len(path.vertices), 3, name)
            self.assertLessEqual(abs(path.vertices).max(), 0.5 + 1e-9, name)


class Workbook(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import warnings

        import generate_workbook
        import openpyxl
        cls.folder = tempfile.TemporaryDirectory()
        path = Path(cls.folder.name) / "guide.xlsx"
        _, cls.info = generate_workbook.build(path)
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            cls.book = openpyxl.load_workbook(path)
        cls.sheets = [name for name, _ in generate_workbook.SHEETS]

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def test_fourteen_sheets_in_order(self):
        self.assertEqual(self.book.sheetnames, self.sheets)
        self.assertEqual(len(self.sheets), 14)

    def test_master_index_lists_all_31(self):
        sheet = self.book["Visualization Master Index"]
        ids = [sheet.cell(row=r, column=1).value for r in range(5, 36)]
        self.assertEqual(ids, [f"VIS-{n:03d}" for n in range(1, 32)])
        headers = [sheet.cell(row=4, column=c).value for c in range(1, 15)]
        self.assertEqual(headers[0], "Visualization ID")
        self.assertEqual(headers[-1], "Website detail page")
        self.assertIsNotNone(sheet.cell(row=5, column=14).hyperlink)
        self.assertEqual(sheet.freeze_panes, "C5")
        self.assertIsNotNone(sheet.auto_filter.ref)

    def test_comparison_matrix_formulas(self):
        sheet = self.book["Chart Comparison Matrix"]
        top = self.info["weights_top"]
        weights = [sheet.cell(row=top + 2 + i, column=3).value for i in range(6)]
        self.assertEqual(weights, [30, 25, 20, 10, 10, 5])
        self.assertTrue(str(sheet.cell(row=top + 2, column=4).value).startswith("=IF(SUM("))
        self.assertTrue(sheet.protection.sheet)
        self.assertFalse(sheet.cell(row=top + 2, column=3).protection.locked)       # weight: input
        self.assertTrue(sheet.cell(row=top + 2, column=4).protection.locked)        # formula
        self.assertEqual(len(self.info["expected"]), 60)
        total = sum(weights)
        for row, score, verdict in self.info["expected"]:
            ratings = [sheet.cell(row=row + 1, column=6 + k).value for k in range(6)]
            recomputed = round(sum(w / total * r for w, r in zip(weights, ratings)) / 5 * 100, 1)
            self.assertAlmostEqual(recomputed, score, places=6)
            self.assertTrue(str(sheet.cell(row=row + 1, column=12).value).startswith("=ROUND(("))
            self.assertFalse(sheet.cell(row=row + 1, column=6).protection.locked)   # rating: input
            self.assertIn(verdict, ("Recommended", "Too close to call", ""))

    def test_chart_examples_embed_31_images_and_native_charts(self):
        sheet = self.book["Chart Examples"]
        self.assertEqual(len(sheet._images), 31)
        self.assertGreaterEqual(len(sheet._charts), 8)
        self.assertEqual(len(self.book["Chart Crimes"]._charts), 2)

    def test_reference_sheets_are_complete(self):
        self.assertEqual(self.book["Business Scenarios"].max_row, 4 + 20)
        self.assertEqual(self.book["Fictional Business Profiles"].max_row, 4 + 5)
        self.assertGreaterEqual(self.book["Glossary"].max_row, 4 + 30)
        crimes = self.book["Chart Crimes"]
        self.assertEqual([crimes.cell(row=r, column=1).value for r in range(5, 18)],
                         [c["title"] for c in load("crimes")["items"]])
        start = self.book["Start Here"]
        links = [cell.hyperlink.location for row in start.iter_rows() for cell in row if cell.hyperlink and cell.hyperlink.location]
        for name in self.sheets[1:]:
            self.assertTrue(any(name in link for link in links), name)


if __name__ == "__main__":
    unittest.main()
