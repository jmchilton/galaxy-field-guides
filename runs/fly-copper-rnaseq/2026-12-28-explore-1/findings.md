# Copper exposure in fly heads

## Which samples count

[Everman and Macdonald](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/) studied 96 strains. This exercise uses adult female heads from four strains, each sampled under control and copper conditions. Within each strain, compare two pooled samples. That gives four matched comparisons. Sequencing each library twice adds depth. For example, SRR25242300 and SRR25242454 share BioSample SAMN36404422. The [manifest](../../../planning/guides/fly-copper-rnaseq/runs.tsv) keeps the eight `_MO` runs chosen before checking MtnA.

The paper combined runs and used variant-aware HISAT2 and limma. Its Figure 1 shows higher MtnA expression under copper. The smaller analysis can check direction in heads. It cannot reproduce the full tissue and resistance analysis.

## What BRC sent

In Chromium, [BRC Custom Analysis](https://brc-analytics.org/data/assemblies/GCF_000001215_4/analyze/custom) v0.37.0-784b9b2 showed **8 matching runs of 8** under ENA. Both mouse and keyboard selection worked. After **Download TSV**, the header checkbox had no accessible name or clear focus ring. Space changed **Add 0 Sequencing Runs** to **Add 8 Sequencing Runs**. Reaching that button took many Tab presses. The row order changed between attempts, so compare accessions.

**Launch In Galaxy** offered no server choice. We intercepted the request before it reached the public server and sent the unchanged body to the isolated Galaxy. The two targets were the compressed FASTA with the correct genome identifier and checksum, and **Paired End Reads**, a `list:paired` with eight accession labels. Every forward and reverse path and MD5 matched the manifest. The request omitted the GTF, conditions, strains, sample sheet and workflow.

The pilot lacked an Aspera file source. Galaxy rejected the `ascp://` URLs before import with HTTP 400, code 400008. Substituting the manifest's HTTPS URLs in the captured request opened an **Import Data** preview. Tab reached **Import** and Enter triggered a fetch request with the expected mate order and checksums. We intercepted that request before dispatch. BRC has no such substitution control, and the preview gives no evidence of a completed import. No public server received this test.

## Getting the reads into Galaxy

The **Pasted Table** route hit `IncompleteRead` on the pilot despite a green fetch job. Check the individual files before proceeding. ENA transfers also broke outside Galaxy. Resuming downloads and checking each compressed size and MD5 yielded all 16 files, 379,468,409 bytes. All 8,023,090 pairs had matching read identifiers in order.

Uploading the verified files from the computer succeeded. The preview with 15 files warned “Last file will be skipped (odd number of files)”. **Add More Files** restored the missing reverse file. The resulting list had eight `fastqsanger.gz` pairs. Upload the decompressed RefSeq GTF separately.

## Reference and workflow

We verified both [UCSC archives](../../../planning/guides/fly-copper-rnaseq/SOURCES.md) against their published MD5s. The GCF_000001215.4 FASTA has 1,870 sequences and 143,726,002 bases. All coordinates on the GTF's 25 annotated sequences fit. MtnA has both gene ID and gene name `MtnA` on `NT_033777.3`. The annotation lacks `gene_biotype`. The UCSC dm6 index uses different sequence names. The NCBI GTF for the same assembly uses a different MtnA ID.

STAR 2.7.11b built the index from the FASTA alone with `--genomeSAindexNbases 12 --genomeChrBinNbits 16`. Its sequence names and lengths matched the chromosome sizes supplied to Galaxy. The first Planemo attempt failed because the job container could not see the index. Moving the files under Galaxy's `tool-data` made them visible. We ran the workflow again through the interface.

The isolated Galaxy 26.2.rc1 used the [pinned IWC draft](../../../content/guides/fly-copper-rnaseq/depends.yml) at `458316ed76bc` with linked `rnaseq-pe` v1.8. The pilot used wrappers from GitHub under the workflow's tool IDs and versions, with BioContainers for the software. Key versions were fastp 1.4.0+galaxy0, RNA STAR 2.7.11b+galaxy1, featureCounts 2.1.1+galaxy1, DESeq2 2.11.40.8+galaxy7 and deg_annotate 1.1.0+galaxy1. This setup tests the workflow on the pilot. Public server availability and behaviour still need checking.

In the [paired sheet](labels.md), starting an edit required a double-click on **Condition**. Tab moved through **Replicate** and **Batch_1**, then Enter committed the row. Space turned on **Use featureCounts for generating count tables**. We did not complete the whole route by keyboard alone. The design `~ Batch_1 + Condition` uses strain as a blocking factor and `control` as the reference. Replicate numbers do not enter that formula.

## Independent check of direction

The [independent script](../../../evals/fly-copper-rnaseq/independent_check.py) counted R1 reads whose first 31 bases matched the forward genomic strand inside either shared MtnA exon. MtnA is on the reverse strand. This screen assumes reverse-stranded reads. Matches per million R1 reads rose in each strain.

| Strain | Control | Copper |
| ------ | ------: | -----: |
| 22325  |    34.9 |  237.7 |
| 22318  |    39.7 |  401.9 |
| 22273  |    51.7 |  658.1 |
| 22255  |    51.2 |  251.4 |

The screen skips prefixes crossing splice junctions and does not check uniqueness elsewhere, adjust for library composition or estimate significance. All reads in both mates were 38 bases long. Every quality character in these ENA files was `?` (Phred 30). A flat quality plot cannot establish the original sequencing quality.

## Galaxy results

The invocation ran from 18:38:22 to 18:58:24 UTC with three slots on the local runner. This includes local queue time. All seven invocations including nested ones completed. The screen reported 26 of 26 steps and 212 of 212 jobs. Disabled branches generated skipped job records. The report showed the eight sheet rows, MtnA at the top of the selected genes and the inputs under About this run.

For each row the STAR reverse sum exceeded the forward sum by at least a factor of 14 after the four summary lines. The two final columns below are independent outputs of featureCounts and DESeq2. Values come from [the captured history](state.json), including the sheet, MultiQC stats and gene rows. The browser download of DESeq2 Normalized Counts contained 17,873 lines including the header. A preview at the top of that file did not show MtnA.

| Run suffix | STAR forward | STAR reverse | Assigned fragments | MtnA raw | MtnA normalized |
| ---------- | -----------: | -----------: | -----------------: | -------: | --------------: |
| 300        |        36878 |       757660 |             760309 |       90 |            98.2 |
| 301        |        43570 |       963802 |             967226 |      722 |           611.5 |
| 302        |        57324 |       940353 |             943642 |      129 |           125.8 |
| 303        |        48054 |       834714 |             837607 |     1189 |          1363.4 |
| 304        |        49936 |       738705 |             741410 |      169 |           214.5 |
| 305        |        59795 |       967529 |             970991 |     2192 |          2054.1 |
| 306        |        52960 |      1055161 |            1059101 |      148 |           119.9 |
| 307        |        43791 |       955653 |             959434 |      768 |           706.1 |

STAR unique mapping ranged from 92.24% to 95.65%. The featureCounts command counted pairs with reverse strand, exon and gene_id. Its percentage uses the sum of its own status categories, which include multimapping alignments. For SRR25242300 this gives 760,309 / 947,179 = 80.27%. STAR received 830,884 pairs.

The full 13-column annotated table retained MtnA first. Feature was NA and Gene name was MtnA. The positive log2 change of 2.982895 (standard error 0.161901, adjusted P 3.476 × 10⁻⁷²) corresponds to about 7.9 times as much normalized RNA under copper. All four pairs agree in direction with the independent screen. The prior choice of gene, four strains and subsampling limit this inference. A second run of the same material adds no new strain.
