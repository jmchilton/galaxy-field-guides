#!/usr/bin/env python3
"""Build the guide's workflow around the unmerged IWC workflow rnaseq-de-sample-sheet. Needs only Python.

    python3 evals/sample-sheet-rnaseq/make_workflow.py content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga

Downloads that workflow at one commit of https://github.com/galaxyproject/iwc/pull/1583 and embeds it as a subworkflow,
with the two changes in adapt() that make it fit usegalaxy.org. Around it go what the guide needs: an input that takes a
real sample sheet collection, a reference level that has to be filled in, and a report. When the pull request changes,
set COMMIT and SHA256 and run this again. --unchanged leaves the two changes out, to compare the results.
"""

import argparse
import hashlib
import json
import sys
import urllib.request
import uuid
from pathlib import Path

COMMIT = "a80c138db007f7d2a9a35c4fb4cba5f5810c740a"
PULL_REQUEST = "https://github.com/galaxyproject/iwc/pull/1583"  # the address in IWC, once it is merged
SHA256 = "e535de913244631940f8af581237a968656c310f73a7bb6286e99a97c028052b"
SOURCE = f"https://raw.githubusercontent.com/galaxyproject/iwc/{COMMIT}/workflows/transcriptomics/rnaseq-de-sample-sheet/rnaseq-de-sample-sheet.ga"
VERSION = "4"

DESEQ2 = "toolshed.g2.bx.psu.edu/repos/iuc/deseq2/deseq2/2.11.40.8+galaxy"

TEXT_PROCESSING = {
    "changeset_revision": "54b63b99ef63",
    "name": "text_processing",
    "owner": "bgruening",
    "tool_shed": "toolshed.g2.bx.psu.edu",
}
AWK = "toolshed.g2.bx.psu.edu/repos/bgruening/text_processing/tp_awk_tool/9.12+galaxy0"
CAT = "toolshed.g2.bx.psu.edu/repos/bgruening/text_processing/tp_cat/9.12+galaxy0"

# The names are written here, not taken from the sample sheet, because Planemo can't send column names with a sample
# sheet. Galaxy's tool would then leave out the header line, and DESeq2 would read the first sample as the header.
# Awk runs in a sandbox and can't write its own error message. A printf with a missing value stops it, and the
# message is then part of awk's error. The IWC workflow rnaseq-pe-de (pull request 1584) does the same.
CHECK = (
    r'BEGIN { print "sample\tCondition\tReplicate" } '
    r'$2 == "" { printf("Sample " $1 " has no Condition. Fill in the sample sheet and run again. %s") } '
    r'$2 ~ /^ | $/ { printf("The Condition of sample " $1 " starts or ends with a space. Remove it and run again. %s") } '
    r"{ print }"
)

# Mix-ups that no tool notices: a file beside the wrong condition, and one file used for two samples. The input is the
# sample table followed by the normalized counts, whose first line starts with an empty field. VAR1 is the gene.
SAMPLE_CHECK = (
    r'BEGIN { FS = OFS = "\t" } '
    r'!counts && $1 == "" { counts = 1; for (i = 2; i <= NF; i++) { name[i] = $i; place[$i] = i } n = NF; next } '
    r"!counts { if (NR > 1) { sample[++k] = $1; condition[k] = $2 } next } "
    r"{ for (i = 2; i < n; i++) for (j = i + 1; j <= n; j++) if (!((i, j) in differ) && $i != $j) differ[i, j] = 1; "
    r"if ($1 == VAR1) { found = 1; for (i = 2; i <= n; i++) value[i] = $i } } "
    r'END { print "sample", "Condition", "normalized reads of " (VAR1 == "none" ? "a gene you choose" : VAR1), "same numbers as"; '
    r'for (s = 1; s <= k; s++) { i = place[sample[s]]; same = ""; '
    r'for (j = 2; j <= n; j++) if (i && j != i && !((i < j ? i SUBSEP j : j SUBSEP i) in differ)) same = same (same == "" ? "" : ", ") name[j]; '
    r'print sample[s], condition[s], (!i ? "sample not found" : VAR1 == "none" ? "no gene chosen" : !found ? "gene not found" : '
    r'value[i] == 0 ? "0" : sprintf("%.1f", value[i])), (!i ? "sample not found" : same == "" ? "no other sample" : same) } }'
)

