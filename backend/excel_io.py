import io
from datetime import datetime

from openpyxl import Workbook, load_workbook

from .domain_utils import normalize_domain
from .matcher import SOURCE_CONFIG


def domains_from_xlsx(file_bytes):
    workbook = load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True)
    seen = set()
    domains = []

    for worksheet in workbook.worksheets:
        for row in worksheet.iter_rows(values_only=True):
            for value in row:
                domain = normalize_domain(value)
                if domain and domain not in seen:
                    seen.add(domain)
                    domains.append(domain)

    return domains


def write_sheet(workbook, title, columns, rows):
    sheet = workbook.create_sheet(title=title[:31])
    sheet.append(columns)
    for row in rows:
        sheet.append([row.get(column, "") for column in columns])
    sheet.freeze_panes = "A2"
    for column_cells in sheet.columns:
        width = min(max(len(str(cell.value or "")) for cell in column_cells) + 2, 42)
        sheet.column_dimensions[column_cells[0].column_letter].width = width


def build_export_workbook(payload, source="all"):
    workbook = Workbook()
    workbook.remove(workbook.active)

    sources = payload.get("sources") or []
    if source == "all":
        for src in sources:
            rows = src.get("rows") or []
            if rows:
                write_sheet(workbook, src["label"], src["columns"], rows)
    else:
        src = next((s for s in sources if s["key"] == source), None)
        if src:
            write_sheet(workbook, src["label"], src["columns"], src.get("rows") or [])

    if not workbook.sheetnames:
        write_sheet(workbook, "No Matches", ["message"], [{"message": "No matched rows"}])

    output = io.BytesIO()
    workbook.save(output)
    output.seek(0)
    filename = f"winndoo_links_matcher_{source}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return filename, output.getvalue()
