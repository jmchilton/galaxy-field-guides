#!/usr/bin/env python3
"""Check the parcel inputs, Galaxy job lineage, and held-out score. Needs only Python."""

import argparse
import csv
import io
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "scripts/galaxy"))
from capture import Capture  # noqa: E402
from state import Checks, Galaxy  # noqa: E402

HISTORY = "Parcel lane classification"
TRAIN = "parcels-train.tsv"
HELD_OUT = "parcels-held-out.tsv"
PREDICTIONS = "Parcel predictions"
TOOL = "toolshed.g2.bx.psu.edu/repos/bgruening/sklearn_svm_classifier/sklearn_svm_classifier/1.0.11.2"
FEATURES = ["width_offset_mm", "height_offset_mm"]
TRAINING_ROWS = [
    (-8, -6, 0), (-7, -4, 0), (-5, -7, 0), (-4, -3, 0), (-3, -5, 0), (-2, -4, 0),
    (2, 4, 1), (3, 5, 1), (4, 3, 1), (5, 7, 1), (7, 4, 1), (8, 6, 1),
]
LABELS = {(-6, -5): 0, (6, 5): 1, (-3, -2): 1, (3, 2): 1, (-5, -2): 0, (-2, -6): 0}


def table(dataset):
    rows = list(csv.reader(io.StringIO(dataset.get("text", "")), delimiter="\t"))
    if not rows:
        return [], []
    try:
        return rows[0], [tuple(map(int, row)) for row in rows[1:]]
    except ValueError:
        return rows[0], []


def ready(dataset, datatype):
    return dataset.get("state") == "ok" and dataset.get("ext") == datatype and dataset.get("bytes", 0) > 0


def uses(job, dataset, port, direction="inputs"):
    # Galaxy uses the conditional path in the association name. Use the port at its end.
    if not dataset:
        return False
    return any(
        name.split("|")[-1] == port and link == {"src": "hda", "id": dataset["id"]}
        for name, link in job.get(direction, {}).items()
    )


def has_header(value):
    return str(value).lower() in {"true", "booltrue"}


def score(state):
    checks = Checks()
    histories = [history for history in state["histories"] if history["name"] == HISTORY]
    checks.equal("one parcel history", len(histories), 1)
    datasets = [item for history in histories for item in history["datasets"] if not item["deleted"]]

    def item(name):
        matching = [dataset for dataset in datasets if dataset["name"] == name]
        checks.equal(f"one dataset named {name}", len(matching), 1)
        return matching[0] if matching else {}

    train, held_out, predicted = map(item, (TRAIN, HELD_OUT, PREDICTIONS))
    checks.true("training table ready", ready(train, "tabular"))
    checks.true("held-out feature table ready", ready(held_out, "tabular"))
    checks.equal("training features and labels", table(train), (FEATURES + ["target"], TRAINING_ROWS))
    checks.equal("held-out rows and feature order", table(held_out), (FEATURES, list(LABELS)))

    jobs = state["jobs"]
    models = [dataset for dataset in datasets if dataset["ext"] == "h5mlm"]
    checks.equal("one fitted model", len(models), 1)
    model = models[0] if models else {}
    fit = jobs.get(model.get("job"), {})
    predict = jobs.get(predicted.get("job"), {})
    checks.true("training finished with the pinned tool and produced a model", ready(model, "h5mlm") and
                fit.get("tool") == TOOL and fit.get("state") == "ok" and uses(fit, model, "outfile_fit", "outputs"))
    checks.true("training uses only the training table for features and labels", len(fit.get("inputs", {})) == 2 and
                uses(fit, train, "infile1") and uses(fit, train, "infile2"), repr(fit.get("inputs")))
    fit_settings = fit.get("parameters", {}).get("selected_tasks", {})
    classifier = fit_settings.get("selected_algorithms", {})
    columns = classifier.get("input_options", {})
    checks.equal("LinearSVC training task and tabular inputs",
                 (fit_settings.get("selected_task"), classifier.get("selected_algorithm"), columns.get("selected_input")),
                 ("train", "LinearSVC", "tabular"))
    checks.true("both training inputs use headers", has_header(columns.get("header1")) and has_header(columns.get("header2")))
    checks.equal("target is excluded from features", columns.get("column_selector_options_1"),
                 {"selected_column_selector_option": "all_but_by_header_name", "col1": "target"})
    checks.equal("target is the sole label", columns.get("column_selector_options_2"),
                 {"selected_column_selector_option2": "by_header_name", "col2": "target"})
    checks.equal("training random state", str(classifier.get("options", {}).get("random_state")), "17")

    checks.true("prediction finished with the pinned tool and produced the table", ready(predicted, "tabular") and
                predict.get("tool") == TOOL and predict.get("state") == "ok" and
                uses(predict, predicted, "outfile_predict", "outputs"))
    checks.true("prediction reads the fitted model and the held-out features only", len(predict.get("inputs", {})) == 2 and
                uses(predict, model, "infile_model") and uses(predict, held_out, "infile_data"), repr(predict.get("inputs")))
    settings = predict.get("parameters", {}).get("selected_tasks", {})
    checks.equal("predict class labels with a header", (settings.get("selected_task"), has_header(settings.get("header")),
                 settings.get("prediction_options", {}).get("prediction_option")), ("load", True, "predict"))

    header, rows = table(predicted)
    measurements = [row[:2] for row in rows]
    checks.true("predictions contain exactly the held-out rows and one binary label each",
                len(header) == 3 and header[:2] == FEATURES and measurements == list(LABELS) and
                all(len(row) == 3 and row[2] in (0, 1) for row in rows), f"found {header!r}, {rows!r}")
    matched = sum(row[2] == LABELS.get(row[:2]) for row in rows if len(row) == 3)
    # Exact counts and the missed parcel come from the local Galaxy API preflight.
    baseline = sum(label == 0 for label in LABELS.values())
    mismatches = [row[:2] for row in rows if len(row) == 3 and row[2] != LABELS.get(row[:2])]
    checks.equal("model and lane-0 baseline matches out of six", (matched, baseline), (5, 3))
    checks.equal("the missed parcel", mismatches, [(-3, -2)])
    return checks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--account", type=Path)
    source.add_argument("--state", type=Path)
    parser.add_argument("--save", type=Path)
    args = parser.parse_args()
    if args.state:
        state = json.loads(args.state.read_text())
    else:
        state = Capture(Galaxy.from_account(args.account), (TRAIN, HELD_OUT, PREDICTIONS)).everything((HISTORY,))
    if args.save:
        args.save.write_text(json.dumps(state, indent=2).replace(str(Path.home()), "~") + "\n")
    checks = score(state)
    checks.report()
    sys.exit(bool(checks.failed))


if __name__ == "__main__":
    main()
