# BioNeMo 2.7.1 BRCA1 source audit

Desk audit, 2026-12-29 UTC. The selected benchmark asks how well a sequence model ranks the published loss-of-function labels for a fixed set of human BRCA1 variants. The archived workbook contains 3,893 SNVs. The Galaxy comparison should start from the exact checkpoint used to initialize the tuning job. NVIDIA's notebook loads a separately BF16-adapted 1B checkpoint, so its reported AUROC is a reference result for that workflow. [Versioned notebook](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/zeroshot_brca1/) · [Pinned checkpoint manifest](https://raw.githubusercontent.com/NVIDIA-BioNeMo/bionemo-recipes/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-core/src/bionemo/core/data/resources/evo2.yaml)

## Verified sources and access

| Item | Verified identifier and evidence |
| --- | --- |
| BioNeMo code | Git tag `v2.7.1` resolves to `b4ea6f6b056fab00d0180c75f3701d3b8297d3ff`. The raw notebook at that revision contains the data loading, sampling, sequence construction and scoring functions. Its download function pins Arc Evo 2 commit `3819474bee6c24938016614411f1fa025e542bbe`. [Tag](https://api.github.com/repos/NVIDIA-BioNeMo/bionemo-recipes/git/ref/tags/v2.7.1) · [Notebook source](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb) |
| Assay table | Findlay et al. (2018), DOI `10.1038/s41586-018-0461-z`, Supplementary Table 1. The notebook reads Arc's `41586_2018_461_MOESM3_ESM.xlsx`, SHA-256 `0100fc651b6ec6015f02a5813660afdcf9cf3969790992104e99e74f7348d0fd`. I compared the six notebook columns in row order against the Nature and GEO spreadsheets. All values matched across 3,893 rows. The three XLSX files have different byte hashes. GEO `GSE117159` links raw sequencing data to BioProject `PRJNA481326` and SRA study `SRP153912`. [Arc workbook](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/41586_2018_461_MOESM3_ESM.xlsx) · [Nature supplement](https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs41586-018-0461-z/MediaObjects/41586_2018_461_MOESM3_ESM.xlsx) · [GEO series](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE117159) |
| Reference | Arc's `GRCh37.p13_chr17.fna.gz` contains one FASTA record for human chromosome 17 RefSeq `NC_000017.10`, GRCh37.p13 Primary Assembly, with 81,195,210 bases. The NCBI assembly report identifies RefSeq assembly `GCF_000001405.25`, GenBank assembly `GCA_000001405.14`, and equivalent chr17 GenBank sequence `CM000679.1`. The workbook uses 1-based hg19 coordinates. [Arc reference](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/GRCh37.p13_chr17.fna.gz) · [NCBI assembly report](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/405/GCF_000001405.25_GRCh37.p13/GCF_000001405.25_GRCh37.p13_assembly_report.txt) |

The paper's data availability statement offers the assay function scores for nonprofit use and describes nonexclusive licensing for commercial entities committed to open variant sharing. The Arc, Nature and GEO copies of the exact workbook were publicly reachable. The lab's linked Shiny endpoint returned HTTP 500 during this check. Keep the workbook source and terms with the benchmark and confirm the intended reuse before mirroring or commercial distribution. NCBI places no restrictions of its own on molecular database data and notes that submitters can assert rights. [Findlay paper, Data availability](https://shendure-web.gs.washington.edu/documents/findlay_nature_2018.pdf) · [NCBI data policy](https://www.ncbi.nlm.nih.gov/home/about/policies/)

The separate MaveDB deposit `urn:mavedb:00000097-0-2` is public and its API reports CC0 1.0 with no additional data usage policy. Its 3,893-row score export uses HGVS columns, lacks the notebook's `func.class` column, and identifies transcript `NM_007294.3` with GRCh38 mapping metadata. Mapping status was `incomplete`. A substitution would require a verified row and allele crosswalk to the hg19 coordinates and the original functional classes. The MaveDB terms apply to that deposit. [MaveDB record](https://mavedb.org/score-sets/urn:mavedb:00000097-0-2) · [API metadata](https://api.mavedb.org/api/v1/score-sets/urn:mavedb:00000097-0-2) · [Score export](https://api.mavedb.org/api/v1/score-sets/urn:mavedb:00000097-0-2/scores)

## Pinned-file verification

I downloaded the two pinned Arc assets into private temporary scratch and streamed the compressed FASTA for the coordinate check. The command removed the scratch copies on exit. Both sizes and Git blob IDs matched the pinned repository metadata. [Pinned data directory](https://api.github.com/repos/ArcInstitute/evo2/contents/notebooks/brca1?ref=3819474bee6c24938016614411f1fa025e542bbe)

| Asset | Bytes | SHA-256 | Git blob ID |
| --- | ---: | --- | --- |
| `41586_2018_461_MOESM3_ESM.xlsx` | 2,268,761 | `0100fc651b6ec6015f02a5813660afdcf9cf3969790992104e99e74f7348d0fd` | `d140685ffc723e8be2b5b7ec886d791e371413e7` |
| `GRCh37.p13_chr17.fna.gz` | 23,195,609 | `d50b4616790d7352c5025bcf9070a4de4f76bab41c6d2dcd504382c67c5534fb` | `d8e52c0148c4cacc94aa65b01c7faba9f48bfcf1` |

All **3,893 of 3,893** REF alleles matched the forward reference exactly at their workbook positions, spanning **1,326 of 1,326** distinct loci. There were **3,893 unique `(chromosome, position, REF, ALT)` keys**, with zero duplicate rows, zero invalid input rows and zero windows requiring boundary clipping. All 3,893 rows are eligible under these data checks. The counts are **823 LOF, 249 INT and 2,821 FUNC**. Pooling INT and FUNC gives **3,070 negatives**. [Pinned workbook](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/41586_2018_461_MOESM3_ESM.xlsx) · [Pinned reference](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/GRCh37.p13_chr17.fna.gz)

## Labels, exclusions and sampling

- The assay measures variant effects on viability in human HAP1 cells. `function.score.mean` is the normalized, replicate-averaged assay score, with lower scores indicating greater functional disruption. The study derives `func.class` from its mixture-model probability of nonfunction. A probability above 0.99 gives `LOF`, a probability below 0.01 gives `FUNC`, and intermediate probabilities give `INT`. Findlay et al. removed poorly sampled variants and variants confounded by editing or marker effects before publishing the scored set. [Findlay paper, Methods and Extended Data Figs. 6–7](https://shendure-web.gs.washington.edu/documents/findlay_nature_2018.pdf)
- Read the first worksheet using its third row as the header. Use `chromosome`, `position (hg19)`, `reference`, `alt`, `function.score.mean` and `func.class`. I observed 823 `LOF`, 249 `INT` and 2,821 `FUNC`, with complete values, 3,893 unique allele keys and 1,326 distinct chromosome 17 positions from 41,197,722 to 41,276,135. Every row has distinct one-base A/C/G/T REF and ALT. The notebook uses `LOF` as the positive class and pools `FUNC` and `INT` into 3,070 negatives on the full set. It adds no gap, consequence, ClinVar or frequency filter. [Arc workbook](https://github.com/ArcInstitute/evo2/blob/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/41586_2018_461_MOESM3_ESM.xlsx) · [Pinned notebook source](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb)
- The default uses seed 42 and `sample_frac=0.05` with class balancing. It takes the ceiling of 5% of the LOF count from each class, samples without replacement, then shuffles with the same seed. That is 42 per class, or 84 variants. The stored output has 79 unique reference windows. For the full set, set the sampler's `disable` flag to true. A fraction of 1 with balancing enabled still subsamples the larger class. [Pinned notebook source](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb)

## Pairing, score and precision

1. Match each variant by `(assembly, contig, position, REF, ALT)`. With `p = position - 1`, the notebook slices the forward chromosome sequence over `[p - 4096, p + 4096)` with chromosome-boundary clipping. It checks the REF at the affected offset, changes that base to ALT, and checks equal lengths. The workbook's genomic alleles determine the orientation. For this set the 8,192-base windows fit inside the chromosome. Require an exact REF match and exactly one changed base for every pair. The notebook deduplicates reference sequences, keeps the per-row ref/alt identifiers, and errors on a duplicate alternate sequence. [Pinned notebook source](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb)
2. Join `log_probs_seqs` through the prediction index map for each FASTA identifier. BioNeMo 2.7.1 defaults to the mean of the masked, shifted observed-token log probabilities over the sequence. The notebook uses the default token handling and scores forward windows. Within each checkpoint compute `delta = alt_mean_log_prob - ref_mean_log_prob`. A more negative delta ranks as more disruptive. Calculate AUROC using `-delta` for the `LOF`-positive label. Preserve both component scores and the delta for auditing. [Pinned notebook source](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb) · [Pinned `predict.py`](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/src/bionemo/evo2/run/predict.py)
3. Default 1B inference loads `evo2/1b-8k-bf16:1.0`, mapped to `nvidia/clara/evo2-1b-8k-bf16-nemo2:1.0` with manifest SHA-256 `ea4a3f5c9c26d5edc10bdc85165c090ad0ff23ac2670d4f61244f5f0d9d5e817`. NVIDIA describes 30,000 BF16 training steps after conversion from Arc 1B on the same pretraining dataset. For 7B the notebook converts `arcinstitute/savanna_evo2_7b_base`. It requests `--fp8` for GPUs with compute capability at least 8.9. At this pin that flag uses FP8 mixer projections on a BF16-mixed runtime. The separate `--full-fp8` flag is unused by the notebook. Use all layers for benchmark evidence. `FAST_CI_MODE` uses a four-layer smoke configuration. [Checkpoint manifest](https://raw.githubusercontent.com/NVIDIA-BioNeMo/bionemo-recipes/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-core/src/bionemo/core/data/resources/evo2.yaml) · [Pinned `predict.py`](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/src/bionemo/evo2/run/predict.py)

| Published reference | AUROC and scope |
| --- | --- |
| 2.7.1 notebook, saved example | `0.77` on the 84-variant balanced sample. The saved device output reports an RTX A6000, compute capability 8.6, and `FP8 Support: False`. That output is evidence of the notebook example, with no guarantee for another 1B checkpoint or hardware. [Notebook source](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-evo2/examples/zeroshot_brca1.ipynb) |
| 2.7.1 notebook, full-sample table | `0.74` for 1B and `0.87` for 7B. The table gives no per-row hardware or precision details. `0.73` is the notebook's CI assertion when the model uses all layers. [Full-sample table](https://docs.nvidia.com/bionemo-framework/2.7.1/main/examples/bionemo-evo2/zeroshot_brca1/#full-sample-performance) |
| 2.7.1 model page, separate accuracy table | Arc 1B `0.73`, BioNeMo 1B `0.76` and BioNeMo 7B `0.87`. The page provides too little run metadata to reconcile its 1B result with the notebook's `0.74`. [Model page benchmark](https://docs.nvidia.com/bionemo-framework/2.7.1/models/evo2/index.html#zeroshot-brca1-vep) |

The reader route's converted Arc base revision is `7217626d9f843e1830a5de1f5209c046570b6856`. The Hub metadata lists it as public, ungated and Apache-2.0. The pinned BioNeMo repository also supplies an Apache-2.0 license for its code. NGC checkpoint access and its applicable model terms remain to be verified if the NVIDIA comparison checkpoint is used. The L40S is listed at compute capability 8.9. Exact inference behavior for each planned checkpoint and precision remains untested. [Reader outline](../guides/evo2-finetuning/OUTLINE.md) · [Arc Hub revision](https://huggingface.co/arcinstitute/savanna_evo2_1b_base/tree/7217626d9f843e1830a5de1f5209c046570b6856) · [BioNeMo code license](https://raw.githubusercontent.com/NVIDIA-BioNeMo/bionemo-recipes/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/LICENSE/license.txt) · [NVIDIA compute capability table](https://developer.nvidia.com/cuda/gpus)

## Minimum credible paired comparison

1. **Freeze the test before tuning.** Prefer all 3,893 eligible variants at their natural class prevalence. Keep assay rows, scores, labels, and overlapping BRCA1 reference and alternate windows out of local tuning, validation, hyperparameter choice and checkpoint selection. Verify training provenance and split contents. If human training input is ever used, check the genomic overlap and reverse-complement or duplicate sequence overlap. Document possible exposure to human reference sequence during public base pretraining. Use the balanced 84-row sample for pipeline checks. If a smaller evaluation is required, freeze its variant IDs, sampling rules and precision independently of any observed scores.
2. **Change only the checkpoint in the primary comparison.** Record the actual pre-tuning converted archive and trained archive digests and their lineage. Score the same manifest with the same container, tokenizer, window, orientation, aggregation, hardware, precision mode and all layers. Each checkpoint needs its own matched ref and alt scores. If the eventual question is BF16 recovery, compare starting and tuned weights within BF16 and within the FP8 mode separately, using the same cohort. A short reader run and its validation loss establish training and checkpoint handling. This benchmark is a separate measurement.
3. **Validate and retain paired evidence.** Require one finite signed result per `(variant, checkpoint)`, with complete ref/alt joins and identical eligible IDs and labels. Save the manifest, stable variant and sequence IDs, assay labels, both component scores, precision settings and exclusions with reasons. Resolve missing predictions before interpreting the planned result. An independently computed metric from the exported per-variant table should reproduce the report.
4. **Report the size and uncertainty of the change.** Use LOF-positive AUROC for each checkpoint and `tuned AUROC - starting AUROC` as the primary comparison. Report class counts, coverage and a paired uncertainty interval using the same resampled genomic blocks for both checkpoints. Keep alternate alleles at a locus together and account for overlap between nearby windows. If there are too few independent blocks for reliable uncertainty, report that limitation and show sensitivity to leaving out assayed regions. Average precision on the same fixed cohort can supplement AUROC. Interpret gains or losses on this retrospective assay panel.

Before an execution slot, confirm the workbook distribution plan and record the frozen test and training exclusion manifests. Verify generated ref/alt window contents and model-output joins when the scoring route exists. Training overlap, checkpoint and precision behavior, and paired benchmark performance remain unevaluated.

<details>
<summary>Reproduce the pinned-file verification with Python 3</summary>

```sh
python3 - <<'PY'
from collections import Counter
from decimal import Decimal, InvalidOperation
import gzip
import hashlib
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from zipfile import ZipFile

os.umask(0o077)
root = "https://raw.githubusercontent.com/ArcInstitute/evo2/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1/"
assets = {
    "41586_2018_461_MOESM3_ESM.xlsx": (2268761, "d140685ffc723e8be2b5b7ec886d791e371413e7"),
    "GRCh37.p13_chr17.fna.gz": (23195609, "d8e52c0148c4cacc94aa65b01c7faba9f48bfcf1"),
}
columns = ("chromosome", "position (hg19)", "reference", "alt", "function.score.mean", "func.class")
ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
expected_classes = {"LOF": 823, "INT": 249, "FUNC": 2821}

with TemporaryDirectory(prefix="gfg-model-tuning-brca1-", dir="/tmp") as temp:
    paths = [Path(temp, name) for name in assets]
    for file, (expected_size, expected_blob) in zip(paths, assets.values(), strict=True):
        sha256 = hashlib.sha256()
        blob = hashlib.sha1(f"blob {expected_size}\0".encode(), usedforsecurity=False)
        size = 0
        with urlopen(root + file.name, timeout=30) as source, file.open("wb") as target:
            if source.status != 200:
                raise SystemExit(f"Expected a complete response for {file.name}, received {source.status}")
            for block in iter(lambda: source.read(1 << 20), b""):
                size += len(block)
                if size > expected_size:
                    raise SystemExit(f"Unexpected size for {file.name}")
                sha256.update(block)
                blob.update(block)
                target.write(block)
        if size != expected_size or blob.hexdigest() != expected_blob:
            raise SystemExit(f"Arc blob verification failed for {file.name}")
        print(f"{file.name}: bytes={size} sha256={sha256.hexdigest()} git_blob={blob.hexdigest()}")
    workbook, reference = paths

    records = []
    rows = invalid = 0
    with ZipFile(workbook) as book:
        strings = ["".join(e.itertext()) for e in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        headers = None
        for _, element in ET.iterparse(book.open("xl/worksheets/sheet1.xml"), events=("end",)):
            if not element.tag.endswith("}row"):
                continue
            cells = {}
            for cell in element:
                value = cell.find("s:v", ns)
                if value is not None and value.text is not None:
                    col = re.match("[A-Z]+", cell.get("r")).group()
                    cells[col] = strings[int(value.text)] if cell.get("t") == "s" else value.text
            row = int(element.get("r"))
            element.clear()
            if row == 3:
                lookup = {value: col for col, value in cells.items()}
                headers = [lookup[key] for key in columns]
            elif row > 3 and headers:
                fields = [cells.get(col) for col in headers]
                if not any(field is not None for field in fields):
                    continue
                rows += 1
                chrom, pos, ref, alt, score, label = fields
                try:
                    valid = (
                        chrom == "17" and int(pos) > 0 and
                        ref in {"A", "C", "G", "T"} and alt in {"A", "C", "G", "T"} and ref != alt and
                        Decimal(score).is_finite() and label in expected_classes
                    )
                except (TypeError, ValueError, InvalidOperation):
                    valid = False
                if not valid:
                    invalid += 1
                    continue
                records.append((chrom, int(pos), ref, alt, label))

    keys = Counter(record[:4] for record in records)
    expected_refs = {}
    for _, pos, ref, _, _ in records:
        expected_refs.setdefault(pos, set()).add(ref)
    positions = iter(sorted(expected_refs))
    pos = next(positions, None)
    length = 0
    matched_ref_positions = set()
    with gzip.open(reference, "rb") as fasta:
        header = fasta.readline().rstrip(b"\r\n")
        assert header == b">NC_000017.10 Homo sapiens chromosome 17, GRCh37.p13 Primary Assembly"
        for line in fasta:
            bases = line.rstrip(b"\r\n")
            assert not bases.startswith(b">"), "Expected one FASTA record"
            end = length + len(bases)
            while pos is not None and pos <= end:
                if expected_refs[pos] == {chr(bases[pos - length - 1])}:
                    matched_ref_positions.add(pos)
                pos = next(positions, None)
            length = end

    concordant = sum(pos in matched_ref_positions for _, pos, _, _, _ in records)
    boundary = sum(not 4097 <= pos <= length - 4095 for _, pos, _, _, _ in records)
    eligible = Counter(
        record[4] for record in records
        if keys[record[:4]] == 1 and record[1] in matched_ref_positions and 4097 <= record[1] <= length - 4095
    )
    print(f"FASTA records=1 bases={length}")
    print(f"rows={rows} invalid_fields={invalid} allele_keys={len(keys)} duplicate_rows={len(records) - len(keys)}")
    print(f"loci={len(expected_refs)} concordant_loci={len(matched_ref_positions)}")
    print(f"ref_matches={concordant} ref_mismatches={len(records) - concordant} boundary_clipped={boundary}")
    print(f"eligible={sum(eligible.values())} LOF={eligible['LOF']} INT={eligible['INT']} FUNC={eligible['FUNC']}")
    assert (length, rows, invalid, len(keys), len(expected_refs), concordant, boundary) == (
        81195210, 3893, 0, 3893, 1326, 3893, 0
    )
    assert eligible == expected_classes
PY
```

</details>

## MaveDB transcript crosswalk

The [Findlay BRCA1 score set](https://www.mavedb.org/score-sets/urn:mavedb:00000097-0-2) is labeled CC0. Using exact NM_007294.3 HGVS transcript keys, it joined 3,893 of 3,893 variants to the pinned workbook's unique GRCh37 allele, including all 84 smoke variants. Forward REF and ALT orientation and chromosome 17 reference checks passed for the joined alleles. The investigator's calibration reproduced all workbook assay classes. Score differences were at most 1.2e-15.

For 2,859 rows with MaveDB GRCh38 genomic mappings, an independent lift to GRCh37 agreed with the workbook, including 66 of the 84 smoke variants. The other 1,034 rows rely on the transcript-key crosswalk. Retain the pinned source links and keep the original workbook out of the distribution while John decides participant requirements. The CC0 statement applies to the MaveDB deposit.
