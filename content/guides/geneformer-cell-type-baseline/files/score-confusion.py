"""Recover scores from an aggregate table with reference labels in rows."""
import argparse
import csv
from pathlib import Path


def read_matrix(path):
    with path.open(encoding="utf-8", newline="") as handle:
        header, *rows = csv.reader(handle, delimiter="\t")
    labels = header[1:]
    if (
        not header or header[0] != "reference_label" or not labels
        or len(set(labels)) != len(labels) or len(rows) != len(labels)
        or any(len(row) != len(header) for row in rows)
        or [row[0] for row in rows] != labels
    ):
        raise ValueError("Use a square table with identical row and column labels in the same order.")
    matrix = [[int(value) for value in row[1:]] for row in rows]
    if any(value < 0 for row in matrix for value in row) or any(not sum(row) for row in matrix):
        raise ValueError("Counts must be nonnegative and every reference label must occur.")
    return labels, matrix


def counts_and_f1(matrix, index):
    correct = matrix[index][index]
    missed = sum(matrix[index]) - correct
    extra = sum(row[index] for row in matrix) - correct
    f1 = 2 * correct / (2 * correct + extra + missed)
    return correct, extra, missed, f1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("table", type=Path)
    parser.add_argument("--label", default="CL:0000895")
    args = parser.parse_args()
    try:
        labels, matrix = read_matrix(args.table)
        chosen = labels.index(args.label)
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")

    total = sum(map(sum, matrix))
    correct = sum(matrix[index][index] for index in range(len(labels)))
    per_label = [counts_and_f1(matrix, index) for index in range(len(labels))]
    tp, fp, fn, f1 = per_label[chosen]
    print(f"Labels: {len(labels)}")
    print(f"Accuracy: {correct}/{total} = {correct / total:.4f}")
    print(f"{args.label}: TP={tp}, FP={fp}, FN={fn}, F1={f1:.4f}")
    macro_f1 = sum(score[-1] for score in per_label) / len(labels)
    print(f"Macro F1: {macro_f1:.4f}")


if __name__ == "__main__":
    main()