REPORT = """\
# Differential expression report

## Check the samples first

Each sample with its condition, how much of the gene you chose it has, and any other sample with the same numbers for every gene. If the gene doesn't fit the conditions, or two samples have the same numbers, correct the sample sheet and run again. The results below would be wrong.

```galaxy
history_dataset_as_table(output="Sample check", compact=true, show_column_headers=false)
```

## Settings

The reference level is the condition that the other one is compared against.

```galaxy
invocation_inputs()
```

## Significantly differentially expressed genes

Genes with an adjusted p-value below the first threshold and a measured change larger than the second. A positive log2 fold change means higher than in the reference level. A negative one means lower. If the list is empty, look at the check of the samples again.

```galaxy
history_dataset_as_table(output="Significantly differentially expressed genes", compact=true, show_column_headers=false)
```

```galaxy
history_dataset_link(output="Annotated DESeq2 results table", label="Results for all genes")
```

```galaxy
history_dataset_link(output="DESeq2 Normalized Counts", label="Normalized counts of all genes")
```

## Volcano plot

Each point is a gene. The names are those of the ten genes with the smallest p-values, except genes without a name.

```galaxy
history_dataset_display(output="Volcano Plot of DE genes")
```

## Heatmap

Each row is a gene from the table above. Colors compare the samples within one gene. With fewer than two genes there is no heatmap.

```galaxy
history_dataset_display(output="Heatmap of Z-scores")
```

## More

```galaxy
history_dataset_link(output="DESeq2 Plots", label="Diagnostic plots from DESeq2")
```

```galaxy
invocation_outputs(collapse="All outputs")
```

```galaxy
workflow_display(collapse="Workflow steps")
```
"""

OUTPUTS = [
    "Annotated DESeq2 results table",
    "Significantly differentially expressed genes",
    "DESeq2 Normalized Counts",
    "DESeq2 Plots",
    "Volcano Plot of DE genes",
    "Heatmap of Z-scores",
    "Heatmap of log transformed normalized counts",
]


def new_id(name):
    """The same name always gets the same ID, so building twice gives the same file. Galaxy takes only version 4."""
    digest = hashlib.sha256(f"galaxy-field-guides/sample-sheet-rnaseq/{name}".encode()).digest()
    return str(uuid.UUID(bytes=digest[:16], version=4))


def step(number, kind, label, annotation, left, top, **more):
    return {
        "id": number,
        "type": kind,
        "label": label,
        "annotation": annotation,
        "content_id": more.get("tool_id"),
        "errors": None,
        "input_connections": {},
        "inputs": [],
        "outputs": [],
        "position": {"left": left, "top": top},
        "tool_id": None,
        "tool_version": None,
        "uuid": new_id(f"step {number}"),
        "when": None,
        "workflow_outputs": [],
        **more,
    }


def user_input(number, kind, name, label, annotation, state):
    inputs = [{"name": label, "description": annotation}]
    return step(number, kind, label, annotation, 0, number * 130, name=name, inputs=inputs, tool_state=json.dumps(state))


def parameter(number, label, annotation, parameter_type, **state):
    state = {"parameter_type": parameter_type, "optional": False, "validators": [], **state}
    return user_input(number, "parameter_input", "Input parameter", label, annotation, state)


def tool(number, tool_id, version, name, label, annotation, left, top, state, inputs, output, output_type, **more):
    state = {**state, **{key: {"__class__": "ConnectedValue"} for key in inputs if "|" not in key}, "__page__": 0, "__rerun_remap_job_id__": None}
    return step(
        number, "tool", label, annotation, left, top,
        tool_id=tool_id, tool_version=version, name=name, tool_state=json.dumps(state),
        input_connections={key: {"id": source, "output_name": out} for key, (source, out) in inputs.items()},
        outputs=[{"name": output, "type": output_type}],
        **more,
    )  # fmt: skip


def hide(output):
    return {f"HideDatasetAction{output}": {"action_type": "HideDatasetAction", "output_name": output, "action_arguments": {}}}


def adapt(iwc):
    """Two changes to the IWC workflow, in place. planning/guides/sample-sheet-rnaseq/OUTLINE.md has the evidence.

    1. DESeq2 +galaxy7 instead of +galaxy8. usegalaxy.org has no +galaxy8, and its run form would then show a warning
       instead of the inputs. The versions differ only for runs with a target level, which this guide doesn't set.
    2. An empty default for the two inputs that the guide leaves out. Before galaxy#25348 (merged 2026-12-15), Galaxy
       stopped a run if an optional text with a validator had no value and no default.
    """
    for step in iwc["steps"].values():
        if (step["tool_id"] or "").startswith(DESEQ2):
            assert step["tool_version"] == "2.11.40.8+galaxy8"
            step.update(tool_id=DESEQ2 + "7", content_id=DESEQ2 + "7", tool_version="2.11.40.8+galaxy7")
            step["tool_shed_repository"]["changeset_revision"] = "095a01a4dd52"
            state = json.loads(step["tool_state"])
            assert state["select_data"]["design_formula_mode"].pop("compared_levels_only") is False  # new in +galaxy8
            step["tool_state"] = json.dumps(state)
        elif step["label"] in ("Target level", "Model coefficient"):
            state = json.loads(step["tool_state"])
            assert "default" not in state
            step["tool_state"] = json.dumps({**state, "default": ""})
    iwc["uuid"] = new_id("adapted IWC workflow")


