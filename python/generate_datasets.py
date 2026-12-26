"""Build every synthetic dataset used by The Data About Nothing.

Run:  python python/generate_datasets.py

Writes ``registry/datasets.json`` (read by the website, the Matplotlib examples
and the workbook) plus one CSV per dataset in ``public/datasets``.

Nothing here is real business data. Fixed tables come straight from the project
brief; the rest is generated with a seeded generator so results are repeatable.
The three seeded generators (wait times, meeting index, coffee rush) are
mirrored in ``src/data/generators.ts`` and a test checks that both languages
produce identical numbers.
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from tdan import REGISTRY, ROOT, Mulberry32, round0, round1  # noqa: E402

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
          "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
DATASET_DIR = ROOT / "public" / "datasets"

DEFAULT_SEEDS = {"wait_times": 1989, "meeting_index": 42, "coffee_rush": 7}


def table(columns, rows):
    return {"columns": columns, "rows": rows}


# --- Seeded generators (mirrored in src/data/generators.ts) -----------------
CHANNELS = ["Phone", "Branch", "Chat"]
TAIL_PROBABILITY = [0.11, 0.05, 0.03]


def gen_wait_times(seed: int, n: int = 600):
    """Hold times in minutes: mostly short, with a long 'black hole' tail."""
    rng = Mulberry32(seed)
    rows = []
    for i in range(n):
        channel = int(rng.next() * 3)
        z = rng.normal()
        minutes = 1.2 + 2.6 * (z * z)
        if rng.next() < TAIL_PROBABILITY[channel]:
            minutes += 14 + 38 * rng.next()
        rows.append([i + 1, CHANNELS[channel], round1(minutes)])
    return rows


def gen_meeting_index(seed: int, n: int = 36):
    """Team size drives both meeting hours and deliverables (a confounder)."""
    rng = Mulberry32(seed)
    rows = []
    for i in range(n):
        size = 4 + int(rng.next() * 17)
        meetings = round1(3 + size * 0.9 + rng.normal() * 2.5)
        delivered = round1(max(1.0, 3 + size * 0.55 + rng.normal() * 2.2))
        rows.append([f"Team {i + 1:02d}", size, meetings, delivered])
    return rows


RUSH_MONTHS = MONTHS[:6]
RUSH_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
RUSH_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
DAY_FACTOR = [1.08, 0.96, 1.0, 1.02, 1.15, 0.74, 0.56]


def _peak(hour: float, center: float, width: float) -> float:
    d = (hour - center) / width
    return 1.0 / (1.0 + d * d)


def gen_coffee_rush(seed: int):
    """Orders per hour as a month x weekday x hour cube.

    The morning peak drifts earlier and an afternoon iced-coffee peak grows as
    the months pass, which is what the animated wireframe shows.
    """
    rng = Mulberry32(seed)
    cube = []
    for m in range(len(RUSH_MONTHS)):
        month = []
        month_factor = 1.0 + 0.03 * m
        for d in range(len(RUSH_DAYS)):
            weekend = d >= 5
            morning_center = (10.0 if weekend else 8.0) - 0.15 * m
            morning_width = 1.8 if weekend else 1.1
            row = []
            for hour in RUSH_HOURS:
                level = (6
                         + 52 * _peak(hour, morning_center, morning_width)
                         + 24 * _peak(hour, 12.5, 1.3)
                         + (9 + 5 * m) * _peak(hour, 15.0, 1.5))
                value = DAY_FACTOR[d] * month_factor * level + rng.normal() * 3
                row.append(max(0, round0(value)))
            month.append(row)
        cube.append(month)
    return cube


def hour_label(hour: int) -> str:
    if hour == 12:
        return "12p"
    return f"{hour}a" if hour < 12 else f"{hour - 12}p"


# --- Monthly KPI series for the five dashboards -----------------------------
def series(rng, start, end, noise, decimals=0, pins=None, floor=None):
    values = []
    for i in range(12):
        value = start + (end - start) * i / 11 + rng.normal() * noise
        if floor is not None:
            value = max(floor, value)
        values.append(round(value, decimals) if decimals else int(round(value)))
    for index, pinned in (pins or {}).items():
        values[index] = pinned
    return values


def split(total, shares):
    """Split an integer total by shares, keeping the parts summing to total."""
    weight = sum(shares)
    raw = [total * s / weight for s in shares]
    parts = [int(x) for x in raw]
    remainder = total - sum(parts)
    order = sorted(range(len(raw)), key=lambda i: raw[i] - parts[i], reverse=True)
    for i in order[:remainder]:
        parts[i] += 1
    return parts


def category_series(totals, names, start_shares, end_shares):
    rows = []
    for i, total in enumerate(totals):
        shares = [a + (b - a) * i / 11 for a, b in zip(start_shares, end_shares)]
        rows.append(split(int(round(total)), shares))
    return {"names": names, "values": rows}


def metric(key, label, unit, values, better, target=None, decimals=0, note=""):
    return {"key": key, "label": label, "unit": unit, "values": values,
            "better": better, "target": target, "decimals": decimals, "note": note}


def build_org_monthly(trade, loyalty_active, forecast_rows):
    rng = Mulberry32(2025)
    orgs = {}

    # Latte Larry -----------------------------------------------------------
    complaints = series(rng, 96, 138, 6)
    orgs["latte-larry"] = {
        "metrics": [
            metric("satisfaction", "Customer satisfaction", "%",
                   series(rng, 90, 94, 0.5, 1, {11: 94.0}), "higher", 95, 1),
            metric("complaints", "Customer complaints", "count", complaints, "lower", 80),
            metric("wait", "Average wait time", "min",
                   series(rng, 6.4, 8.2, 0.2, 1, {11: 8.2}), "lower", 5, 1),
            metric("sales", "Cups sold", "count", series(rng, 14200, 15800, 350), "higher", 15000),
            metric("compliance", "Policy compliance", "%",
                   series(rng, 88, 97, 0.8, 1, {11: 97.0}), "higher", 90, 1),
            metric("retention", "Customer retention", "%",
                   series(rng, 66, 58, 0.9, 1, {11: 58.0}), "higher", 65, 1),
            metric("productivity", "Drinks per labor hour", "drinks",
                   series(rng, 13.4, 11.5, 0.25, 1, {11: 11.5}), "higher", 14, 1),
        ],
        "categories": dict(
            label="Complaints by category", metric="complaints",
            **category_series(complaints,
                              ["Wait time", "Policy confusion", "Seating rules",
                               "Order accuracy", "Other"],
                              [0.36, 0.22, 0.18, 0.10, 0.14],
                              [0.33, 0.36, 0.19, 0.03, 0.09])),
    }

    # Mocha Joe -------------------------------------------------------------
    revenue = series(rng, 58000, 46500, 900)
    orgs["mocha-joe"] = {
        "metrics": [
            metric("revenue", "Monthly revenue", "$", revenue, "higher", 55000),
            metric("loyalty", "Active loyalty members", "count", loyalty_active, "higher", 1200),
            metric("price", "Average price per cup", "$",
                   series(rng, 4.25, 4.85, 0.03, 2, {11: 4.85}), "context", None, 2,
                   "A price is a lever, not a score: higher is not automatically better."),
            metric("margin", "Profit margin", "%",
                   series(rng, 14.5, 8.2, 0.4, 1, {11: 8.2}), "higher", 12, 1),
            metric("refill_cost", "Free refill cost", "$",
                   series(rng, 3900, 5690, 110, 0, {11: 5690}), "lower", 4000),
            metric("wait", "Average wait time", "min",
                   series(rng, 4.4, 4.1, 0.12, 1, {11: 4.1}), "lower", 4.5, 1),
            metric("satisfaction", "Customer satisfaction", "%",
                   series(rng, 90, 91, 0.4, 1, {11: 91.0}), "higher", 90, 1),
            metric("share", "Share of neighborhood coffee sales", "%",
                   series(rng, 54, 45, 0.7, 1), "higher", 50, 1),
        ],
        "categories": dict(
            label="Revenue by product", metric="revenue",
            **category_series(revenue,
                              ["Drip coffee", "Espresso drinks", "Pastries",
                               "Beans and merchandise"],
                              [0.44, 0.30, 0.18, 0.08],
                              [0.38, 0.33, 0.21, 0.08])),
    }

    # Chemical Bank ---------------------------------------------------------
    requests = series(rng, 9200, 10000, 140, 0, {11: 10000})
    errors = series(rng, 310, 400, 14, 0)
    errors[2] += 160   # quarter-end spikes that the callout example explains
    errors[8] += 210
    orgs["chemical-bank"] = {
        "metrics": [
            metric("transactions", "Transactions processed", "count",
                   series(rng, 96000, 100000, 900, 0, {11: 100000}), "higher", 98000),
            metric("requests", "Service requests", "count", requests, "context", None, 0,
                   "Volume is context. Judge it against transactions, not on its own."),
            metric("resolution", "Average resolution time", "hrs",
                   series(rng, 52, 68, 1.4, 1, {11: 68.0}), "lower", 48, 1),
            metric("qa", "Quality assurance pass rate", "%",
                   series(rng, 93.5, 91.2, 0.3, 1), "higher", 95, 1),
            metric("errors", "Process errors", "count", errors, "lower", 300),
            metric("resolved", "Requests resolved", "%",
                   series(rng, 88, 85, 0.4, 1, {11: 85.0}), "higher", 90, 1),
            metric("cost", "Cost per transaction", "$",
                   series(rng, 1.92, 2.31, 0.03, 2), "lower", 2.0, 2),
        ],
        "categories": dict(
            label="Service requests by category", metric="requests",
            **category_series(requests,
                              ["Card disputes", "Account access", "Wire transfers",
                               "Fees", "Complaints about complaints"],
                              [0.30, 0.28, 0.20, 0.18, 0.04],
                              [0.26, 0.24, 0.18, 0.17, 0.15])),
    }

    # Vandelay Industries ---------------------------------------------------
    trade_cols = trade["columns"]
    imports = [row[trade_cols.index("Imports")] for row in trade["rows"]]
    exports = [row[trade_cols.index("Exports")] for row in trade["rows"]]
    totals = [sum(row[1:]) for row in trade["rows"]]
    accuracy = [round(max(0.0, 100 - abs(f - a) / a * 100), 1) for _, f, a in forecast_rows]
    orgs["vandelay-industries"] = {
        "metrics": [
            metric("imports", "Import revenue", "$K", imports, "context", None, 0,
                   "Neither imports nor exports are good or bad alone. Watch the mix."),
            metric("exports", "Export revenue", "$K", exports, "context"),
            metric("inventory", "Inventory on hand", "units",
                   series(rng, 4800, 3900, 70), "context"),
            metric("forecast_accuracy", "Forecast accuracy", "%", accuracy, "higher", 85, 1,
                   "100 minus the absolute percentage error, floored at zero."),
            metric("ontime", "On-time shipments", "%",
                   series(rng, 91, 84, 0.6, 1), "higher", 92, 1),
            metric("missing", "Missing inventory", "units",
                   series(rng, 40, 125, 6, 0, {11: 125}), "lower", 25),
            metric("productivity", "Revenue per employee", "$K",
                   series(rng, 12.5, 10.5, 0.15, 1), "higher", 12, 1),
        ],
        "categories": dict(
            label="Revenue by shipment type ($K)", metric="total",
            names=trade_cols[1:], values=[row[1:] for row in trade["rows"]],
            totals=totals),
    }

    # Kra-America -----------------------------------------------------------
    hours = series(rng, 1800, 2600, 50)
    orgs["kra-america"] = {
        "metrics": [
            metric("ai_projects", "AI projects in flight", "count",
                   series(rng, 3, 17, 0.6, 0, {0: 3, 11: 17}), "context", None, 0,
                   "Projects started is activity. Projects that paid off is the outcome."),
            metric("automations", "Tasks automated (cumulative)", "count",
                   sorted(series(rng, 4, 38, 1.2, 0, {0: 4, 11: 38})), "higher"),
            metric("savings_est", "Estimated cost savings", "$K",
                   series(rng, 12, 96, 2.5, 0, {11: 96}), "context", None, 0,
                   "An estimate, not a result. Compare it with realized savings."),
            metric("savings_real", "Realized cost savings", "$K",
                   series(rng, 2, 9, 0.6, 0, {11: 9}, floor=0), "higher", 40),
            metric("time_saved", "Estimated time savings", "hrs",
                   series(rng, 40, 410, 12, 0), "context"),
            metric("products", "Products in development", "count",
                   series(rng, 9, 23, 0.7, 0), "context"),
            metric("shipped", "Process improvements shipped", "count",
                   [2, 1, 2, 1, 1, 0, 1, 1, 0, 1, 0, 1], "higher", 3),
            metric("meeting_hours", "Meeting hours per employee per week", "hrs",
                   series(rng, 6.5, 14.8, 0.3, 1, {11: 14.8}), "lower", 6, 1),
        ],
        "categories": dict(
            label="Project hours by activity", metric="hours",
            **category_series(hours,
                              ["Building", "Meetings about building",
                               "Naming the project", "Demo preparation"],
                              [0.58, 0.20, 0.07, 0.15],
                              [0.31, 0.41, 0.10, 0.18])),
    }
    for org in orgs.values():
        org["months"] = MONTHS
    return orgs


def build_annual_review(orgs, trade):
    """Quarterly headline numbers, derived from the monthly series so they agree."""
    def values(org_id, key):
        return next(m["values"] for m in orgs[org_id]["metrics"] if m["key"] == key)

    def quarters(series, how):
        out = []
        for q in range(4):
            chunk = series[q * 3:q * 3 + 3]
            out.append(sum(chunk) if how == "sum" else
                       chunk[-1] if how == "last" else sum(chunk) / 3)
        return out

    trade_totals = [sum(row[1:]) for row in trade["rows"]]
    plan = [
        ("Latté Larry",
         [round(v * 4.30 / 1000) for v in quarters(values("latte-larry", "sales"), "sum")],
         "Customer satisfaction", "%",
         [round(v, 1) for v in quarters(values("latte-larry", "satisfaction"), "mean")],
         ["Introduced the Ordering Policy.", "Introduced the Policy Policy.",
          "Average wait passed 7.5 minutes.",
          "Policy compliance hit a record 97%. So did the wait."]),
        ("Mocha Joe",
         [round(v / 1000) for v in quarters(values("mocha-joe", "revenue"), "sum")],
         "Active loyalty members", "members",
         quarters(values("mocha-joe", "loyalty"), "last"),
         ["Refills are free. Morale is high.", "Loyalty card changed to 12 stamps.",
          "Lost 330 loyalty members in one quarter.",
          "Refill costs reached $5,690 a month."]),
        ("Chemical Bank",
         [round(v * 0.85 / 1000) for v in quarters(values("chemical-bank", "transactions"), "sum")],
         "Average resolution time", "hrs",
         [round(v, 1) for v in quarters(values("chemical-bank", "resolution"), "mean")],
         ["Launched a form to request forms.", "Average resolution time passed 60 hours.",
          "Quarter-end process errors hit 571.",
          "Every request is 'currently being processed'."]),
        ("Vandelay Industries",
         quarters(trade_totals, "sum"),
         "Forecast accuracy", "%",
         [round(v, 1) for v in quarters(values("vandelay-industries", "forecast_accuracy"), "mean")],
         ["Forecast approved without questions.", "Unclassified revenue doubled.",
          "Forecast accuracy fell to 15% in September.", "125 units could not be found."]),
        ("Kra-America",
         [90, 85, 88, 80],
         "Meeting hours per employee per week", "hrs",
         [round(v, 1) for v in quarters(values("kra-america", "meeting_hours"), "mean")],
         ["Formed a committee to reduce meetings.", "Committee meetings up 300%.",
          "Twelve AI projects in flight.", "Estimated savings: $96K. Realized: $9K."]),
    ]
    rows = [[name, f"Q{q + 1}", revenue[q], kpi, kpi_values[q], unit, notes[q]]
            for name, revenue, kpi, unit, kpi_values, notes in plan for q in range(4)]
    return {
        "title": "The Annual Review of Nothing",
        "org": "all",
        "description": "Quarterly headline numbers for all five organizations, derived from the monthly dashboards.",
        "table": table(["Company", "Quarter", "Revenue ($K)", "Headline KPI",
                        "KPI value", "KPI unit", "Headline"], rows),
    }


def org_table(org):
    columns = ["Month"] + [f"{m['label']} ({m['unit']})" for m in org["metrics"]]
    rows = [[month] + [m["values"][i] for m in org["metrics"]]
            for i, month in enumerate(MONTHS)]
    return table(columns, rows)


# --- Assemble everything ----------------------------------------------------
def build():
    data = {}

    data["coffee_feud"] = {
        "title": "The Coffee Feud: two shops, six KPIs",
        "org": "latte-larry", "orgs": ["latte-larry", "mocha-joe"],
        "description": "Latest-month KPIs for the two rival coffee shops. The first two rows are the sample from the project brief; the rest extend it.",
        "table": table(
            ["Metric", "Unit", "Latté Larry", "Mocha Joe", "Better when"],
            [["Customer satisfaction", "%", 94, 91, "Higher"],
             ["Average wait time", "min", 8.2, 4.1, "Lower"],
             ["Repeat-visit rate", "%", 58, 66, "Higher"],
             ["Order accuracy", "%", 99.1, 95.4, "Higher"],
             ["Drinks per labor hour", "drinks", 11.5, 17.2, "Higher"],
             ["Complaints per 1,000 orders", "count", 23, 14, "Lower"]]),
    }

    data["meetings"] = {
        "title": "A Meeting to Reduce Meetings",
        "org": "kra-america",
        "description": "Meetings held each month by the committee formed to reduce meetings, beside the two outcomes it was created to change.",
        "table": table(
            ["Month", "Meetings held", "Decisions made", "Unnecessary meetings eliminated"],
            [["January", 12, 3, 0], ["February", 16, 3, 0], ["March", 23, 2, 0],
             ["April", 28, 3, 0], ["May", 36, 2, 0], ["June", 48, 3, 0]]),
    }

    data["inventory"] = {
        "title": "The Invisible Inventory",
        "org": "vandelay-industries",
        "description": "One reconciliation period at Vandelay Industries: where 500 units went.",
        "table": table(
            ["Transaction", "Units", "Type"],
            [["Starting inventory", 1000, "Total"],
             ["Customer orders", -300, "Change"],
             ["Damaged inventory", -75, "Change"],
             ["Unexplained disappearance", -125, "Change"],
             ["Remaining inventory", 500, "Total"]]),
    }

    data["complaints"] = {
        "title": "The Complaint About the Complaint",
        "org": "chemical-bank",
        "description": "10,000 synthetic service requests. 1,500 became exceptions; the second level breaks those down.",
        "table": table(
            ["Level", "Category", "Requests", "Share of all requests (%)", "Share of exceptions (%)"],
            [["All requests", "Resolved", 8500, 85.0, None],
             ["All requests", "Exceptions", 1500, 15.0, 100.0],
             ["Exceptions", "Data issues", 600, 6.0, 40.0],
             ["Exceptions", "Staffing", 450, 4.5, 30.0],
             ["Exceptions", "Process delays", 300, 3.0, 20.0],
             ["Exceptions", "Other", 150, 1.5, 10.0]]),
    }

    data["survey"] = {
        "title": "The Rules Nobody Read: customer survey",
        "org": "latte-larry",
        "description": "Six positively phrased statements, five response options, percentages of respondents.",
        "table": table(
            ["Statement", "Topic", "Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
            [["The staff greeted me in a friendly way.", "Customer service", 10, 15, 17, 32, 26],
             ["The posted policies were easy to follow.", "Policies", 26, 22, 29, 10, 13],
             ["My wait time was reasonable.", "Wait times", 35, 37, 7, 2, 19],
             ["The assigned seating worked for me.", "Seating", 32, 11, 9, 15, 33],
             ["The ordering rules improved my visit.", "Policies", 21, 29, 5, 5, 40],
             ["Overall, I enjoyed my visit.", "Overall experience", 8, 19, 5, 30, 38]]),
    }

    cube = gen_coffee_rush(DEFAULT_SEEDS["coffee_rush"])
    hours = [hour_label(h) for h in RUSH_HOURS]
    data["coffee_rush"] = {
        "title": "The Great Coffee Rush: orders per hour",
        "org": "mocha-joe", "seed": DEFAULT_SEEDS["coffee_rush"],
        "description": "Average orders per hour by month, weekday and hour. The heatmap, the 3D surface and the animated wireframe all read this one cube.",
        "months": RUSH_MONTHS, "days": RUSH_DAYS, "hours": hours, "hourValues": RUSH_HOURS,
        "cube": cube,
        "table": table(
            ["Month", "Day", "Hour", "Orders per hour"],
            [[RUSH_MONTHS[m], RUSH_DAYS[d], hours[h], cube[m][d][h]]
             for m in range(len(RUSH_MONTHS)) for d in range(7) for h in range(12)]),
    }

    data["innovation_portfolio"] = {
        "title": "The Invention Nobody Needed: innovation portfolio",
        "org": "kra-america",
        "description": "Twelve synthetic Kra-America projects with enough variables to overload a chart.",
        "table": table(
            ["Project", "Complexity (1-10)", "Est. annual value ($K)", "Cost ($K)",
             "Risk", "Status", "Usefulness (1-10)", "Schedule slip (months)"],
            [["Self-adjusting coffee cup holder", 3, 12, 45, "Low", "Launched", 4, 1],
             ["Automated meeting scheduling platform", 6, 85, 120, "Medium", "In progress", 7, 3],
             ["AI-powered complaint classifier", 7, 140, 160, "Medium", "In progress", 8, 2],
             ["Inventory-counting automation", 5, 110, 90, "Low", "Launched", 9, 0],
             ["Automated reminder system for reminders", 4, 8, 60, "Low", "Launched", 2, 0],
             ["Meeting-length forecasting engine", 8, 30, 210, "High", "Proposed", 3, 6],
             ["Blockchain suggestion box", 9, 5, 260, "High", "Shelved", 1, 9],
             ["Voice-activated stapler", 6, 3, 95, "Medium", "Shelved", 1, 5],
             ["Self-auditing expense report", 7, 95, 130, "High", "Proposed", 7, 0],
             ["Umbrella-availability dashboard", 2, 6, 15, "Low", "Launched", 3, 0],
             ["Predictive snack restocking", 4, 40, 35, "Low", "In progress", 6, 1],
             ["Holographic org chart", 10, 10, 320, "High", "Proposed", 2, 8]]),
    }

    data["baristas"] = {
        "title": "The Battle of the Baristas",
        "org": "latte-larry", "orgs": ["latte-larry", "mocha-joe"],
        "description": "Six fictional baristas, five measures, and no one who wins them all.",
        "better": ["higher", "higher", "higher", "higher", "lower"],
        "table": table(
            ["Barista", "Shop", "Drinks per hour", "Order accuracy (%)",
             "Customer rating (1-5)", "Upsell rate (%)", "Remake rate (%)"],
            [["Priya", "Latté Larry", 14, 99.4, 4.8, 12, 0.8],
             ["Desmond", "Latté Larry", 11, 99.0, 4.6, 22, 1.1],
             ["Odette", "Latté Larry", 9, 99.8, 4.9, 8, 0.4],
             ["Tobias", "Mocha Joe", 21, 94.1, 4.2, 15, 4.9],
             ["Marisol", "Mocha Joe", 18, 96.8, 4.7, 19, 2.6],
             ["Gus", "Mocha Joe", 16, 95.2, 4.4, 31, 3.8]]),
    }

    data["refills"] = {
        "title": "The Secret Cost of Free Refills",
        "org": "mocha-joe",
        "description": "What one month of 'free' refills costs Mocha Joe, by component. 9,480 refills were poured.",
        "refills_poured": 9480,
        "table": table(
            ["Cost component", "Monthly cost ($)"],
            [["Labor (pour time)", 2150], ["Coffee beans", 1840],
             ["Milk and cream", 620], ["Cups and lids", 410],
             ["Dishwashing and utilities", 380], ["Sweeteners and stirrers", 290]]),
    }

    wait_rows = gen_wait_times(DEFAULT_SEEDS["wait_times"])
    data["wait_times"] = {
        "title": "The Customer Service Black Hole: hold times",
        "org": "chemical-bank", "seed": DEFAULT_SEEDS["wait_times"],
        "description": "600 synthetic contacts. Most are answered quickly; a few fall into the black hole.",
        "table": table(["Contact", "Channel", "Minutes on hold"], wait_rows),
    }

    data["pending_transaction"] = {
        "title": "The Pending Transaction",
        "org": "chemical-bank",
        "description": "One transfer followed from request to posting. Hours are elapsed time from submission.",
        "table": table(
            ["Stage", "Type", "Start (hours)", "End (hours)"],
            [["Request submitted", "Work", 0.0, 0.2],
             ["Automated screening", "Work", 0.2, 0.5],
             ["Queue for manual review", "Waiting", 0.5, 26.5],
             ["Manual review", "Work", 26.5, 27.3],
             ["Awaiting second signature", "Waiting", 27.3, 51.3],
             ["Second signature", "Work", 51.3, 51.5],
             ["Waiting for the nightly batch", "Waiting", 51.5, 67.5],
             ["Settlement and posting", "Work", 67.5, 68.0]]),
    }

    trade = table(
        ["Month", "Imports", "Exports", "Re-exports", "Unclassified"],
        [[m, a, b, c, d] for m, a, b, c, d in zip(
            MONTHS,
            [310, 300, 295, 280, 270, 255, 240, 232, 220, 205, 196, 190],
            [120, 128, 135, 150, 160, 172, 188, 196, 210, 226, 240, 252],
            [40, 42, 45, 44, 50, 55, 58, 60, 66, 70, 74, 80],
            [30, 34, 38, 45, 52, 60, 70, 82, 95, 110, 128, 150])])
    data["trade"] = {
        "title": "Imports vs. Exports: revenue by shipment type",
        "org": "vandelay-industries",
        "description": "Monthly revenue in $K. 'Unclassified' is revenue nobody could assign to a shipment type.",
        "unit": "$K", "table": trade,
    }

    forecast_rows = list(zip(
        MONTHS,
        [1000, 1080, 1166, 1260, 1360, 1469, 1587, 1714, 1851, 1999, 2159, 2332],
        [990, 1010, 975, 1040, 1005, 960, 1020, 985, 1000, 965, 1010, 980]))
    data["forecast"] = {
        "title": "The Forecast Nobody Questioned",
        "org": "vandelay-industries",
        "description": "A January forecast assumed 8% growth every month. Actual sales stayed flat. Nobody revisited the forecast.",
        "table": table(["Month", "Forecast (units)", "Actual (units)"],
                       [list(r) for r in forecast_rows]),
    }

    data["meeting_index"] = {
        "title": "The Unnecessary Meeting Index",
        "org": "kra-america", "seed": DEFAULT_SEEDS["meeting_index"],
        "description": "36 synthetic teams. Bigger teams hold more meetings and also deliver more, so the two rise together without one causing the other.",
        "table": table(
            ["Team", "Team size", "Weekly meeting hours", "Deliverables per quarter"],
            gen_meeting_index(DEFAULT_SEEDS["meeting_index"])),
    }

    data["automation"] = {
        "title": "The Automation That Created More Work",
        "org": "kra-america",
        "description": "Weekly hours for one team before and after an automation project.",
        "table": table(
            ["Activity", "Hours per week before", "Hours per week after"],
            [["Manual data entry", 14, 4], ["Reconciliation", 6, 5],
             ["Exception handling", 3, 11], ["Reporting", 4, 4],
             ["Maintaining the automation", 0, 6]]),
    }

    data["ripple"] = {
        "title": "The Ripple Effect of a Bad Decision",
        "org": "kra-america",
        "description": "Parameters for the double-pendulum illustration. This is a metaphor for downstream effects, not a model of any business.",
        "table": table(
            ["Parameter", "Value", "Stands for"],
            [["Upper arm length", 1.0, "The decision"],
             ["Lower arm length", 1.0, "Everything downstream"],
             ["Upper mass", 1.0, "The team that decided"],
             ["Lower mass", 1.0, "The teams that live with it"],
             ["Upper start angle (degrees)", 120, "How bold the decision was"],
             ["Lower start angle (degrees)", -10, "How ready everyone else was"],
             ["Time step (seconds)", 0.02, "Simulation resolution"],
             ["Duration (seconds)", 12, "Length of the illustration"]]),
    }

    active = [1240, 1265, 1290, 1310, 1295, 1180, 1050, 940, 850, 760, 680, 610]
    new = [60, 58, 55, 52, 40, 22, 18, 15, 14, 12, 10, 9]
    previous = [1211] + active[:-1]
    data["loyalty"] = {
        "title": "The Decline of the Loyalty Card",
        "org": "mocha-joe",
        "description": "Active Mocha Joe loyalty members by month. In May the free drink moved from 8 stamps to 12.",
        "event": {"month": "May", "index": 4, "label": "Free drink moves from 8 stamps to 12"},
        "table": table(
            ["Month", "Active members", "New sign-ups", "Cards abandoned"],
            [[m, a, n, p + n - a] for m, a, n, p in zip(MONTHS, active, new, previous)]),
    }

    data["policy_workflow"] = {
        "title": "The Policy Policy: ordering a coffee",
        "org": "latte-larry",
        "description": "Every step a customer completes to get one coffee at Latté Larry, timed in seconds. The steps add up to the 8.2 minute average wait.",
        "table": table(
            ["Step", "Type", "Seconds"],
            [["Read the Ordering Policy", "Policy step", 60],
             ["Acknowledge the Policy Policy", "Policy step", 25],
             ["Join the size-specific queue", "Policy step", 110],
             ["Declare cup size in writing", "Policy step", 35],
             ["Place order", "Value-adding", 25],
             ["Recite the order back", "Policy step", 25],
             ["Pay", "Value-adding", 20],
             ["Stand on the designated waiting tile", "Policy step", 177],
             ["Receive coffee", "Value-adding", 15]]),
    }

    data["confidential_report"] = {
        "title": "The Extremely Confidential Coffee Report",
        "org": "all",
        "description": "Cups of coffee per employee per working day, by organization.",
        "table": table(
            ["Company", "Cups per employee per day"],
            [["Kra-America", 7.2], ["Chemical Bank", 5.6], ["Latté Larry", 4.1],
             ["Mocha Joe", 3.8], ["Vandelay Industries", 2.9]]),
    }

    data["ll_scorecard"] = {
        "title": "Latté Larry KPI scorecard",
        "org": "latte-larry",
        "description": "Latest month against target. Attainment is actual divided by target, inverted for measures where lower is better.",
        "table": table(
            ["KPI", "Actual", "Target", "Unit", "Better when", "Attainment (%)"],
            [[k, a, t, u, b, round((a / t if b == "Higher" else t / a) * 100, 1)]
             for k, a, t, u, b in [
                 ("Policy compliance", 97.0, 90, "%", "Higher"),
                 ("Customer satisfaction", 94.0, 95, "%", "Higher"),
                 ("Customer retention", 58.0, 65, "%", "Higher"),
                 ("Drinks per labor hour", 11.5, 14, "drinks", "Higher"),
                 ("Average wait time", 8.2, 5, "min", "Lower")]]),
    }

    data["transactions_by_channel"] = {
        "title": "Chemical Bank transactions by channel",
        "org": "chemical-bank",
        "description": "One month of 100,000 synthetic transactions, by channel.",
        "table": table(
            ["Channel", "Transactions"],
            [["Mobile app", 48200], ["Branch", 21600], ["ATM", 17450],
             ["Phone", 8950], ["Mail", 3800]]),
    }

    data["missing_inventory"] = {
        "title": "Vandelay Industries: missing units by location",
        "org": "vandelay-industries",
        "description": "Units that could not be found at year end. The values span four orders of magnitude, which is the point of the labeling example.",
        "table": table(
            ["Location", "Units missing"],
            [["Warehouse A", 18400], ["Warehouse B", 9800], ["The Annex", 1250],
             ["Overflow lot", 480], ["Front desk", 12]]),
    }

    orgs = build_org_monthly(trade, active, forecast_rows)
    data["org_monthly"] = {
        "title": "Monthly KPIs for the five dashboards",
        "org": "all",
        "description": "Twelve months of synthetic KPIs per organization, generated with seed 2025.",
        "seed": 2025, "orgs": orgs,
        "table": org_table(orgs["latte-larry"]),
    }
    data["annual_review"] = build_annual_review(orgs, trade)
    for org_id, org in orgs.items():
        data[f"monthly_{org_id.replace('-', '_')}"] = {
            "title": f"Monthly KPIs: {org_id}", "org": org_id,
            "description": "Twelve months of synthetic KPIs, generated with seed 2025.",
            "table": org_table(org),
        }

    for key, item in data.items():
        item["key"] = key
        item["synthetic"] = True
        item["file"] = f"datasets/{key.replace('_', '-')}.csv"
    return data


def write(data):
    REGISTRY.mkdir(exist_ok=True)
    DATASET_DIR.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (REGISTRY / "datasets.json").write_text(text + "\n", encoding="utf-8")
    (DATASET_DIR / "all-datasets.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for key, item in data.items():
        path = ROOT / "public" / item["file"]
        with open(path, "w", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            writer.writerow(item["table"]["columns"])
            writer.writerows(item["table"]["rows"])
    return len(data)


if __name__ == "__main__":
    count = write(build())
    print(f"Wrote {count} datasets to registry/datasets.json and public/datasets/")
