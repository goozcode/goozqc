#!/usr/bin/env python3
"""Stage 1 — Deterministic Excel extraction.

Reads every .xlsx in correction-history/raw/ and writes one JSON record per
data row to correction-history/stage1-extracted/. No interpretation — just
mechanical extraction of cell values keyed by the column headers in row 1.

Usage:
    python3 correction-history/normalize.py
"""

import json
import sys
from pathlib import Path

try:
    import openpyxl
except ImportError:
    sys.exit("openpyxl not installed. Run: pip3 install openpyxl")

SCRIPT_DIR = Path(__file__).parent.resolve()
RAW_DIR = SCRIPT_DIR / "raw"
OUT_DIR = SCRIPT_DIR / "stage1-extracted"

NON_CORRECTION_SHEETS = {
    "cover", "index", "sign-off", "signoff", "summary",
    "toc", "template", "key", "legend", "instructions",
}

MIN_NON_EMPTY_CELLS = 2


def safe_str(value) -> str:
    if value is None:
        return ""
    return str(value).strip()


def extract_file(xlsx_path: Path) -> int:
    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    count = 0

    for sheet_name in wb.sheetnames:
        if sheet_name.lower().strip() in NON_CORRECTION_SHEETS:
            print(f"  skip sheet '{sheet_name}' (non-correction tab)")
            continue

        ws = wb[sheet_name]
        rows = list(ws.iter_rows(values_only=True))
        if len(rows) < 2:
            continue

        # Row 1 = headers; blank header cells get a positional fallback name
        headers = [
            safe_str(h) if safe_str(h) else f"col_{i}"
            for i, h in enumerate(rows[0])
        ]

        for row_idx, row in enumerate(rows[1:], start=2):
            cell_values = [safe_str(v) for v in row]
            non_empty = sum(1 for v in cell_values if v)
            if non_empty < MIN_NON_EMPTY_CELLS:
                continue

            # Skip rows that look like repeated headers
            if all(
                cell_values[i] == headers[i]
                for i in range(min(len(headers), len(cell_values)))
                if headers[i] and cell_values[i]
            ):
                continue

            record = {
                "file": xlsx_path.name,
                "sheet": sheet_name,
                "row": row_idx,
                "cells": {
                    headers[i]: cell_values[i]
                    for i in range(min(len(headers), len(cell_values)))
                },
            }

            slug = (
                f"{xlsx_path.stem}__{sheet_name}__{row_idx:04d}"
                .replace(" ", "_")
                .replace("/", "-")
            )
            out_path = OUT_DIR / f"{slug}.json"
            out_path.write_text(json.dumps(record, indent=2, ensure_ascii=False))
            count += 1

    wb.close()
    return count


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    xlsx_files = sorted(RAW_DIR.glob("*.xlsx"))
    if not xlsx_files:
        print(f"No .xlsx files found in {RAW_DIR}. Drop Excel files there and re-run.")
        return

    total = 0
    for xlsx_path in xlsx_files:
        print(f"Processing {xlsx_path.name}…")
        n = extract_file(xlsx_path)
        print(f"  extracted {n} rows")
        total += n

    print(f"\nStage 1 complete: {total} rows → {OUT_DIR}")


if __name__ == "__main__":
    main()
