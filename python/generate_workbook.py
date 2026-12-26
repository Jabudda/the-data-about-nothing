"""Build the downloadable Excel guide from the registry.

Run:  python python/generate_workbook.py

Writes ``public/downloads/The_Data_About_Nothing_Visualization_Guide.xlsx``.
Every word and number comes from ``registry/*.json`` and every picture from
``public/charts`` (run ``generate_assets.py`` first), so the workbook cannot
drift from the website.

Conventions used throughout the workbook:
  * gold cells are inputs you may change
  * grey cells hold formulas and are locked on the protected sheet
  * the sheet "Chart Comparison Matrix" is protected without a password
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import xlsxwriter
from xlsxwriter.utility import xl_col_to_name, xl_rowcol_to_cell

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tdan import CHARTS, ROOT, load  # noqa: E402

OUTPUT = ROOT / "public" / "downloads" / "The_Data_About_Nothing_Visualization_Guide.xlsx"
CHARCOAL, GREEN, CREAM, GOLD, EMERALD = "#202329", "#14532D", "#FCF5E8", "#EDC666", "#1AB062"
INPUT_FILL, FORMULA_FILL, BAND, RULE = "#FFF2CC", "#EDEDED", "#F6F3EA", "#D9D4C7"
SHEETS = [
    ("Start Here", "What this workbook is and how to move around it."),
    ("Visualization Master Index", "All 31 components: purpose, classification, data needs, trade-offs."),
    ("Chart Selection Guide", "Start from the business question and find a suitable chart."),
    ("Chart Comparison Matrix", "Editable weights and ratings with live suitability scores."),
    ("Python Code Reference", "The Matplotlib source for every component."),
    ("Fictional Business Profiles", "The five organizations in the business district."),
    ("Business Scenarios", "Twenty scenarios, each with a chart and a lesson."),
    ("Sample Datasets", "The synthetic data behind the scenarios."),
    ("Chart Examples", "Native Excel charts plus a picture of each of the 31 components."),
    ("Chart Crimes", "Thirteen misleading charts, what is wrong and how to fix them."),
    ("KPI Definitions", "What each KPI means, its formula and what to watch for."),
    ("Design Standards", "The rules the site's charts follow, and why."),
    ("Glossary", "Plain-language definitions."),
    ("Resources", "Documentation, standards and further reading."),
]


class Book:
    """Thin wrapper around an XlsxWriter workbook with the shared styles."""

    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.wb = xlsxwriter.Workbook(str(path), {"strings_to_urls": False})
        self.widths = {}
        self.wb.set_properties({
            "title": "The Data About Nothing: Visualization Guide",
            "subject": "Data visualization quick reference (synthetic data)",
            "author": "The Data About Nothing",
            "comments": "Unofficial educational project. All data is synthetic.",
        })
        base = {"font_name": "Calibri", "font_size": 11, "valign": "top"}
        f = self.wb.add_format
        self.fmt = {
            "title": f({**base, "bold": True, "font_size": 20, "font_color": CHARCOAL, "valign": "vcenter"}),
            "subtitle": f({**base, "italic": True, "font_color": "#5F6670", "text_wrap": True}),
            "h2": f({**base, "bold": True, "font_size": 13, "font_color": GREEN, "bottom": 2, "bottom_color": EMERALD}),
            "header": f({**base, "bold": True, "font_color": CREAM, "bg_color": GREEN, "text_wrap": True,
                         "valign": "vcenter", "border": 1, "border_color": GREEN}),
            "header_dark": f({**base, "bold": True, "font_color": CREAM, "bg_color": CHARCOAL, "text_wrap": True,
                              "valign": "vcenter", "border": 1, "border_color": CHARCOAL}),
            "cell": f({**base, "text_wrap": True, "border": 1, "border_color": RULE}),
            "cell_bold": f({**base, "text_wrap": True, "bold": True, "border": 1, "border_color": RULE}),
            "cell_center": f({**base, "text_wrap": True, "align": "center", "border": 1, "border_color": RULE}),
            "band": f({**base, "text_wrap": True, "border": 1, "border_color": RULE, "bg_color": BAND}),
            "code": f({"font_name": "Consolas", "font_size": 9, "valign": "top", "text_wrap": True,
                       "border": 1, "border_color": RULE, "bg_color": "#F7F7F7"}),
            "link": f({**base, "font_color": "#1F5FBF", "underline": 1, "text_wrap": True, "border": 1,
                       "border_color": RULE}),
            "nav": f({**base, "font_color": "#1F5FBF", "underline": 1}),
            "text": f({**base, "text_wrap": True}),
            "bold": f({**base, "bold": True, "text_wrap": True}),
            "note": f({**base, "italic": True, "font_color": "#5F6670", "text_wrap": True, "font_size": 10}),
            "int": f({**base, "num_format": "#,##0", "border": 1, "border_color": RULE}),
            "dec": f({**base, "num_format": "#,##0.0", "border": 1, "border_color": RULE}),
            "input_pct": f({**base, "num_format": '0"%"', "bg_color": INPUT_FILL, "border": 1,
                            "border_color": "#BF9000", "align": "center", "locked": False, "bold": True}),
            "input_int": f({**base, "num_format": "0", "bg_color": INPUT_FILL, "border": 1,
                            "border_color": "#BF9000", "align": "center", "locked": False}),
            "formula_pct": f({**base, "num_format": "0.0%", "bg_color": FORMULA_FILL, "border": 1,
                              "border_color": RULE, "align": "center"}),
            "formula_score": f({**base, "num_format": "0.0", "bg_color": FORMULA_FILL, "border": 1,
                                "border_color": RULE, "align": "center", "bold": True}),
            "formula_text": f({**base, "bg_color": FORMULA_FILL, "border": 1, "border_color": RULE,
                               "bold": True, "font_color": GREEN}),
            "swatch_label": f({**base, "border": 1, "border_color": RULE}),
        }

    def sheet(self, name, widths, tab=GREEN):
        ws = self.wb.add_worksheet(name)
        ws.set_tab_color(tab)
        ws.hide_gridlines(2)
        for col, width in enumerate(widths):
            ws.set_column(col, col, width)
        ws.set_row(0, 30)
        ws.write(0, 0, name, self.fmt["title"])
        ws.write_url(1, 0, "internal:'Start Here'!A1", self.fmt["nav"], "← Back to Start Here")
        self.widths[name] = widths
        return ws

    def note(self, ws, text, columns=5):
        """A one-paragraph note under the title, merged across the first columns."""
        widths = self.widths[ws.get_name()][:columns]
        span = len(widths) - 1
        lines = max(1, -(-len(text) // max(40, int(sum(widths) * 1.15))))
        ws.set_row(2, 16 * lines + 6)
        if span > 0:
            ws.merge_range(2, 0, 2, span, text, self.fmt["note"])
        else:
            book.note(ws, text, self.fmt["note"])

    def table(self, ws, top, headers, rows, formats=None, header="header", banded=True,
              heights=None, autofilter=True):
        """Write a header row and data rows. Returns the row index after the table."""
        ws.set_row(top, 32)
        for col, title in enumerate(headers):
            ws.write(top, col, title, self.fmt[header])
        for r, row in enumerate(rows):
            for col, value in enumerate(row):
                style = (formats or {}).get(col)
                if isinstance(value, tuple):                      # (url, label)
                    if value[0]:
                        ws.write_url(top + 1 + r, col, value[0], self.fmt["link"], value[1])
                    else:
                        ws.write(top + 1 + r, col, value[1], self.fmt["cell"])
                    continue
                if style is None:
                    style = "band" if banded and r % 2 else "cell"
                    if isinstance(value, (int, float)) and not isinstance(value, bool):
                        style = "int" if float(value).is_integer() else "dec"
                ws.write(top + 1 + r, col, "" if value is None else value, self.fmt[style])
            if heights:
                ws.set_row(top + 1 + r, heights)
        if autofilter and rows:
            ws.autofilter(top, 0, top + len(rows), len(headers) - 1)
        return top + len(rows) + 1


def join(items, bullet="• "):
    return "\n".join(f"{bullet}{item}" for item in items)


def detail_url(site, vis_id):
    return f"{site['url']}#/gallery/{vis_id.lower()}"


def ref_name(ref, vis_by_id, foundations):
    if ref in vis_by_id:
        return f"{ref} {vis_by_id[ref]['name']}"
    return foundations.get(ref, ref)


# --- Sheets -----------------------------------------------------------------
def start_here(book, site):
    ws = book.wb.add_worksheet("Start Here")
    ws.set_tab_color(CHARCOAL)
    ws.hide_gridlines(2)
    ws.set_column(0, 0, 3)
    ws.set_column(1, 1, 34)
    ws.set_column(2, 2, 78)
    ws.set_column(3, 3, 22)
    icon = ROOT / "public" / "branding" / "icon-192.png"
    if icon.exists():
        ws.insert_image(1, 3, str(icon), {"x_scale": 0.62, "y_scale": 0.62, "object_position": 3})
    ws.set_row(1, 34)
    ws.write(1, 1, site["name"], book.fmt["title"])
    ws.write(2, 1, "Visualization Guide", book.fmt["h2"])
    ws.write(2, 2, "", book.fmt["h2"])
    ws.set_row(3, 22)
    ws.merge_range(3, 1, 3, 2, site["tagline"], book.fmt["bold"])
    ws.set_row(4, 50)
    ws.merge_range(4, 1, 4, 2, site["disclaimer"])

    ws.write(6, 1, "How to use this workbook", book.fmt["h2"])
    ws.write(6, 2, "", book.fmt["h2"])
    steps = [
        ("1. Start with the question", "Use Chart Selection Guide to go from a business question to a chart."),
        ("2. Look up the chart", "Visualization Master Index lists all 31 components with trade-offs and alternatives."),
        ("3. Compare two options", "Chart Comparison Matrix scores charts with weights you can change."),
        ("4. Borrow the code", "Python Code Reference holds the Matplotlib source for every component."),
        ("5. Check your work", "Chart Crimes and Design Standards list the common ways charts mislead."),
    ]
    for i, (step, text) in enumerate(steps):
        ws.write(7 + i, 1, step, book.fmt["bold"])
        ws.write(7 + i, 2, text, book.fmt["text"])

    ws.write(13, 1, "Worksheets", book.fmt["h2"])
    ws.write(13, 2, "", book.fmt["h2"])
    for i, (name, description) in enumerate(SHEETS[1:]):
        ws.write_url(14 + i, 1, f"internal:'{name}'!A1", book.fmt["nav"], name)
        ws.write(14 + i, 2, description, book.fmt["text"])

    row = 14 + len(SHEETS)
    ws.write(row, 1, "Reading the cells", book.fmt["h2"])
    ws.write(row, 2, "", book.fmt["h2"])
    ws.write(row + 1, 1, "Input cell", book.fmt["input_int"])
    ws.write(row + 1, 2, "Gold cells are inputs. Change them freely.", book.fmt["text"])
    ws.write(row + 2, 1, "Formula cell", book.fmt["formula_score"])
    ws.write(row + 2, 2, "Grey cells hold formulas. They are locked on the Chart Comparison Matrix sheet "
             "(Review > Unprotect Sheet; there is no password).", book.fmt["text"])
    ws.write(row + 4, 1, "The five questions", book.fmt["h2"])
    ws.write(row + 4, 2, "", book.fmt["h2"])
    for i, question in enumerate(site["guidingQuestions"]):
        ws.write(row + 5 + i, 1, f"Question {i + 1}", book.fmt["bold"])
        ws.write(row + 5 + i, 2, question, book.fmt["text"])
    ws.write(row + 11, 1, site["philosophy"], book.fmt["bold"])
    ws.write(row + 11, 2, f"{site['name']}: {site['closing']}", book.fmt["text"])
    ws.write(row + 13, 1, "Website", book.fmt["bold"])
    ws.write_url(row + 13, 2, site["url"], book.fmt["nav"], site["url"])
    ws.write(row + 14, 1, "Source code", book.fmt["bold"])
    ws.write_url(row + 14, 2, site["repository"], book.fmt["nav"], site["repository"])


def master_index(book, site, vis, orgs):
    classes = {c["id"]: c["name"] for c in vis["classifications"]}
    org_names = {o["id"]: o["name"] for o in orgs["items"]}
    org_names["all"] = "All five organizations"
    vis_by_id = {v["id"]: v for v in vis["items"]}
    foundations = {f["id"]: f["name"] for f in vis["foundations"]}
    headers = ["Visualization ID", "Visualization name", "Classification", "Analytical objective",
               "Recommended use case", "Data requirements", "Advantages", "Disadvantages",
               "Alternative visualization", "Complexity level", "Static or interactive",
               "Relevant fictional organization", "Matplotlib reference", "Website detail page"]
    ws = book.sheet("Visualization Master Index", [14, 30, 24, 42, 36, 40, 42, 42, 34, 12, 14, 22, 36, 26])
    book.note(ws, "Classification matters: only analytical chart types compete with each other. Labeling, "
             "styling, interface and infrastructure components are added to a chart, not chosen instead of one.")
    rows = []
    for v in vis["items"]:
        rows.append([
            v["id"], v["name"], classes[v["classification"]], v["objective"], v["useCase"],
            v["dataRequirements"], join(v["advantages"]), join(v["disadvantages"]),
            join(ref_name(a["ref"], vis_by_id, foundations) if a["ref"] != v["id"] else a["name"]
                 for a in v["alternatives"]),
            v["complexity"], v["mode"], org_names[v["org"]],
            (v["matplotlib"][0]["url"], v["matplotlib"][0]["title"]),
            (detail_url(site, v["id"]), f"Open {v['id']} on the website"),
        ])
    end = book.table(ws, 3, headers, rows, formats={0: "cell_bold", 9: "cell_center", 10: "cell_center"},
                     heights=96)
    ws.freeze_panes(4, 2)
    for text, color, font in (("Low", "#DDF3E4", "#14532D"), ("Medium", "#FFF2CC", "#7F6000"),
                              ("High", "#FBE0D6", "#8A2F12")):
        ws.conditional_format(4, 9, end - 1, 9, {"type": "cell", "criteria": "==", "value": f'"{text}"',
                                                  "format": book.wb.add_format({"bg_color": color, "font_color": font, "bold": True})})
    ws.conditional_format(4, 2, end - 1, 2, {"type": "text", "criteria": "begins with", "value": "Analytical",
                                              "format": book.wb.add_format({"bold": True, "font_color": GREEN})})
    ws.write(end + 1, 0, "Foundational charts used for comparison", book.fmt["h2"])
    for i, f in enumerate(vis["foundations"]):
        ws.write(end + 2 + i, 0, f["id"], book.fmt["cell_bold"])
        ws.write(end + 2 + i, 1, f["name"], book.fmt["cell"])
        ws.write(end + 2 + i, 2, "Foundational chart", book.fmt["cell"])
        ws.write(end + 2 + i, 3, f["use"], book.fmt["cell"])


def selection_guide(book, site, wizard, vis):
    vis_by_id = {v["id"]: v for v in vis["items"]}
    foundations = {f["id"]: f["name"] for f in vis["foundations"]}
    goal = next(q for q in wizard["questions"] if q["id"] == "goal")
    ws = book.sheet("Chart Selection Guide", [44, 40, 30, 30, 30, 60, 30])
    book.note(ws, "Start from the question, not from the chart. Rankings use each chart's fit rating for the "
             "question (0 to 3), then how precisely it can be read. The website's wizard refines this with "
             "five more questions.")
    rows = []
    for option in goal["options"]:
        ranked = sorted(wizard["charts"], key=lambda c: (-c["goals"].get(option["id"], 0), -c["precision"]))[:3]
        rows.append([option["label"], option["example"], *[c["name"] for c in ranked], ranked[0]["why"]])
    end = book.table(ws, 3, ["Business question", "Example", "First choice", "Second choice", "Third choice",
                             "Why the first choice fits"], rows, formats={0: "cell_bold"}, heights=62,
                     autofilter=False)
    ws.freeze_panes(4, 1)

    ws.write(end + 1, 0, "Chart catalog", book.fmt["h2"])
    labels = {q["id"]: {o["id"]: o["label"] for o in q["options"]} for q in wizard["questions"]}
    precision = {0: "Impression only", 1: "Approximate", 2: "Good", 3: "Exact"}
    rows = []
    for c in wizard["charts"]:
        best = [labels["goal"][g].split("?")[0] + "?" for g, score in c["goals"].items() if score == 3]
        suited = [name.capitalize() for name, score in c["audience"].items() if score == 2]
        link = (detail_url(site, c["ref"]), f"Open {c['ref']}") if c["ref"] in vis_by_id else ("", foundations.get(c["ref"], ""))
        rows.append([c["name"], join(best), precision[c["precision"]],
                     ", ".join(suited) or "Specialist readers",
                     {"none": "Works as a static image", "bonus": "Better when interactive",
                      "required": "Needs interaction or animation"}[c["interaction"]],
                     c["why"], link])
    book.table(ws, end + 2, ["Chart", "Best for", "Precision", "Well suited to", "Static or interactive",
                             "Why and when", "Example"], rows, formats={0: "cell_bold"}, heights=62,
               header="header_dark", autofilter=False)


def comparison_matrix(book, comp):
    ws = book.sheet("Chart Comparison Matrix", [34, 44, 15, 13, 30, 11, 11, 11, 11, 11, 11, 12, 20, 60])
    criteria = comp["criteria"]
    book.note(ws, comp["disclaimer"])

    # Weights block ---------------------------------------------------------
    top = 4
    for col, title in enumerate(["Criterion", "What it asks", "Weight (edit)", "Normalized"]):
        ws.write(top, col, title, book.fmt["header_dark"])
    total = sum(c["weight"] for c in criteria)
    for i, c in enumerate(criteria):
        r = top + 1 + i
        ws.write(r, 0, c["name"], book.fmt["cell_bold"])
        ws.write(r, 1, c["description"], book.fmt["cell"])
        ws.write_number(r, 2, c["weight"], book.fmt["input_pct"])
        ws.write_formula(r, 3, f"=IF(SUM($C${top + 2}:$C${top + 7})=0,0,C{r + 1}/SUM($C${top + 2}:$C${top + 7}))",
                         book.fmt["formula_pct"], c["weight"] / total)
        ws.set_row(r, 30)
    total_row = top + 7
    ws.write(total_row, 0, "Total", book.fmt["cell_bold"])
    ws.write(total_row, 1, "Weights need not sum to 100. They are normalized automatically.", book.fmt["cell"])
    ws.write_formula(total_row, 2, f"=SUM(C{top + 2}:C{top + 7})", book.fmt["formula_score"], total)
    ws.write_formula(total_row, 3, f"=SUM(D{top + 2}:D{top + 7})", book.fmt["formula_pct"], 1)
    ws.data_validation(top + 1, 2, top + 6, 2, {"validate": "decimal", "criteria": "between", "minimum": 0,
                                                 "maximum": 1000, "error_title": "Weight",
                                                 "error_message": "Enter a weight of zero or more."})
    # Rubric and method, to the right of the weights
    ws.merge_range(top, 5, top, 8, "Rating rubric", book.fmt["header_dark"])
    for i, level in enumerate(comp["rubric"]):
        ws.write(top + 1 + i, 5, level["score"], book.fmt["cell_center"])
        ws.merge_range(top + 1 + i, 6, top + 1 + i, 8, level["label"], book.fmt["cell"])
    ws.merge_range(top, 10, top, 13, "How the score is calculated", book.fmt["header_dark"])
    ws.merge_range(top + 1, 10, top + 6, 13,
                   comp["formula"] + "\n\nExample: ratings of 5, 5, 5, 4, 5, 2 with the default weights give "
                   "(0.30×5 + 0.25×5 + 0.20×5 + 0.10×4 + 0.10×5 + 0.05×2) ÷ 5 = 95.0.\n\n"
                   "Ratings differ by audience because the same chart is easier or harder for different "
                   "readers. Filter the Audience column to see one audience at a time.", book.fmt["cell"])

    # Ratings table ---------------------------------------------------------
    head = top + 9
    headers = ["Comparison", "Business question", "Audience", "Option", "Chart",
               *[c["name"].split(" ")[0] if c["id"] != "density" else "Density" for c in criteria],
               "Suitability score", "Verdict", "Why this chart rates as it does"]
    short = {"alignment": "Alignment", "ease": "Ease", "precision": "Precision", "density": "Density",
             "accessibility": "Accessibility", "engagement": "Engagement"}
    headers[5:11] = [short[c["id"]] for c in criteria]
    ws.set_row(head, 34)
    for col, title in enumerate(headers):
        ws.write(head, col, title, book.fmt["header"])
    cases = {c["id"]: c for c in comp["cases"]}
    weight_cells = [f"$D${top + 2 + i}" for i in range(6)]
    row = head + 1
    first = row
    expected = []
    for preset in comp["presets"]:
        case = cases[preset["case"]]
        for audience in comp["audiences"]:
            pair = []
            for option, key in (("A", preset["a"]), ("B", preset["b"])):
                ratings = case["candidates"][key][audience["id"]]
                score = sum(c["weight"] / total * rating for c, rating in zip(criteria, ratings)) / 5 * 100
                pair.append((option, key, ratings, round(score, 1)))
            for index, (option, key, ratings, score) in enumerate(pair):
                partner = row + 1 if index == 0 else row - 1
                other = pair[1 - index][3]
                verdict = "Too close to call" if abs(score - other) < 2 else "Recommended" if score > other else ""
                ws.write(row, 0, preset["title"], book.fmt["cell_bold"])
                ws.write(row, 1, case["question"], book.fmt["cell"])
                ws.write(row, 2, audience["name"], book.fmt["cell"])
                ws.write(row, 3, f"Option {option}", book.fmt["cell_center"])
                ws.write(row, 4, comp["charts"][key]["name"], book.fmt["cell"])
                for k, rating in enumerate(ratings):
                    ws.write_number(row, 5 + k, rating, book.fmt["input_int"])
                terms = "+".join(f"{xl_col_to_name(5 + k)}{row + 1}*{weight_cells[k]}" for k in range(6))
                ws.write_formula(row, 11, f"=ROUND(({terms})/5*100,1)", book.fmt["formula_score"], score)
                ws.write_formula(
                    row, 12,
                    f'=IF(ABS(L{row + 1}-L{partner + 1})<2,"Too close to call",IF(L{row + 1}>L{partner + 1},"Recommended",""))',
                    book.fmt["formula_text"], verdict)
                ws.write(row, 13, case["candidates"][key]["note"], book.fmt["cell"])
                ws.set_row(row, 34)
                expected.append((row, score, verdict))
                row += 1
    last = row - 1
    ws.autofilter(head, 0, last, len(headers) - 1)
    ws.data_validation(first, 5, last, 10, {"validate": "integer", "criteria": "between", "minimum": 1,
                                            "maximum": 5, "error_title": "Rating",
                                            "error_message": "Ratings run from 1 (poor fit) to 5 (excellent)."})
    ws.conditional_format(first, 5, last, 10, {"type": "3_color_scale", "min_color": "#F4C7B8",
                                               "mid_color": "#FFF2CC", "max_color": "#BFE6CB",
                                               "min_type": "num", "min_value": 1, "mid_type": "num",
                                               "mid_value": 3, "max_type": "num", "max_value": 5})
    ws.conditional_format(first, 11, last, 11, {"type": "data_bar", "bar_color": EMERALD, "bar_solid": True,
                                                "min_type": "num", "min_value": 0, "max_type": "num",
                                                "max_value": 100})
    ws.conditional_format(first, 12, last, 12, {"type": "text", "criteria": "containing", "value": "Recommended",
                                                "format": book.wb.add_format({"bg_color": "#DDF3E4", "font_color": GREEN, "bold": True})})
    ws.freeze_panes(head + 1, 1)
    ws.protect("", {"autofilter": True, "sort": True, "format_columns": True, "format_rows": True,
                    "select_locked_cells": True, "select_unlocked_cells": True})
    return {"weights_top": top, "first": first, "last": last, "expected": expected}


def docstring_summary(path: Path) -> str:
    text = path.read_text(encoding="utf-8")
    match = re.search(r'"""(.*?)"""', text, re.S)
    if not match:
        return ""
    parts = [p.strip() for p in match.group(1).strip().split("\n\n")]
    body = " ".join(" ".join(parts[1:]).split()) if len(parts) > 1 else ""
    return body


def code_reference(book, site, vis):
    ws = book.sheet("Python Code Reference", [12, 30, 34, 52, 34, 110])
    book.note(ws, "Each example imports the small shared helper package 'tdan' (theme, dataset loader, save). "
             "To run one: pip install -r requirements.txt, then python python/generate_assets.py vis-005. "
             "Double-click a source cell and copy its contents to take the code.")
    rows = []
    folder = ROOT / "python" / "visualizations"
    for v in vis["items"]:
        path = folder / v["python"]
        rows.append([v["id"], v["name"], f"python/visualizations/{v['python']}", docstring_summary(path),
                     (v["matplotlib"][0]["url"], v["matplotlib"][0]["title"]),
                     path.read_text(encoding="utf-8")[:32000]])
    foundations = folder / "foundations.py"
    rows.append(["Foundations", "Bar, line, scatter, histogram, box plot and waterfall",
                 "python/visualizations/foundations.py", docstring_summary(foundations),
                 (site["repository"], "Repository"), foundations.read_text(encoding="utf-8")[:32000]])
    for name, label in (("__init__.py", "Shared helper: theme, loader, save"),
                        ("effects.py", "Shared helper: blur, shadow and lighting filters"),
                        ("svgpath.py", "Shared helper: SVG path parser")):
        path = ROOT / "python" / "tdan" / name
        rows.append(["tdan", label, f"python/tdan/{name}", docstring_summary(path),
                     (site["repository"], "Repository"), path.read_text(encoding="utf-8")[:32000]])
    book.table(ws, 3, ["ID", "Component", "File", "What the code demonstrates", "Matplotlib reference",
                       "Source code (double-click, then copy)"], rows,
               formats={0: "cell_bold", 5: "code"}, heights=150)
    ws.freeze_panes(4, 2)


def profiles(book, site, orgs, scenarios):
    titles = {s["id"]: s["title"] for s in scenarios["items"]}
    ws = book.sheet("Fictional Business Profiles", [22, 30, 36, 36, 52, 40, 40, 46, 40])
    book.note(ws, orgs["note"])
    rows = [[o["name"], o["industry"], o["personality"], o["slogan"], o["profile"], join(o["focus"]),
             o["question"], o["dashboardLesson"], join(titles[s] for s in o["scenarios"])]
            for o in orgs["items"]]
    book.table(ws, 3, ["Organization", "Industry", "Business personality", "Fictional slogan", "Profile",
                       "Analytical focus", "The question its dashboard asks", "What the dashboard teaches",
                       "Scenarios"], rows, formats={0: "cell_bold"}, heights=150)
    ws.freeze_panes(4, 1)


def scenario_sheet(book, site, scenarios, orgs):
    org_names = {o["id"]: o["name"] for o in orgs["items"]}
    ws = book.sheet("Business Scenarios", [34, 26, 28, 34, 46, 36, 52, 46, 18, 26])
    book.note(ws, "Every scenario is fictional. The lesson is real.")
    rows = []
    for s in scenarios["items"]:
        names = "All five organizations" if len(s["orgs"]) == 5 else " vs. ".join(org_names[o] for o in s["orgs"])
        rows.append([s["title"], names, s["visualization"], s["lesson"], s["story"], s["question"],
                     s["reveal"], s["action"], ", ".join(s["related"]),
                     (f"{site['url']}#/district/scenario/{s['id']}", "Open on the website")])
    book.table(ws, 3, ["Scenario", "Organization", "Recommended visualization", "Analytical lesson", "Story",
                       "Business question", "What the data reveals", "Action", "Related components",
                       "Website"], rows, formats={0: "cell_bold"}, heights=110)
    ws.freeze_panes(4, 1)


def datasets_sheet(book, site, datasets):
    ws = book.sheet("Sample Datasets", [34, 24, 20, 20, 20, 20, 20, 20, 30])
    book.note(ws, "All data is synthetic. Seeded datasets are reproducible: the seed is listed. Larger "
             "datasets show their first rows here; the full files are in the website's Download Center.")
    keys = [k for k in datasets if k != "org_monthly"]
    index_top = 3
    ws.set_row(index_top, 32)
    for col, title in enumerate(["Dataset", "Organization", "Rows", "Seed", "Jump to data", "Full CSV"]):
        ws.write(index_top, col, title, book.fmt["header"])
    positions = {}
    cursor = index_top + len(keys) + 3
    limit = 60
    for key in keys:
        item = datasets[key]
        table = item["table"]
        positions[key] = cursor
        ws.merge_range(cursor, 0, cursor, 5, item["title"], book.fmt["h2"])
        ws.merge_range(cursor + 1, 0, cursor + 1, 8, item["description"], book.fmt["note"])
        for col, title in enumerate(table["columns"]):
            ws.write(cursor + 2, col, title, book.fmt["header_dark"])
        shown = table["rows"][:limit]
        for r, data_row in enumerate(shown):
            for col, value in enumerate(data_row):
                if isinstance(value, (int, float)) and not isinstance(value, bool):
                    style = "int" if float(value).is_integer() else "dec"
                    ws.write_number(cursor + 3 + r, col, value, book.fmt[style])
                else:
                    ws.write(cursor + 3 + r, col, "" if value is None else value, book.fmt["cell"])
        item["_first_row"] = cursor + 3
        item["_shown"] = len(shown)
        cursor += 3 + len(shown)
        if len(table["rows"]) > limit:
            ws.write(cursor, 0, f"… {len(table['rows']) - limit:,} more rows in the CSV file.", book.fmt["note"])
            cursor += 1
        cursor += 2
    for i, key in enumerate(keys):
        item = datasets[key]
        r = index_top + 1 + i
        ws.write(r, 0, item["title"], book.fmt["cell_bold"])
        ws.write(r, 1, item["org"], book.fmt["cell"])
        ws.write_number(r, 2, len(item["table"]["rows"]), book.fmt["int"])
        ws.write(r, 3, item.get("seed", "Fixed values"), book.fmt["cell_center"])
        ws.write_url(r, 4, f"internal:'Sample Datasets'!A{positions[key] + 1}", book.fmt["link"], "Go to data")
        ws.write_url(r, 5, site["url"] + item["file"], book.fmt["link"], item["file"].split("/")[-1])
    ws.freeze_panes(4, 1)
    return positions


def native_chart(book, kind, title, categories, series, options=None):
    chart = book.wb.add_chart(kind)
    for s in series:
        chart.add_series({"categories": categories, **s})
    chart.set_title({"name": title, "name_font": {"size": 11, "bold": True}})
    chart.set_legend({"position": "bottom"})
    chart.set_size({"width": 520, "height": 300})
    chart.set_chartarea({"border": {"color": RULE}})
    for key, value in (options or {}).items():
        getattr(chart, key)(value)
    return chart


def chart_examples(book, site, vis, datasets):
    ws = book.sheet("Chart Examples", [44, 44, 4, 44, 44])
    book.note(ws, "Section 1 holds NATIVE EXCEL CHARTS: click one to edit it, and change the data on the "
             "Sample Datasets sheet to see it update. Section 2 holds PICTURES rendered by Python and "
             "Matplotlib: they are images and cannot be edited here. Animations and interactive components "
             "are shown as still images.")
    ws.write(4, 0, "Section 1 · Native Excel charts (editable)", book.fmt["h2"])
    sheet = "'Sample Datasets'"

    def rng(key, col, rows=None):
        item = datasets[key]
        first = item["_first_row"]
        count = rows or item["_shown"]
        letter = xl_col_to_name(col)
        return f"={sheet}!${letter}${first + 1}:${letter}${first + count}"

    def head(key, col):
        return f"={sheet}!${xl_col_to_name(col)}${datasets[key]['_first_row']}"

    charts = []
    charts.append(native_chart(book, {"type": "column"}, "Bar chart: customer satisfaction, zero-based (%)",
                               rng("coffee_feud", 0, 1),
                               [{"name": head("coffee_feud", 2), "values": rng("coffee_feud", 2, 1), "fill": {"color": "#2F77D0"}, "data_labels": {"value": True}},
                                {"name": head("coffee_feud", 3), "values": rng("coffee_feud", 3, 1), "fill": {"color": "#12924F"}, "data_labels": {"value": True}}],
                               {"set_y_axis": {"min": 0, "max": 100, "major_gridlines": {"visible": True, "line": {"color": RULE}}}}))
    charts.append(native_chart(book, {"type": "line"}, "Line chart: forecast vs. actual (units)",
                               rng("forecast", 0),
                               [{"name": head("forecast", 1), "values": rng("forecast", 1), "line": {"color": "#2F77D0", "dash_type": "dash", "width": 2}},
                                {"name": head("forecast", 2), "values": rng("forecast", 2), "line": {"color": "#12924F", "width": 2}}],
                               {"set_y_axis": {"min": 0, "num_format": "#,##0", "major_gridlines": {"visible": True, "line": {"color": RULE}}}}))
    palette = ["#12924F", "#2F77D0", "#C98A0A", "#D6417F"]
    charts.append(native_chart(book, {"type": "area", "subtype": "stacked"}, "Stacked area: revenue by shipment type ($K)",
                               rng("trade", 0),
                               [{"name": head("trade", k + 1), "values": rng("trade", k + 1), "fill": {"color": palette[k]}} for k in range(4)],
                               {"set_y_axis": {"major_gridlines": {"visible": True, "line": {"color": RULE}}}}))
    charts.append(native_chart(book, {"type": "doughnut"}, "Donut: free refill cost by component ($)",
                               rng("refills", 0),
                               [{"values": rng("refills", 1), "data_labels": {"percentage": True, "leader_lines": True},
                                 "points": [{"fill": {"color": c}} for c in ["#12924F", "#2F77D0", "#C98A0A", "#D6417F", "#7A5FE0", "#DC5A2C"]]}],
                               {"set_hole_size": 55}))
    charts.append(native_chart(book, {"type": "scatter"}, "Scatter: meeting hours vs. deliverables",
                               rng("meeting_index", 2),
                               [{"name": "Teams", "values": rng("meeting_index", 3),
                                 "marker": {"type": "circle", "size": 6, "fill": {"color": "#2F77D0"}, "border": {"color": "#FFFFFF"}},
                                 "trendline": {"type": "linear", "line": {"color": "#666666", "dash_type": "dash"}}}],
                               {"set_x_axis": {"name": "Weekly meeting hours", "major_gridlines": {"visible": False}},
                                "set_y_axis": {"name": "Deliverables per quarter", "major_gridlines": {"visible": True, "line": {"color": RULE}}},
                                "set_legend": {"none": True}}))
    survey_colors = ["#DC5A2C", "#EAA286", "#C9C5BB", "#93B8E6", "#2F77D0"]
    charts.append(native_chart(book, {"type": "bar", "subtype": "percent_stacked"}, "Likert-style stacked bar: survey responses (%)",
                               rng("survey", 0),
                               [{"name": head("survey", k + 2), "values": rng("survey", k + 2), "fill": {"color": survey_colors[k]}, "gap": 60} for k in range(5)],
                               {"set_y_axis": {"reverse": True}, "set_x_axis": {"major_gridlines": {"visible": True, "line": {"color": RULE}}}}))
    charts.append(native_chart(book, {"type": "bar"}, "Bar chart: missing units by location",
                               rng("missing_inventory", 0),
                               [{"name": "Units missing", "values": rng("missing_inventory", 1), "fill": {"color": "#2F77D0"},
                                 "data_labels": {"value": True, "num_format": "#,##0"}}],
                               {"set_y_axis": {"reverse": True}, "set_x_axis": {"num_format": "#,##0", "major_gridlines": {"visible": True, "line": {"color": RULE}}},
                                "set_legend": {"none": True}}))
    charts.append(native_chart(book, {"type": "line"}, "Line chart: active loyalty members",
                               rng("loyalty", 0),
                               [{"name": head("loyalty", 1), "values": rng("loyalty", 1), "line": {"color": "#12924F", "width": 2.25},
                                 "marker": {"type": "circle", "size": 5, "fill": {"color": "#12924F"}, "border": {"color": "#FFFFFF"}}}],
                               {"set_y_axis": {"min": 0, "num_format": "#,##0", "major_gridlines": {"visible": True, "line": {"color": RULE}}},
                                "set_legend": {"none": True}}))
    row = 5
    for i, chart in enumerate(charts):
        ws.insert_chart(row + (i // 2) * 16, 0 if i % 2 == 0 else 3, chart, {"x_offset": 4, "y_offset": 4})
    row += ((len(charts) + 1) // 2) * 16 + 1

    ws.write(row, 0, "Section 2 · Python-rendered illustrations (Matplotlib images, not editable)", book.fmt["h2"])
    row += 1
    classes = {c["id"]: c["name"] for c in vis["classifications"]}
    block = 19
    for i, v in enumerate(vis["items"]):
        r = row + (i // 2) * block
        c = 0 if i % 2 == 0 else 3
        ws.merge_range(r, c, r, c + 1, f"{v['id']} · {v['name']}", book.fmt["cell_bold"])
        still = " Still image of an animation." if v["mode"] == "Animated" else \
                " Still image of an interactive component." if v["classification"] in ("interface", "infrastructure") else ""
        ws.merge_range(r + 1, c, r + 1, c + 1,
                       f"{classes[v['classification']]}. Python-rendered illustration.{still}", book.fmt["note"])
        image = CHARTS / f"{v['id'].lower()}.png"
        if image.exists():
            from PIL import Image
            with Image.open(image) as picture:
                width, height = picture.size
            scale = min(600 / width, 310 / height)
            ws.insert_image(r + 2, c, str(image), {"x_scale": scale, "y_scale": scale, "x_offset": 4,
                                                   "y_offset": 4, "object_position": 2,
                                                   "url": detail_url(site, v["id"]),
                                                   "tip": f"Open {v['id']} on the website"})
    ws.freeze_panes(4, 0)


def crimes_sheet(book, site, crimes, orgs, datasets):
    org_names = {o["id"]: o["name"] for o in orgs["items"]}
    org_names["all"] = "All five organizations"
    ws = book.sheet("Chart Crimes", [26, 28, 22, 46, 56, 46, 50])
    book.note(ws, crimes["intro"] + " The interactive game is on the website.")
    rows = [[c["title"], c["crime"], org_names[c["org"]], c["misleading"], c["explanation"], c["corrected"],
             c["takeaway"]] for c in crimes["items"]]
    end = book.table(ws, 3, ["Chart crime", "Offense", "Organization", "Misleading example",
                             "Explanation of the problem", "Corrected visualization", "Educational takeaway"],
                     rows, formats={0: "cell_bold"}, heights=92)
    ws.freeze_panes(4, 1)

    ws.write(end + 1, 0, "Worked example: The Coffee Conspiracy (native Excel charts)", book.fmt["h2"])
    ws.write(end + 2, 0, "Shop", book.fmt["header_dark"])
    ws.write(end + 2, 1, "Customer satisfaction (%)", book.fmt["header_dark"])
    feud = datasets["coffee_feud"]["table"]["rows"][0]
    ws.write(end + 3, 0, "Latté Larry", book.fmt["cell"])
    ws.write_number(end + 3, 1, feud[2], book.fmt["int"])
    ws.write(end + 4, 0, "Mocha Joe", book.fmt["cell"])
    ws.write_number(end + 4, 1, feud[3], book.fmt["int"])
    ws.write(end + 5, 0, "Difference (percentage points)", book.fmt["cell_bold"])
    ws.write_formula(end + 5, 1, f"=B{end + 4}-B{end + 5}", book.fmt["formula_score"], feud[2] - feud[3])
    name = "'Chart Crimes'"
    for i, (title, low) in enumerate((("Misleading: the axis starts at 90%", 90),
                                      ("Corrected: the axis starts at zero", 0))):
        chart = book.wb.add_chart({"type": "column"})
        chart.add_series({"categories": f"={name}!$A${end + 4}:$A${end + 5}",
                          "values": f"={name}!$B${end + 4}:$B${end + 5}",
                          "fill": {"color": "#DC5A2C" if low else "#2F77D0"},
                          "data_labels": {"value": True}, "gap": 120})
        chart.set_title({"name": title, "name_font": {"size": 11, "bold": True}})
        chart.set_y_axis({"min": low, "max": 100 if not low else 95,
                          "major_gridlines": {"visible": True, "line": {"color": RULE}}})
        chart.set_legend({"none": True})
        chart.set_size({"width": 420, "height": 280})
        ws.insert_chart(end + 7, 0 if i == 0 else 3, chart, {"x_offset": 4, "y_offset": 4})


def simple_sheet(book, name, widths, note, headers, rows, heights=None, freeze=1, formats=None):
    ws = book.sheet(name, widths)
    book.note(ws, note)
    end = book.table(ws, 3, headers, rows, formats=formats or {0: "cell_bold"}, heights=heights)
    ws.freeze_panes(4, freeze)
    return ws, end


def build(path: Path = OUTPUT):
    site, vis, orgs = load("site"), load("visualizations"), load("organizations")
    scenarios, comp, crimes = load("scenarios"), load("comparisons"), load("crimes")
    wizard, ref = load("wizard"), load("reference")
    datasets = {k: dict(v) for k, v in load("datasets").items()}

    book = Book(path)
    start_here(book, site)
    master_index(book, site, vis, orgs)
    selection_guide(book, site, wizard, vis)
    matrix = comparison_matrix(book, comp)
    code_reference(book, site, vis)
    profiles(book, site, orgs, scenarios)
    scenario_sheet(book, site, scenarios, orgs)
    datasets_sheet(book, site, datasets)
    chart_examples(book, site, vis, datasets)
    crimes_sheet(book, site, crimes, orgs, datasets)

    simple_sheet(book, "KPI Definitions", [30, 26, 48, 44, 14, 24, 56],
                 "Definitions for the fictional KPIs used on the dashboards. The cautions apply to real ones too.",
                 ["KPI", "Used by", "Definition", "Formula", "Unit", "Direction", "What to watch for"],
                 [[k["name"], k["org"], k["definition"], k["formula"], k["unit"], k["direction"], k["watch"]]
                  for k in ref["kpis"]], heights=62)

    ws, end = simple_sheet(book, "Design Standards", [34, 62, 62],
                           "The rules the website's charts follow. Where a Chart Crime breaks one, it is on purpose.",
                           ["Standard", "Rule", "Why"],
                           [[d["standard"], d["rule"], d["why"]] for d in ref["designStandards"]], heights=48)
    ws.write(end + 1, 0, "Presentation profiles", book.fmt["h2"])
    for i, p in enumerate(ref["profiles"]):
        ws.write(end + 2 + i, 0, p["name"], book.fmt["cell_bold"])
        ws.write(end + 2 + i, 1, p["description"], book.fmt["cell"])
    top = end + 7
    ws.write(top, 0, "Color palette (light backgrounds)", book.fmt["h2"])
    swatches = [("Emerald", "#12924F", "Series 1, brand"), ("Blue", "#2F77D0", "Series 2"),
                ("Gold", "#C98A0A", "Series 3"), ("Pink", "#D6417F", "Series 4"),
                ("Violet", "#7A5FE0", "Series 5"), ("Coral", "#DC5A2C", "Series 6"),
                ("Charcoal", "#202329", "Text and headers"), ("Cream", "#FCF5E8", "Backgrounds"),
                ("Muted gold", "#EDC666", "Accents and inputs")]
    for i, (label, color, use) in enumerate(swatches):
        ws.write(top + 1 + i, 0, f"{label}  {color}", book.wb.add_format({
            "bg_color": color, "font_color": "#FFFFFF" if label not in ("Cream", "Muted gold") else CHARCOAL,
            "bold": True, "border": 1, "border_color": RULE}))
        ws.write(top + 1 + i, 1, use, book.fmt["swatch_label"])
    ws.write(top + 11, 0, "The series order is fixed and was checked for color-vision-deficiency separation. "
             "Do not reorder it or add a seventh hue: fold extra categories into Other.", book.fmt["note"])

    simple_sheet(book, "Glossary", [28, 100], "Plain-language definitions of terms used on the site.",
                 ["Term", "Definition"], [[g["term"], g["definition"]] for g in ref["glossary"]])

    simple_sheet(book, "Resources", [52, 22, 58, 60],
                 "Matplotlib gallery examples are adapted under the Matplotlib license; see the website's About page.",
                 ["Resource", "Type", "Link", "Why it is useful"],
                 [[r["title"], r["type"], (r["url"], r["url"]) if r["url"] else ("", "Print or library"), r["note"]]
                  for r in ref["resources"]], heights=34)

    book.wb.get_worksheet_by_name("Start Here").activate()
    book.wb.close()
    return path, matrix


if __name__ == "__main__":
    out, info = build()
    print(f"Wrote {out.relative_to(ROOT)} ({out.stat().st_size / 1e6:.1f} MB), "
          f"{len(info['expected'])} scored rows")