def build(iwc, note):
    """The guide's workflow, with `iwc` inside it."""
    by_label = {inner["label"]: inner for inner in iwc["steps"].values() if inner.get("label")}
    formula = json.loads(by_label["DESeq2 design formula"]["tool_state"])
    columns = [
        {"name": "Condition", "type": "string", "optional": False,
         "validators": [{"type": "regex", "negate": False, "expression": r"^\S(.*\S)?$", "message": "Type a condition, without a space before or after it"}],
         "description": "The group that the sample belongs to, such as control or treated. Spell each group the same way in every row"},
        {"name": "Replicate", "type": "int", "optional": True, "default_value": None,
         "description": "The number of the replicate. A label for you, which the analysis uses only if the design formula names it"},
    ]  # fmt: skip
    steps = [
        user_input(
            0, "data_collection_input", "Input dataset collection", "Sample sheet of count tables",
            "One count table for each sample, with its Condition and, if you like, its Replicate. A count table has gene identifiers in the first column and counts in the second.",
            {"optional": False, "format": ["tabular"], "tag": None, "collection_type": "sample_sheet", "fields": None, "column_definitions": columns},
        ),
        user_input(
            1, "data_input", "Input dataset", "Gene annotation",
            "The GTF file that was used to count the reads. It adds the position and name of each gene to the results.",
            {"optional": False, "format": ["gtf"], "tag": None},
        ),
        parameter(
            2, "DESeq2 design formula",
            "How to explain the expression of each gene, with column names exactly as in the sample sheet. The last name is the one that gets compared.",
            "text", default="~ Condition", validators=formula["validators"], multiple=False,
        ),
        parameter(
            3, "Reference level",
            "The condition that the other one is compared against, such as wt or control. A positive fold change then means higher than in this condition.",
            "text", multiple=False,
            validators=[{"type": "regex", "negate": False, "expression": r"^[^'\s]([^']*[^'\s])?$",
                         "message": "Enter one of the conditions in your sample sheet, without quotes and without a space before or after it"}],
        ),
        parameter(
            4, "Gene to check the samples with",
            "A gene that you know should differ between the samples, such as the one that was deleted. Write its identifier as in the count tables. The report shows how much of it each sample has. Leave none if there is no such gene.",
            "text", default="none", multiple=False,
        ),
        parameter(
            5, "Adjusted p-value threshold", "Genes need an adjusted p-value below this to be listed as significant.",
            "float", default=0.05, validators=[{"type": "in_range", "min": 0.0, "max": 0.5, "negate": False}],
        ),
        parameter(
            6, "log2 fold change threshold", "Genes need a log2 fold change larger than this, up or down, to be listed as significant. 1 means twice as high or half as high.",
            "float", default=1.0,
        ),
        parameter(
            7, "Count tables have header",
            "Whether the first line of each count table holds column names. If this is wrong, the first gene is lost or DESeq2 stops.",
            "boolean", default=True,
        ),
        tool(
            8, "__CONVERT_SAMPLE_SHEET__", "1.0.0", "Convert sample sheet", "Count tables", "The count tables as a plain list, which DESeq2 takes.",
            300, 0, {}, {"input": (0, "output")}, "output", "input", post_job_actions=hide("output"),
        ),
        tool(
            9, "__SAMPLE_SHEET_TO_TABULAR__", "1.0.0", "Sample sheet to tabular", "Sample descriptions", "The conditions and replicates as a table.",
            300, 160,
            {"include_headers": False, "none_replace": "", "empty_replace": "", "bool_true_replace": "TRUE", "bool_false_replace": "FALSE"},
            {"input": (0, "output")}, "output", "tabular", post_job_actions=hide("output"),
        ),
        tool(
            10, AWK, "9.12+galaxy0", "Text reformatting", "Check conditions and add column names",
            "Stops if a sample has no condition, or one that starts or ends with a space. Galaxy refuses both in a new sample sheet, but a sheet made for another workflow may have them.",
            600, 160, {"code": CHECK, "variables": []}, {"infile": (9, "output")}, "outfile", "input",
            tool_shed_repository=TEXT_PROCESSING,
            post_job_actions={"RenameDatasetActionoutfile": {"action_type": "RenameDatasetAction", "output_name": "outfile", "action_arguments": {"newname": "Sample sheet table"}}},
            workflow_outputs=[{"label": "Sample sheet table", "output_name": "outfile", "uuid": new_id("output Sample sheet table")}],
        ),
    ]  # fmt: skip
    connections = {
        "Count tables": (8, "output"),
        "Sample sheet": (10, "outfile"),
        "Gene annotation": (1, "output"),
        "DESeq2 design formula": (2, "output"),
        "Reference level": (3, "output"),
        "Adjusted p-value threshold": (5, "output"),
        "log2 fold change threshold": (6, "output"),
        "Count tables have header": (7, "output"),
        # Target level and Model coefficient stay unconnected. Both are optional, so they don't appear in the run form
    }
    steps.append(
        step(
            11, "subworkflow", "Differential expression analysis",
            f"The IWC workflow rnaseq-de-sample-sheet from commit {COMMIT[:7]} of galaxyproject/iwc pull request 1583, {note}.",
            900, 80, name=iwc["name"], subworkflow=iwc,
            input_connections={
                label: {"id": source, "output_name": output, "input_subworkflow_step_id": by_label[label]["id"]}
                for label, (source, output) in connections.items()
            },
            workflow_outputs=[{"label": label, "output_name": label, "uuid": new_id(f"output {label}")} for label in OUTPUTS],
        )
    )  # fmt: skip
    steps += [
        tool(
            12, CAT, "9.12+galaxy0", "Concatenate datasets", "Samples and counts", "The sample table and the normalized counts in one file, for the check.",
            1200, 160, {"queries": [{"__index__": 0, "inputs2": {"__class__": "ConnectedValue"}}]},
            {"inputs": (10, "outfile"), "queries_0|inputs2": (11, "DESeq2 Normalized Counts")}, "out_file1", "input",
            tool_shed_repository=TEXT_PROCESSING, post_job_actions=hide("out_file1"),
        ),
        tool(
            13, AWK, "9.12+galaxy0", "Text reformatting", "Compare samples with their conditions",
            "Shows the chosen gene beside each condition, and samples that have the same numbers for every gene.",
            1500, 160, {"code": SAMPLE_CHECK, "variables": [{"__index__": 0, "value": {"__class__": "ConnectedValue"}}]},
            {"infile": (12, "out_file1"), "variables_0|value": (4, "output")}, "outfile", "input",
            tool_shed_repository=TEXT_PROCESSING,
            post_job_actions={"RenameDatasetActionoutfile": {"action_type": "RenameDatasetAction", "output_name": "outfile", "action_arguments": {"newname": "Sample check"}}},
            workflow_outputs=[{"label": "Sample check", "output_name": "outfile", "uuid": new_id("output Sample check")}],
        ),
    ]  # fmt: skip
    return {
        "a_galaxy_workflow": "true",
        "annotation": "This workflow compares gene expression between two groups of samples, starting from a sample sheet of count tables. It runs DESeq2, adds gene names, lists the genes that pass two thresholds, and draws a volcano plot and heatmaps. The analysis is the IWC workflow rnaseq-de-sample-sheet (MIT license). Its authors are named in it.",
        "comments": [],
        "creator": [{"class": "Organization", "name": "Galaxy Field Guides"}],
        "format-version": "0.1",
        "is_based_on": [{"class": "ComputationalWorkflow", "name": iwc["name"], "license": iwc["license"], "identifier": PULL_REQUEST, "creator": iwc["creator"]}],
        "license": "MIT",
        "name": "RNA-seq differential expression from a sample sheet of count tables",
        "release": VERSION,
        "report": {"markdown": REPORT},
        "steps": {str(item["id"]): item for item in steps},
        "tags": ["transcriptomics", "rna-seq", "sample-sheet"],
        "uuid": new_id("workflow"),
        "version": 1,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("file", type=Path)
    parser.add_argument("--unchanged", action="store_true", help="embed the IWC workflow as it is, with DESeq2 +galaxy8")
    args = parser.parse_args()
    with urllib.request.urlopen(SOURCE, timeout=60) as response:
        data = response.read()
    found = hashlib.sha256(data).hexdigest()
    if found != SHA256:
        sys.exit(f"{SOURCE} has SHA-256 {found}, not {SHA256}")
    iwc, note = json.loads(data), "unchanged"
    if not args.unchanged:
        adapt(iwc)
        note = "with an earlier version of DESeq2 and empty defaults for Target level and Model coefficient"
    args.file.write_text(json.dumps(build(iwc, note), indent=4) + "\n")


if __name__ == "__main__":
    main()
