# Outline: Which genes change when yeast loses CHD1?

Checked 2026-12-27 against Galaxy `release_26.2` at `fe84c387a65`, iwc#1583 at `a80c138` and iwc#1584 at `458316e`. Neither pull request has changed since the outline was written on 2026-12-23. The workflow has run in Galaxy through the API ([findings](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-1/findings.md)). The interface was tried the same day ([findings](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-2/findings.md)). **Section 10 lists what changed while the page was written, and wins where it disagrees with the sections before it.** Anything marked **unverified** still needs a run.

## 1. Pitch

Yeast cells missing the chromatin remodeler CHD1 were compared with normal cells by RNA-seq. The reader describes the four samples in a Galaxy sample sheet, runs one workflow, and gets a list of genes whose expression differs, with a volcano plot and heatmap. The guide is worth having because it teaches the choices that change the answer (which group is the reference, what counts as a replicate, where to set the cutoff), and because no GTN transcriptomics tutorial on sample sheets was found.

**Main path:** count tables, through a real sample sheet collection. About 20 short jobs. **Optional extension:** the same experiment from sequencing reads with #1584, added only after that pull request merges.

## 2. Metadata

```yaml
title: "Which genes change when yeast loses CHD1? RNA-seq from a sample sheet"
level: Introductory
time_estimation: 1H   # unverified, confirm in a timed run
questions:
  - Which genes change expression when yeast cells lose CHD1?
  - How do I tell Galaxy which sample belongs to which group?
  - What do the sign of a fold change and an adjusted p-value tell me?
objectives:
  - Describe an RNA-seq experiment in a Galaxy sample sheet
  - Choose a reference group and predict the sign of a fold change
  - Run a differential expression workflow and read its report
  - Explain what changes when the adjusted p-value threshold changes
  - Decide whether a design needs a second factor
key_points:
  - A sample sheet keeps each sample's description attached to its data
  - A fold change only has meaning once you know the reference group
  - Replicate numbers are labels, not batches
  - A threshold decides what goes on the list, not what is true
requirements:
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-101]
follow_up_training:
  - type: internal
    topic_name: transcriptomics
    tutorials: [ref-based, rna-seq-viz-with-volcanoplot, rna-seq-genes-to-pathways]
  # plus the field guides workbook-import (before) and notebook-to-workflow (after)
edam_ontology: [topic_3170, topic_3308, topic_0203]   # RNA-Seq, Transcriptomics, Gene expression
zenodo_link: "https://zenodo.org/records/14056162"
tags: [rna-seq, sample-sheet, deseq2, collections, yeast]
contributions: TODO
```

## 3. Biology and data

