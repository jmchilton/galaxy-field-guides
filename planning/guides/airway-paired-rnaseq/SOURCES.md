# Sources and checks for the airway design

## What is already taught

**Checked 2026-12-28.** Searched GTN, Galaxy Hub, Galaxy documentation and Galaxy Help for paired samples, DESeq2, sample sheets and treatment design. GTN covers [counts to genes](https://training.galaxyproject.org/topics/transcriptomics/tutorials/rna-seq-counts-to-genes/tutorial.html) and [two factors in flies](https://training.galaxyproject.org/topics/transcriptomics/tutorials/ref-based/tutorial.html), where one factor describes sequencing layout. The [Hub introduction](https://archive.galaxyproject.org/tutorials/rb-rnaseq/), [release documentation](https://docs.galaxyproject.org/en/latest/releases/25.1_announce_user.html) and [Help on paired-end replicates](https://help.galaxyproject.org/t/paired-end-rna-seq-with-biological-replicates/7434) yielded no worked comparison of these two models in a Galaxy sample sheet. The [DESeq2 vignette](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html) explains the paired design. The [yeast guide](../../../content/guides/sample-sheet-rnaseq/index.md) already gives the formula. The gap is seeing what accounting for the same line twice does to the estimate and uncertainty.

## Study and identity

**Checked.** [Himes et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4057123/) (abstract, selected results and methods) reports increased CRISPLD2 expression. Compare [GSE52778](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE52778), [ENA SRP033351](https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRP033351&result=read_run&fields=run_accession,study_accession,sample_accession,experiment_accession,experiment_title,sample_alias,library_layout,fastq_bytes&format=tsv) and the packaged `sample_table.csv`. All eight selected runs match the [Focaloop sheet](https://github.com/nekrut/focaloop/blob/649d2dae625c35718a387e03dc88aca73df39118/benchmarks/logan_panel/conditions/E08_human_airway_conditions.tsv). Match by SRR. The ENA alias is GSM, the sample title gives the line and treatment, and the package uses `dex=trt` or `untrt`. Its final eight-column object resolves the vignette's intermediate 16-row display. Each pair has two BioSample IDs. Filtering titles for “Dex” alone would also keep Alb_Dex.

[Focaloop E08](https://github.com/nekrut/focaloop/blob/649d2dae625c35718a387e03dc88aca73df39118/benchmarks/logan_panel/results/E08_human_airway.json) records `~cell_line+condition`, dex versus untreated, and compares Logan, full reads and Salmon. The manuscript identity is **unverified**. We share the samples and question. Quantification and software differ, so neither those totals nor the paper's 316 genes can grade our run. ENA lists 25,023,315,748 compressed bytes including extra singletons for the eight runs. [runs.tsv](runs.tsv) records provenance only.

## Data for the preparer

**Checked downloads**, SHA-256 below.

- [Bioconductor 3.24 airway 1.34.0](https://bioconductor.org/packages/3.24/data/experiment/src/contrib/airway_1.34.0.tar.gz), LGPL package, 24,756,330 bytes, `e317068add8ee4e27089712e4c131dbee21452622781700fb08ce2a946e189bd`. The [vignette](https://bioconductor.org/packages/3.24/data/experiment/vignettes/airway/inst/doc/airway.html) describes STAR alignment and counting fragments against BioMart exons with summarizeOverlaps. The example BAMs are subsets.
- [GRCh37 release 75 GTF](https://ftp.ensembl.org/pub/release-75/gtf/homo_sapiens/Homo_sapiens.GRCh37.75.gtf.gz), 39,344,043 bytes, `770f48d9aecd9bdecdf147fd141c23670b215bccbdbfa459048f45b02581c2ed`, [Ensembl terms](https://www.ensembl.org/info/about/legal/disclaimer.html). The set of exon gene IDs matches all 63,677 unique matrix IDs exactly. This supports annotation without proving identical exon boundaries. Import decompressed as GTF and verify the join on gene_id.

**Independent calculation.** Python rdata on `airway/data/airway.RData` produced the [eight export checksums, sizes and raw counts](counts.tsv). For each of 18,870 genes positive in every sample, subtract its mean log count from each log count. Exponentiate each sample's median difference to get its size factor. Divide counts by those factors. CRISPLD2 dex/control ratios in the outline's order were 8.44, 6.35, 3.57 and 7.63. FKBP5 (ENSG00000096060) also rose in all four. These descriptive ratios give no P values.

**Unverified R export** from the pinned package, run beside counts.tsv in an empty output directory on Linux. Check every hash before hosting.

```r
library(airway)
data(airway)
x <- SummarizedExperiment::assay(airway)
m <- read.delim("counts.tsv")
stopifnot(identical(paste0(colnames(x), ".tabular"), m$file),
          nrow(x) == 63677L, !anyDuplicated(rownames(x)),
          all(x >= 0), all(x == floor(x)), all(colSums(x) == m$sum_counts))
for (i in seq_len(ncol(x))) {
  d <- data.frame(gene_id = rownames(x), count = as.integer(x[, i]))
  write.table(d, m$file[i], sep = "\t", quote = FALSE, row.names = FALSE)
}
```

## Galaxy dependencies

**Checked.** [IWC #1583](https://github.com/galaxyproject/iwc/pull/1583) merged after the guide pinned revision `a80c138`. Both versions take a tabular description and a collection of count tables. See the [workflow comparison](../../rnaseq-options.md) for release differences. The [companion](../../../evals/sample-sheet-rnaseq/make_workflow.py) converts the Galaxy sheet and uses DESeq2 2.11.40.8+galaxy7 with two optional fields defaulted to empty. Reuse [all pinned tools](../../../content/guides/sample-sheet-rnaseq/depends.yml), including deg_annotate 1.1.0+galaxy1. [Local 26.2 evidence](../../../runs/sample-sheet-rnaseq/2026-12-27-explore-9/findings.md) covers simulated pairs.

Public metadata on 2026-12-28 from `/api/version`, `/api/configuration`, `/api/tools/<id>` and Last-Modified of `/static/client_build_hash.txt` showed no explicit sample-sheet switch. Dates describe client files only.

| Host             | Version     | Client date | DESeq2 and sample sheets                |
| ---------------- | ----------- | ----------- | --------------------------------------- |
| usegalaxy.org    | 26.2.rc1    | Dec 27      | +7 and both conversion tools, candidate |
| usegalaxy.eu     | 26.1.3.dev0 | Dec 21      | +7 and +8, lacks 26.2 paste interface   |
| usegalaxy.org.au | 26.1.3.dev0 | Nov 30      | +6, both conversion tools absent        |

The [browser pilot](../../../runs/airway-paired-rnaseq/2026-12-28-explore-1/findings.md) resolved the local upload, comparison, timing and annotation questions. The eight columns are available together in the [downloadable archive](../../../content/guides/airway-paired-rnaseq/files/airway-counts.zip), with attribution and the package license. The public deployment is untested.
