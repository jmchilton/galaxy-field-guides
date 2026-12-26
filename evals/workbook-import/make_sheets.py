#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""Make the guide's spreadsheets, and the broken copies used to test it.

    uv run evals/workbook-import/make_sheets.py             # rewrite content/guides/workbook-import/files/
    uv run evals/workbook-import/make_sheets.py --broken D  # write one broken sheet per known mistake to folder D
    uv run evals/workbook-import/make_sheets.py --held-out D  # a lab sheet with five libraries, see tasks.yml

The lab sheet was made for teaching. Links come from Zenodo record 3263975. Library names,
phage names, dates and places come from the public archive records listed in LIBRARIES.
"""

import argparse
import csv
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font

FILES = Path(__file__).resolve().parents[2] / "content/guides/workbook-import/files"
READS = "https://zenodo.org/records/3263975/files"

# phage, library, experiment, run, sample, collection date, isolation site, read pairs
LIBRARIES = [
    ("RYC", "B-VC", "DRX036147", "DRR039919", "SAMD00034150", "2014-08-30", "Bise, Okinawa", 7061),
    ("RYC", "D101-VC", "DRX036148", "DRR039920", "SAMD00034150", "2014-08-30", "Bise, Okinawa", 10819),
    ("RYC", "D3rd-VC", "DRX036149", "DRR039921", "SAMD00034150", "2014-08-30", "Bise, Okinawa", 10317),
    ("RYC", "S-VC", "DRX036150", "DRR039922", "SAMD00034150", "2014-08-30", "Bise, Okinawa", 11963),
    ("RYC", "VC-L", "DRX036151", "DRR039923", "SAMD00034150", "2014-08-30", "Bise, Okinawa", 23680),
    ("CKB-S1", "7-LMG", "DRX036152", "DRR039924", "SAMD00034153", "2014-08-28", "Sesoko, Okinawa", 13252),
    ("CKB-S2", "6-LMG", "DRX036164", "DRR039936", "SAMD00034152", "2014-09-01", "Sesoko, Okinawa", 8758),
]
LAB_HEADERS = ["Phage", "Library", "Forward reads", "Reverse reads", "File type", "Collection date", "Isolation site"]
GALAXY_HEADERS = ["Outer List Identifier", "Inner List Identifier", "URI 1", "URI 2", "File type", "Collection date", "Isolation site"]
FIRST_HEADERS = ["URI 1 (Forward)", "URI 2 (Reverse)", "List Identifier"]


def links(experiment):
    return [f"{READS}/{experiment}_{mate}.fastq.gz" for mate in (1, 2)]


def lab_rows():
    return [[phage, library, *links(experiment), "fastqsanger.gz", date, site]
            for phage, library, experiment, _run, _sample, date, site, _pairs in LIBRARIES]


def first_rows():
    return [[*row[2:4], row[1]] for row in lab_rows()[:3]]


def save(path, headers, rows, title="Libraries"):
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = title
    sheet.append(headers)
    for row in rows:
        sheet.append(row)
    for cell in sheet[1]:
        cell.font = Font(bold=True)
    for column in sheet.columns:
        longest = max(len(str(cell.value or "")) for cell in column)
        sheet.column_dimensions[column[0].column_letter].width = longest + 3
    sheet.freeze_panes = "A2"
    workbook.properties.creator = "Galaxy Field Guides"
    workbook.save(path)


def write_guide_files():
    save(FILES / "phage_lab_sheet.xlsx", LAB_HEADERS, lab_rows())
    save(FILES / "phage_first_import.xlsx", FIRST_HEADERS, first_rows())
    save(FILES / "phage_all_libraries.xlsx", GALAXY_HEADERS, lab_rows())
    with open(FILES / "phage_all_libraries.tsv", "w", newline="") as fh:
        csv.writer(fh, delimiter="\t", lineterminator="\n").writerows([GALAXY_HEADERS, *lab_rows()])
    check_guide_files()


def check_guide_files():
    """Open the saved files again and compare them with the table above."""
    def read(name):
        rows = [list(row) for row in load_workbook(FILES / name).active.iter_rows(values_only=True)]
        return rows[0], rows[1:]

    assert read("phage_lab_sheet.xlsx") == (LAB_HEADERS, lab_rows())
    assert read("phage_first_import.xlsx") == (FIRST_HEADERS, first_rows())
    assert read("phage_all_libraries.xlsx") == (GALAXY_HEADERS, lab_rows())
    with open(FILES / "phage_all_libraries.tsv") as fh:
        assert list(csv.reader(fh, delimiter="\t")) == [GALAXY_HEADERS, *lab_rows()]
    urls = {url for row in lab_rows() for url in row[2:4]}
    assert len(urls) == 14
    print(f"4 files written to {FILES} and read back correctly")


def write_broken_files(folder):
    """One sheet per mistake. The name says what is wrong."""
    folder.mkdir(parents=True, exist_ok=True)
    rows, headers = lab_rows(), GALAXY_HEADERS
    blank = [None] * len(headers)
    save(folder / "blank_row.xlsx", headers, [*rows[:5], blank, *rows[5:]])
    save(folder / "missing_link.xlsx", headers, [*rows[:5], [rows[5][0], rows[5][1], None, *rows[5][3:]], rows[6]])
    save(folder / "library_before_phage.xlsx", ["Outer List Identifier", "Inner List Identifier", *headers[2:]],
         [[row[1], row[0], *row[2:]] for row in rows])
    save(folder / "outer_inner_words_swapped.xlsx", ["Inner List Identifier", "Outer List Identifier", *headers[2:]], rows)
    save(folder / "reverse_not_renamed.xlsx", [*headers[:3], "Reverse reads", *headers[4:]], rows)
    save(folder / "nothing_renamed.xlsx", LAB_HEADERS, rows)
    save(folder / "reads_swapped.xlsx", headers, [[*rows[0][:2], rows[0][3], rows[0][2], *rows[0][4:]], *rows[1:]])
    save(folder / "wrong_type.xlsx", headers, [[*row[:4], "fastqillumina.gz", *row[5:]] for row in rows])
    save(folder / "no_file_type.xlsx", [*headers[:4], *headers[5:]], [[*row[:4], *row[5:]] for row in rows])
    save(folder / "sample_type_header.xlsx", [*headers, "Sample type"], [[*row, "phage DNA"] for row in rows])
    save(folder / "genome_size_header.xlsx", [*headers, "Genome size"], [[*row, "158 kb"] for row in rows])
    save(folder / "numeric_names.xlsx", FIRST_HEADERS, [[*row[:2], n] for n, row in enumerate(first_rows(), 1)])
    save(folder / "duplicate_names.xlsx", FIRST_HEADERS, [[*row[:2], "B-VC"] for row in first_rows()])
    save(folder / "bad_link.xlsx", FIRST_HEADERS, [[row[0].replace("_1.", "_9."), *row[1:]] if n == 0 else row for n, row in enumerate(first_rows())])
    # The workbook Galaxy makes has a second sheet of help. Saving with that one in front hides the data.
    save(folder / "wrong_sheet_in_front.xlsx", FIRST_HEADERS, first_rows(), title="Galaxy Data Import")
    workbook = load_workbook(folder / "wrong_sheet_in_front.xlsx")
    help_sheet = workbook.create_sheet("Supplying Extra Metadata")
    help_sheet.append(["Metadata", "Description", "Example Column Names"])
    help_sheet.append(["Name", "This is just the name of the dataset", '"Name"'])
    workbook.active = help_sheet
    workbook.save(folder / "wrong_sheet_in_front.xlsx")
    print(f"{len(list(folder.glob('*.xlsx')))} broken sheets written to {folder}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--broken", type=Path)
    parser.add_argument("--held-out", type=Path)
    args = parser.parse_args()
    if args.broken:
        write_broken_files(args.broken)
    elif args.held_out:
        args.held_out.mkdir(parents=True, exist_ok=True)
        save(args.held_out / "phage_lab_sheet.xlsx", LAB_HEADERS, [row for row in lab_rows() if row[1] not in ("S-VC", "VC-L")])
    else:
        write_guide_files()