**Study.** Lee Y, Park D, Iyer VR. *The ATP-dependent chromatin remodeler Chd1 is recruited by transcription elongation factors and maintains H3K4me3/H3K36me3 domains at actively transcribed and spliced genes.* Nucleic Acids Research, **2017**. [doi:10.1093/nar/gkx321](https://doi.org/10.1093/nar/gkx321), PMC5499586. The Zenodo record links to the right paper but calls it "Lee et al. 2011". The guide must cite 2017.

**Samples.** ENA study PRJNA356619, GEO series GSE90997. All are strain background BY4741, grown in YPD at 30 °C to mid-log phase, paired-end, Illumina HiSeq 2500.

| Run | GEO title | Genotype in GEO | Label in the guide |
|---|---|---|---|
| SRR5085167 | WT_RNA_R1 | wildtype | `wt` |
| SRR5085168 | WT_RNA_R2 | wildtype | `wt` |
| SRR5085169 | delchd1_RNA_R1 | CHD1 deletion | `mut` |
| SRR5085170 | delchd1_RNA_R2 | CHD1 deletion | `mut` |

So `mut` means that the CHD1 gene was deleted, not that it carries a point mutation. The guide keeps the labels `wt` and `mut` so that results can be compared with the workflow's tests.

**The `b1` and `b2` batch labels are not supported by the data.** Neither the GEO sample records nor the paper mentions a batch. The read names in the four subsampled forward FASTQ files show one instrument, one run, one flow cell and one lane for every read (`HWI-ST1216:297:C7R41ACXX:3`). Sequencing batches are therefore ruled out. A culture or library-preparation batch can't be ruled out, but nothing records one. The labels exist to exercise the design formula in the workflow's tests. The guide does not use them.

**Files used by the main path**, all from Zenodo [14056162](https://zenodo.org/records/14056162), CC BY 4.0:

| File | Size |
|---|---|
| `SRR5085167.tabular` | 74,710 bytes |
| `SRR5085168.tabular` | 75,180 bytes |
| `SRR5085169.tabular` | 76,156 bytes |
| `SRR5085170.tabular` | 75,183 bytes |
| `Saccharomyces_cerevisiae.R64-1-1.113.gtf` | 10,588,901 bytes |

Each count table has a header line and 7,127 genes. The counts come from reads subsampled to 5%, which leaves only about 100,000 to 190,000 counted reads per sample. The extension also uses eight FASTQ files, 264 MB in total.

**New Zenodo deposit: none needed.** The guide's own workflow file and its test belong in a repository.

**Second factor.** (Cut after the first teaching review, see section 10.) The guide teaches this as a short paper exercise with samples that have a real one: the *Pasilla* knockdown study in *Drosophila* (GSE18508, Brooks et al. 2011, [doi:10.1101/gr.108662.110](https://doi.org/10.1101/gr.108662.110)). GEO records samples GSM461176 to GSM461182 as four untreated and three knockdown, three single-read and four paired-end. The GTN `ref-based` tutorial runs that two-factor analysis, so the guide links there. An alternative with real pairing is the airway study (PRJNA229998): four cell lines, each untreated and dexamethasone-treated. No ready-made count tables on Zenodo were looked for, so using it would probably mean a new deposit.

## 4. Outline

**The workflow the reader runs.** #1583 takes its sample sheet as a plain table, so its run form never shows Galaxy's sample sheet builder. #1584 has the builder, but starts from reads and has 17 inputs. The guide needs a small **companion workflow**, called "the guide workflow" below. It is written, and hasn't run yet: `content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga`, built by `evals/sample-sheet-rnaseq/make_workflow.py`.

- Input `Sample sheet of count tables`: collection type `sample_sheet`, format `tabular`, columns `Condition` (text, required) and `Replicate` (integer, optional).
- Inputs `Gene annotation`, `DESeq2 design formula` (default `~ Condition`), `Reference level` (**required**, so that the reader must choose), `Adjusted p-value threshold` and `log2 fold change threshold`.
- Steps: *Convert sample sheet* and *Sample sheet to tabular*, then a check, then a copy of #1583 as a subworkflow, with two small changes (see "Which version of DESeq2" below). #1584 uses the same two conversion tools.
- The check is one *Text reformatting* step. It writes the header line and stops if a condition is empty or has a space before or after it. **Include column headers** is off, because Planemo can't send column names with a sample sheet, and Galaxy's tool then leaves the header out. DESeq2 would read the first sample as the header.
- `Count tables have header` is shown, with yes as its default. If a reader's own tables have no header and nobody asks, the first gene is lost without a message. The page needs one sentence: "Leave this on Yes, because the first line of each table holds column names."
- `Target level` and `Model coefficient` are optional in #1583. They stay unconnected, with an empty default, so the reader doesn't see them.
- Its own report, because Galaxy shows no report for a subworkflow.

**Which version of DESeq2: `2.11.40.8+galaxy7`**, the newest that usegalaxy.org has. #1583 asks for `+galaxy8`.

- **The results are the same for this guide.** `+galaxy8` ([tools-iuc#9166](https://github.com/galaxyproject/tools-iuc/pull/9166)) changes what happens to a third condition when a target level is set. The guide has two conditions and sets no target level. A comparison of the two versions' code shows one other change: `+galaxy8` refuses quotes in the name of a level. #1583 itself moved from `+galaxy7` to `+galaxy8` on 2026-12-18. The expected values of its first test, which has this guide's data and settings, stayed the same. Its checks passed with both. The guide's own workflow hasn't run with either.
- **`+galaxy8` would stop readers on usegalaxy.org** (read from Galaxy's source, `release_26.2`). The import finds no exact match inside the subworkflow and says nothing about it. The run form then finds `+galaxy7` instead. That counts as a changed tool, so the form shows a warning with a link to the workflow editor, and no inputs. Saving the outer workflow doesn't change the version inside the subworkflow. A run through the API doesn't ask for exact versions and would use `+galaxy7`.
- **`+galaxy7` also works later.** usegalaxy.eu has both versions. usegalaxy.org.au has neither.
- **The second change to the copy: empty defaults** for `Target level` and `Model coefficient`. Until [galaxy#25348](https://github.com/galaxyproject/galaxy/pull/25348), merged on 2026-12-15, Galaxy stopped a run if an optional text with a validator was left empty and had no default. Four tests of #1583 failed that way on 2026-12-09. usegalaxy.org's web pages were built on 2026-12-13, so its server may not have the fix. #1584 has the same defaults and its author reports a passing run on usegalaxy.org.

| Tool in the workflow | Version | usegalaxy.org | usegalaxy.eu | usegalaxy.org.au |
|---|---|---|---|---|
| DESeq2 | 2.11.40.8+galaxy7 | yes | yes, and +galaxy8 | no, +galaxy6 |
| Convert sample sheet, Sample sheet to tabular | 1.0.0 | yes | yes | no |
| Text reformatting, Text transformation, Concatenate datasets, Create text file | 9.12+galaxy0 | yes | yes | yes |
| Annotate DESeq2/DEXSeq output tables | 1.1.0+galaxy1 | yes | yes | yes |
| Volcano Plot | 4.0.5+galaxy0 | yes | yes | yes |
| heatmap2 | 3.3.0+galaxy0 | yes | yes | yes |
| Compose text parameter value | 0.1.1 | yes | yes | yes |
| Cut, Filter, Join two Datasets, Parse parameter value | 1.0.2, 1.1.1, 2.1.3, 0.1.0 | yes | yes | yes |

Looked up through each server's `/api/tools` on 2026-12-27. The Tool Shed revisions are the same too. Galaxy itself is 26.2 only on usegalaxy.org.

### 1. Meet the experiment (5 min)

- **Does:** reads the sample table and writes down a prediction for one gene: how many CHD1 reads should the `mut` samples have?
- **Concept:** a biological replicate is a separately grown culture. Sequencing one culture twice doesn't add a replicate. GEO titles call these R1 and R2 but don't say how the cultures were prepared, so the guide says so.
- **Question:** the samples are numbered 1 and 2 in each group. Does `wt` 1 belong with `mut` 1? **Solution:** nothing in the record says so. The numbers are labels. They would only mean something if, for example, each pair had been grown on the same day.

### 2. Get ready (5 min)

- **Steps:** create a history named `CHD1 RNA-seq`. Open **Upload**, choose **Paste Links/URLs**, paste the GTF link, click **Add URLs**, set the type to `gtf` and start the upload. Then open **Workflows** and import the guide workflow.
- **Expected:** one green GTF dataset, and the workflow in the reader's list.
- **Agent check:** dataset state `ok`, extension `gtf`, MD5 `4acc763c343072dba17fcda96bdfe580`. The workflow has no missing tools.

### 3. Describe the samples (15 min)

- **Does:** builds the sample sheet inside the workflow's run form. Galaxy loads the count tables and attaches a condition to each one in a single step.
- **Concept:** a collection is a labeled folder that a tool can process as one item. A sample sheet is a collection that also carries a small table describing each sample. The description travels with the data, so nobody has to match a separate spreadsheet by hand later.
- **Steps:**
  1. Open the guide workflow's run form. At `Sample sheet of count tables`, click **Create**.
  2. Under **Select source**, choose **Pasted Table** and click **Next**.
  3. Paste the sample table from the page, with its header: `URI`, `Element identifier`, `Condition`, `Replicate`, separated by tabs. Click **Next**.
  4. In the grid, check that **Element identifier** shows the four SRR names without `.tabular`. Check that **Condition** and **Replicate** are filled in as in the table.
  5. Set **Type** to `tabular` and **Collection Name** to `CHD1 samples`. Click **Import**.
- **Why a pasted table:** it is what people have in a spreadsheet. It takes the same clicks as pasting only the links, and saves typing eight cells in the grid (counted in the source, to be confirmed in the trial). If it doesn't work, paste only the links, one per line, and type the cells.
- **usegalaxy.org can do it.** This came with [galaxy#25257](https://github.com/galaxyproject/galaxy/pull/25257), merged on 2026-12-08. The JavaScript that usegalaxy.org serves, built on 2026-12-13, holds its texts, such as "Copy header row". The server's part of the change can't be seen from outside.
- **Expected:** a sample sheet collection of four datasets, already selected in the form. On 26.2 a line below the input reads `Columns: Condition: wt, mut · Replicate: 1, 2`.
- **Agent check:** collection type `sample_sheet`, four elements in state `ok`, two column definitions, and rows equal to the table in section 3.
- **Look at the data:** open the collection and click **View Sheet**. Then open the four count tables and find `YER164W`, which is CHD1. The Zenodo files contain 12 and 27 reads in `wt`, and 0 and 0 in `mut`. The deletion is visible before any statistics.
- **Likely mistake:** typing `WT` in one row and `wt` in another. Galaxy accepts both and the summary line shows three conditions. DESeq2 then stops (read from its source) with "Multiple factor levels detected without explicit target_level specification" and lists the levels. **Recovery:** build the sheet again with matching labels. Choose **An Existing Collection** as the source, so nothing is downloaded twice.
- **Boundary with `workbook-import`:** this guide gives the four links and explains nothing about naming, pairing or nesting files. A box says: "Already have your files in a collection? Choose **An Existing Collection** and start at the grid." Anyone who needs help getting there goes to `workbook-import`.

### 4. Choose the comparison and run (10 min)

- **Concept: the design formula.** `~ Condition` means "explain each gene's expression by condition". It must use the column name exactly as written.
- **Concept: the reference.** The reference is what you compare *against*. Fold change here is `mut` divided by `wt`, on a log2 scale. Positive means higher in `mut`, negative means lower in `mut`, and −1 means half.
- **Steps:** select the GTF as `Gene annotation`. Leave the formula as `~ Condition`. Enter `wt` as `Reference level`, `0.1` as `Adjusted p-value threshold` and `0.5` as `log2 fold change threshold`. Click **Run Workflow**.
- **Why these thresholds:** they are the values in the workflow's tests, and they are looser than its defaults of 0.05 and 1. The guide says they suit a tiny teaching dataset and aren't a recommendation.
- **Question before running:** CHD1 has no reads in `mut`. With `wt` as reference, will its fold change be positive or negative? **Solution:** negative.
- **Expected:** all steps finish and the invocation has a **Report** tab with the sample table, significant genes, volcano plot and heatmap.
- **Agent check:** invocation completed with no failed jobs, and every labeled output exists and isn't empty.
- **Likely mistake:** entering `WT` as the reference. DESeq2 stops with "Reference level 'WT' not found in factor 'Condition'" and lists the available levels. **Recovery:** run again with `wt`.

### 5. Read one gene properly (10 min)

- **Does:** opens `DESeq2 Normalized Counts` and `Annotated DESeq2 results table` and follows PHO84 (`YML123C`), which encodes a phosphate transporter.
- **First, the reader's own proof that the labels are right.** This is a main step, not an aside. In `DESeq2 Normalized Counts`, find `YER164W`, which is CHD1. Then look at the sample table in the report. The two samples without CHD1 must be the two called `mut`.

| Sample | Condition | CHD1 reads in the count table | CHD1, normalized (worked out without Galaxy) |
|---|---|---|---|
| SRR5085167 | `wt` | 12 | 15.9 |
| SRR5085168 | `wt` | 27 | 28.0 |
| SRR5085169 | `mut` | 0 | 0 |
| SRR5085170 | `mut` | 0 | 0 |

- **Why both tables:** the counts are listed by sample name, so a wrong label doesn't change them. Only the comparison with the conditions shows it. Go by the name, not the position: Galaxy puts the reference group first. If they don't match, build the sheet again before reading any other result.
- **Second question, about the same table:** do two samples have the same number in every row? Then one file was used twice. The CHD1 check doesn't catch this. In the trial it gave 15.1, 15.1, 0 and 0, all jobs were green, and the list had 13 believable genes. The four links differ in one digit, so this mistake is easy.
- **What CHD1's own fold change says:** it is on the list with −7.18. That isn't a measured ratio, because there are no reads in `mut` to divide by. It is where DESeq2's fit stopped, and only the sign and "no reads" mean something. The page says so before the reader turns it into "145 times lower".
- **Question:** you study a gene that nobody deleted. What could you use instead? **Solution:** something you know about each sample from the lab, such as a marker gene, the sex of the donor or a reporter. Decide on it before you look at the results.
- **Expected values, from the first test in #1583:**

| Gene | Normalized counts, `wt` | Normalized counts, `mut` | log2(FC) | P-adj |
|---|---|---|---|---|
| PHO84 | 210.5, 180.4 | 48.6, 52.4 | −1.954 | 7.9e-11 |
| TEF4 | 313.8, 322.4 | 223.5, 199.2 | −0.585 | 0.097 |

- **Concept:** normalized counts are corrected for how deeply each sample was sequenced. In the raw tables TEF4 has *more* reads in SRR5085169 (340) than in either `wt` sample (237 and 311). That library simply has more counted reads. After normalization it has fewer.
- **Question:** work out PHO84's fold change from the four numbers. **Solution:** the `mut` average is about 50.5 and the `wt` average about 195.4. That is about 0.26, or roughly four times lower in `mut`, close to 2^−1.954.
- **Agent check:** match all three rows against the patterns in the test file. The samples with 0 reads of CHD1 are the ones that the sheet calls `mut`.

### 6. Swap the reference (5 min)

- **Does:** predicts, then opens the finished invocation, clicks the button titled **Rerun Workflow with same inputs**, changes `Reference level` to `mut` and runs it.
- **Expected (seen):** PHO84 changes from −1.95 to +1.95. The same 14 genes are on the list, now 12 up and 2 down. The adjusted p-value changes a little, from 7.9e-11 to 8.1e-11, so the page says "almost the same". `DESeq2 Normalized Counts` now lists the `mut` samples first.
- **Concept:** the biology didn't change, only the question. "PHO84 is up" is meaningless without "in what, compared with what".
- **Aside:** in #1583 a blank reference uses the condition of the first sample in the collection, so sorting samples can flip every sign. This is why the guide workflow requires a value.
- **Warning:** swapping all four labels by mistake gives this same table, to every digit. The results table can't tell the two apart. The check of CHD1 can.
- **Agent check:** same absolute log2 fold change for PHO84 in both runs to three decimals, with opposite signs, and adjusted p-values within 5% of each other.

### 7. What the cutoff does (5 min)

- **Does:** goes back to the first run and finds TEF4 in `Significantly differentially expressed genes`.
- **Concept:** testing thousands of genes produces some small p-values by chance. The adjusted p-value controls for that. With a cutoff of 0.1, expect up to about 10% of the genes that pass it to be false alarms, on average. It isn't the chance that one particular gene is wrong. This workflow then also drops genes with a small fold change, so the 10% doesn't carry over to the final, shorter list.
- **Question:** would TEF4 be on the list at 0.05? Did its expression change? **Solution:** no, because 0.097 is above 0.05. Its measurements are the same, and so is its adjusted p-value: the workflow doesn't pass the threshold to DESeq2's calculation, only to a filter after it. Only the rule for making the list changed. PHO84 stays on the list at either cutoff.
- **Question:** a gene isn't on the list. Is it unaffected by CHD1 loss? **Solution:** not necessarily. With two replicates and few reads, many real changes can't be detected. 2,963 genes had too few reads for an adjusted p-value at all, and the results table shows `NA` for them.
- **Agent check:** PHO84 and TEF4 are both in the filtered table. In the log of #1583's own test ([comment](https://github.com/galaxyproject/iwc/pull/1583#issuecomment-7848512056)) DESeq2 counts 2 genes up and 13 down at an adjusted p-value below 0.1. The filter on fold change comes after that and removes one more, so the list holds 14 genes (seen). At 0.05 it would hold 12. The log also says that 2,963 of 5,734 genes had too few reads for an adjusted p-value.

### 8. When do you need a second factor? (5 min, no computing)

- **Does:** reads the seven-sample *Pasilla* table (treatment and library type) and chooses a formula.
- **Question:** you care about treatment, but some libraries were sequenced single-read and others paired-end. Which formula? **Solution:** `~ Library + Treatment`. In this workflow the last name is the comparison that gets reported.
- **Question:** what if every treated sample were paired-end and every untreated one single-read? **Solution:** no formula can separate the two effects. This has to be fixed when planning the experiment.
- **Question:** should our CHD1 sheet have a batch column? **Solution:** no. The record shows none, and inventing one from the replicate numbers would be wrong.
- **Then:** link to GTN `ref-based` to run this design.

### Optional extension: start from the reads (after #1584 merges)

- **Does:** builds the same sheet from eight FASTQ files with #1584 and compares its result with the main path.
- **Settings:** those in its test, including `sacCer3`, `stranded - forward`, featureCounts on, and the same thresholds.
- **Expected, from #1584's test:** PHO84 at about −1.89, a filtered table of 14 ± 3 lines including its header, and **TEF4 absent**.
- **Lesson:** TEF4 was just inside the cutoff and drops out when the counting route changes. PHO84 holds. Genes near a cutoff deserve caution.
- **Cost:** 128 jobs on usegalaxy.org. The pull request reports that DESeq2 steps began about 7 minutes after the start. Total time isn't stated, and busy servers will take longer.

## 5. Interpretation

**The reader can say:** in this small dataset, PHO84 RNA is about four times lower in cells without CHD1, and the evidence is strong by this test. CHD1 reads are absent from the deletion strain, as expected.

**The reader can't say:**

- That CHD1 directly controls PHO84. Losing CHD1 may act through other genes or through differences between cultures.
- That genes missing from the list don't respond.
- That this reproduces the paper. The authors used the full data with edgeR and limma, and their main findings concern histone marks and intron retention. With a false discovery rate below 0.05 and a fold change above 2, they reported no differentially expressed genes involved in RNA splicing.
- That two replicates are enough for a real study. Use more, and use all the reads.

## 6. Reuse

- **GTN tutorials to link:** `transcriptomics/ref-based` (from reads, two factors), `rna-seq-counts-to-genes`, `rna-seq-viz-with-volcanoplot`, `rna-seq-viz-with-heatmap2`, `rna-seq-genes-to-pathways`.
- **FAQs to embed** (all exist in `faqs/galaxy/` at `862a5e7`): `histories_create_new.md`, `workflows_run.md`, `analysis_differential_expression_help.md`, `analysis_results_may_vary.md`.
- **FAQs not to embed yet:** `workflows_import.md`, `workflows_report_view.md` and `datasets_import_via_link.md` describe labels or menus that differ from the 26.2 client source. Fix them upstream first.
- **Earlier work:** the READMEs, tests and report templates of #1583 and #1584, and the vault notes on sample sheets listed in `SOURCES.md`.

## 7. Testing plan

### Written

The right run and the wrong inputs have run on 2026-12-27. The Planemo tests haven't. Their patterns were corrected after the first run.

- `evals/sample-sheet-rnaseq/rnaseq_sample_sheet-tests.yml`, for Planemo: `wt` as reference, `mut` as reference, and `wt` with a threshold of 0.05. They check PHO84, TEF4 and CHD1 with their signs, the normalized counts, the sample table and the size of the list.
- `evals/sample-sheet-rnaseq/wrong_inputs.py`, through the API: a misspelled condition, a misspelled reference, an empty condition, a space after a condition, and an empty reference. Planemo can't test these, because it counts every workflow run with a failed job as an error.
- `evals/sample-sheet-rnaseq/independent.json`: read counts, normalized counts and fold changes worked out without Galaxy. They agree with the values in #1583's test.

### The trial, before anything else

The riskiest part is whether one run form can build the sheet from pasted links and hand its columns to the workflow. Galaxy's own browser tests do this (`test_collection_input_sample_sheet_selected_while_importing` in `lib/galaxy_test/selenium/test_workflow_run.py`), but not with this workflow. In this order:

1. Install the tools and pull three images, one at a time. Look at the free disk space before each, and stop if less than 5 GB would be left. Note the ID of every process.

   ```sh
   uv run scripts/galaxy/server.py install-tools sample-sheet-rnaseq \
     --from-github 68b3bb8f771cc9b8c8640d1a57eda34f847d524e \
     --from-github bgruening/galaxytools@9e7fb11b0991d1bba97bf8a531440950a4da6ad0
   ```

2. Import the workflow. Does Galaxy report a missing tool, an upgraded step or a disconnected input?
   Then import the variant with `+galaxy8` (`make_workflow.py <file> --unchanged`), while only `+galaxy7` is installed, and open its run form. This is what a reader on usegalaxy.org would see. Expected from the source: a warning and no inputs.
3. In the browser: run form, **Create**, **Pasted Table**, the table with its header, **Import**. Is the grid filled in? Is the sheet selected in the form? Does the summary line show `wt, mut` and `1, 2`? Which format does **Type** give when it is left alone? Count the clicks.
4. Run it with `wt`, 0.1 and 0.5. Stop the trial here if *Sample sheet table* isn't right or DESeq2 doesn't start. **The route works if** PHO84 is at −1.95 and CHD1 is at 0 and 0 in `mut`.
5. Build the sheet again from the four links alone, typing the cells, and count the clicks. Then try the pasted table with the keyboard only. The cards come before both routes, so pasting a table can't solve that problem by itself. The first page also has a link for a finished workbook, which may work with a keyboard.
6. Leave a condition empty, then leave the reference empty, then type `WT`. Where does the reader see the message, and is it the useful line?
7. Try one variant: a validator on the `Condition` column. Galaxy's server refuses an empty value then (seen by calling its code). If the message reaches the reader on **Import**, it is better than a failed job later.
8. Compare the two versions of DESeq2. Both use the same Docker image, so this needs no more disk space. Install `+galaxy8` from a small `depends.yml` in `.cache/` that names only that tool (revision `546e0a78ed9c`, tools-iuc commit `36767591247661981b8ac7e89038a2162b8f486d`), then run `evals/sample-sheet-rnaseq/compare_deseq2.py`. It compares four tables as text and checks which version each job used.

**If the route fails** at 3 or 4: build the sheet from the four datasets first, with **An Existing Collection** as the source. If the columns don't arrive either, use #1583 alone with a typed table, and this guide no longer teaches sample sheet collections.

### After the trial

1. `pnpm test:workflow sample-sheet-rnaseq`, and `wrong_inputs.py`.
2. **Exploratory run** of the whole outline in the browser. Time each section.
3. **Evidence saved:** Galaxy version, tool versions, the saved state, the results tables, the report, and the deliberate error messages.
4. **Screenshots, from a replayable script:** source cards, filled grid, column summary in the run form, **View Sheet**, report with volcano plot, and the two PHO84 rows with opposite signs.
5. **Add a check for each silent mistake** (list in the findings) to the grader, among them a file that was used twice.

### Tools and disk

Galaxy runs these tools in Docker images. Most are on the machine already. Three are missing. The sizes come from the image layers on quay.io, and the size on disk is an estimate that was within about 4% for images we could compare.

| Missing image | For | Download | On disk |
|---|---|---|---|
| `quay.io/biocontainers/mulled-v2-a1e116d…-0` | Volcano Plot | 526 MB | about 2.0 GB |
| `quay.io/biocontainers/mulled-v2-cde66aed…-2` | Annotate DESeq2/DEXSeq output tables | 329 MB | about 1.3 GB |
| `quay.io/biocontainers/coreutils:9.12` | Concatenate datasets, Create text file | 14 MB | about 0.05 GB |

That is about 3.4 GB. With 10.7 GB free on 2026-12-27, about 7.3 GB would be left, and at least 5 GB has to stay free. The other guides use the same disk, and 0.5 GB went in the hours before, so look again before each pull. DESeq2 (2.8 GB) and heatmap2 (1.9 GB) are there and must not be removed.

## 8. Problems and risks

- **#1583 is open and approved, not merged.** The guide needs its DESeq2, annotation, filter, plot and report steps, its output names and its test values. If input names, thresholds or the DESeq2 version change, sections 4 to 7 must be rechecked. The companion embeds a pinned copy (MIT license), so the guide doesn't have to wait. If #1583 is never merged, the guide maintains that copy.
- **#1584 is a draft.** Only the extension needs it. If it changes or stalls, the main path is unaffected. Its embedded copy of #1583 still uses DESeq2 `+galaxy7`, behind #1583's current `+galaxy8`.
- **The builder steps in section 3 are read from source, not observed.** The workflow itself runs, with its optional inputs unconnected.
- **Only usegalaxy.org can run the guide today.** It has Galaxy 26.2 rc1 and every tool at the workflow's versions. usegalaxy.eu has the tools and Galaxy 26.1. usegalaxy.org.au lacks the two sample sheet tools. Nobody has run the workflow on any of them, and we can't without an account there.
- **Server settings.** All three have `enable_celery_tasks: true`, `enable_tool_requests: false` and `simplified_workflow_run_ui: prefer`. The last one gives the run form that this outline describes. Our own server runs without Celery.
- **Blank conditions.** Text columns can be left empty even when required: the grid and the server accept an empty text. The companion stops with a message that names the sample.
- **Mistakes in the sheet that give no message.** Everything is green. With two labels or two files swapped, **the list is empty and looks like a result**, "no gene changes". With all labels swapped, every sign is wrong. The CHD1 reads beside the conditions show all of these, which is why section 5 starts with them. A file used twice passes that check and needs a second one.
- **Messages that don't help much.** The check for empty conditions and spaces reaches the reader inside a technical error of awk. **Count tables have header** set to **No** gives "counts matrix should be numeric", without a word about the header.
- **Keyboard.** The source cards in the builder react to a mouse click only (read from source).
- **Small data.** The result teaches the method. The page must say so next to the results, not only at the end.

**Cut from scope:** quality control, mapping, strandedness, PCA and dispersion plots, interaction terms, more than two groups, and pathway analysis.

## 9. Decisions for John

1. **Build the companion workflow?** Done, on the recommendation below. It is the smallest route that uses real sample sheets and still runs quickly. The fallback is #1583 alone with a typed table, which teaches the design but not the sample sheet collection.
2. **Where should it live?** Recommend proposing it to IWC once #1583 merges, and keeping a copy with the guide until then.
3. **Teach the second factor on paper only?** Recommend yes, with a link to GTN `ref-based`. A hands-on version with the airway data could be a later guide.
4. **Publish without the reads extension?** Recommend yes. Add it when #1584 merges.
5. **Ask for the Zenodo citation to be corrected from 2011 to 2017?** Recommend yes. The guide can use the record either way.

## 10. Decided while writing the page

The aim and the dataset are the same. These details changed after the builder was tried.

- **Paste only the links, not the whole table.** Galaxy then takes the names from the links, so that no name can stand beside the wrong file and a repeated link shows up as `SRR5085167.tabular_2`. With a pasted table neither can be seen. The price is typing eight short cells.
- **The workflow makes the two checks itself** (version 3). A new input, **Gene to check the samples with**, and a new first table in the report, *Sample check*: each sample with its condition, the normalized reads of that gene, and any other sample with the same number in every row. Before, the reader had to find one gene among 7,127 rows and compare columns by eye. The reader still has to judge the gene. The table only shows its numbers, because a workflow can't know what the gene should do.
- **Statistics, from the wrapper and a recalculation:** the P value tests for any change at all, P-adj covers the 2,771 genes that pass DESeq2's own filter, and 0.1 and 0.5 are both filters after the test. ENO2 shows it: P-adj 0.02, but a change too small for the list.
- **The final task is a sheet from a colleague** for the same four files, with other names and labels. One file is in it twice. It takes another route through the builder and another reference, and the answer differs before and after the correction: BNA4 alone, then BNA4 and BAT2.
- **DESeq2 `+galaxy8`:** its form was seen and shows no inputs, as expected. It isn't installed on our server, so that this offers what readers have. The difference between the wrappers doesn't touch the guide's numbers. This replaces step 8 of the trial.
- **After the first reviews** (teaching and science, 2026-12-27, both of commit `296db5b`):
  - *No second run.* Swapping the reference is a question at the end of section 6, with the four values of PHO84. The page has six numbered sections, and the workflow runs once, plus once for the final task.
  - *The reader judges a wrong table before the page explains one:* 15.9 and 0 in `wt`, 28.0 and 0 in `mut`. The table of mix-ups stands only in the recovery.
  - *No fly question.* It asked for formulas with two names, which the page doesn't teach and the sheet can't hold. The rule for when to stop is a row in the table for the reader's own data.
  - *The final task asks for what only the corrected run shows:* the first table, besides the two samples and the missing file. The genes alone stood in section 6 already.
  - *The deletion may not be the reason.* PHO84, PHO5, VTC3 and VTC4 are lower together, and yeast switches them on when phosphate is short. That the cultures differed in phosphate is our guess. The study names one medium for all cells. A review (Korber and Barbaric 2014) also says that a CHD1 deletion alone didn't change how PHO5 is switched on. The page doesn't use this, because it is about how PHO5 is switched on when phosphate runs short, not about cells in a rich medium.
  - *Three explanations were wrong:* why CHD1 has no ratio, what "normalized" means, and what the 1 in 10 is about (15 genes, not the 14 on the list).
- **After the second reviews** (commit `64a1b88`, science approved, teaching wanted two sentences changed): no question about TEF4, the table of mix-ups is closed, the final task doesn't name its mistake, and the recovery in section 5 knows "gene not found". The page explains only the first of the diagnostic plots. The first science review warned that few reads can make right labels look mixed up there. Its author took this back after a better calculation: each yeast sample is closest to its partner. So the page doesn't say it.
- **Tried in Galaxy afterwards** ([findings](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-3/findings.md)): the links in the report download files, so step 6.2 opens the table of all genes from the history. The two recoveries stay as they were. Typing a replaced name again keeps the other cells, and **Back** with **Next** doesn't. **Rerun** works from a failed run too, but the form of step 3.1 has only one way for all cases. The tabs of the colleague's table survive a copy from the rendered block into a text box, tried without Galaxy.
- **After the four reviews of commit `c9d3ba1`** (teaching and science approved, Galaxy and accessibility wanted changes):
  - *Step 4.3 says what to look for in the red item, not what Galaxy means.* The history cuts the message at 255 characters, for a condition spelled in two ways before the reason. The words come from failed runs seen on the screen ([findings](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-4/findings.md)). For a misspelled reference the page offers **Rerun**.
  - *Version 4 of the workflow:* there is no empty default value, and `is_based_on` names the workflow from IWC. A validator for Condition was tried and taken out: with pasted links Galaxy reports an unknown error, without our message, and empties the table ([findings](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-5/findings.md)). The step of the workflow that checks the conditions stays.
  - *Seen with version 4:* everything steps 3.6 and 4.3 say about wrong conditions.
  - *No answers beside the questions.* The paragraph about the two thresholds stood right below the question about ENO2. It is now part of the conclusions. The four numbers of PHO84 stand in the solution, because they answered an earlier question.
  - *A way with the keyboard* for the final task too, and an early sentence about the mouse.
- **After the first literal run** (`2026-12-27-literal-1`): every box that holds a value already says "replace", the final task names all four settings, and each way back starts at step 3.1, where a sentence says how to find the card of the workflow.
- **The last round** ([findings](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-7/findings.md)): what to do when a download fails (2.4 and 3.6), scrolling in 3.2 and 6.2, and a reader who chooses the reference level in the final task from the sign that they want. The colleague's label `control` became `normal`, because the form names "control" as an example of a reference.
- **A second dataset for the final task,** such as the *Pasilla* counts, would be a better test of transfer. It would change the guide's data, so it wasn't done.
