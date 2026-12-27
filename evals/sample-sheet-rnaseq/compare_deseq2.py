#!/usr/bin/env python3
"""Does the guide's workflow give the same tables with DESeq2 +galaxy7, which it uses, and +galaxy8, which the IWC uses?

    python3 evals/sample-sheet-rnaseq/make_workflow.py <other>.ga --unchanged
    python3 evals/sample-sheet-rnaseq/compare_deseq2.py --account <account file> <other>.ga

Runs both on the guide's data and compares the text of each table. Needs a running Galaxy with both versions of DESeq2
and the guide's other tools. Both versions use the same Docker image. Needs only Python.
"""

import argparse
import json
import sys
import time
from pathlib import Path

from wrong_inputs import DONE, RIGHT, WORKFLOW, Account, Checks

TABLES = ["Sample sheet table", "DESeq2 Normalized Counts", "Annotated DESeq2 results table", "Significantly differentially expressed genes"]


def outputs(galaxy, invocation):
    """{label: dataset} once the workflow's tables are finished."""
    while True:
        found = galaxy.get(f"invocations/{invocation}")
        tables = {label: galaxy.get(f"datasets/{found['outputs'][label]['id']}") for label in TABLES if label in found["outputs"]}
        states = {label: table["state"] for label, table in tables.items()}
        if found["state"] in ("failed", "cancelled") or "error" in states.values():
            sys.exit(f"error: the run is {found['state']}, with {states} and messages {found.get('messages')}")
        if len(tables) == len(TABLES) and set(states.values()) <= DONE:
            return tables
        time.sleep(10)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--account", type=Path, required=True)
    parser.add_argument("other", type=Path)
    args = parser.parse_args()
    galaxy, checks, texts, versions = Account.from_account(args.account), Checks(), [], []
    gtf = galaxy.import_annotation()
    for number, file in enumerate((WORKFLOW, args.other), 1):
        workflow_id = galaxy.make("workflows", {"workflow": json.loads(file.read_text())})["id"]
        history, status, answer = galaxy.run(workflow_id, f"DESeq2 comparison {number}", gtf, RIGHT, "wt")
        if status >= 300:
            sys.exit(f"error: Galaxy refused the run of {file} with {status}: {answer}")
        answer = answer[0] if isinstance(answer, list) else answer
        tables = outputs(galaxy, answer["id"])
        texts.append({label: galaxy.text(table["id"]) for label, table in tables.items()})
        # Galaxy may have used another version than the workflow asks for, so read it from the job
        versions += [job["tool_id"].rpartition("/")[2] for job in galaxy.get("jobs", history_id=history, limit=500) if "/deseq2/" in job["tool_id"]]
    checks.equal("the two runs used the two versions", versions, ["2.11.40.8+galaxy7", "2.11.40.8+galaxy8"])
    for label in TABLES:
        checks.true(f"{label}: the same text", texts[0][label] == texts[1][label], "the tables differ")
    checks.report()
    sys.exit(bool(checks.failed))


if __name__ == "__main__":
    main()
