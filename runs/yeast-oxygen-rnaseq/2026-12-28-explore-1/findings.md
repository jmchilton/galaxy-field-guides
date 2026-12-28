# Yeast under argon for 90 minutes

## Comparison and benchmark

[Degreif and colleagues](https://doi.org/10.1016/j.ymben.2017.03.002) studied the yeast response to oxygen limitation. We used the [GSE94345 sample records](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE94345) to select three aerated BY4742 cultures (SRR5220175–77) and three exposed to argon for 90 minutes (SRR5220178–80). The long-term samples are excluded. Replicate numbers distinguish cultures within a group. They provide no evidence of matching across groups. The comparison uses `~ Condition` with `air` as reference.

In the [deposited workbook](https://ftp.ncbi.nlm.nih.gov/geo/series/GSE94nnn/GSE94345/suppl/GSE94345_Budin_2017_processed.xlsx), row 2 identifies columns G and N as the short-term log2 fold change and q value. ANB1 (row 3579) has +5.59466 and HEM13 (row 1112) has +2.83832. Both q values are 0.000303982. Columns H and O cover longer exposure. The study used TopHat and Cuffdiff. Compare direction with DESeq2 and assess its uncertainty separately.

## Inputs and reference

ENA transfers repeatedly timed out or stopped partway through a file. Resuming them and checking each compressed size and MD5 against the [manifest](../../../planning/guides/yeast-oxygen-rnaseq/runs.tsv) yielded 12 FASTQs totalling 658,080,647 bytes. All 7,358,247 mate identifiers matched in order. The [Zenodo R64-1-1.113 GTF](https://zenodo.org/records/13987631) matched its expected 10,588,901 bytes and MD5.

The [UCSC sacCer3 FASTA](https://hgdownload.soe.ucsc.edu/goldenPath/sacCer3/bigZips/) matched the sequences in the checksummed `chromFa.tar.gz`. Its 17 sequences total 12,157,105 bases. The chromosome sizes and STAR index agree by name. UCSC lists sizes in descending order and the FASTA uses a different order. STAR 2.7.11b built the index from the FASTA alone with `--genomeSAindexNbases 10 --genomeChrBinNbits 18`.

All 41,567 nuclear annotation rows fit the 16 nuclear sequences. The remaining 312 rows cover 55 genes on `chrMito`. The FASTA uses `chrM`, length 85,779. The largest annotated mitochondrial coordinate is 85,777. Compatible lengths alone cannot establish sequence equivalence. We kept the annotation unchanged and restricted interpretation to nuclear genes. ANB1 (YJR047C) is on chrX and HEM13 (YDR044W) is on chrIV.

## Strand pilot outside Galaxy

GEO leaves the library direction unspecified. We ran STAR 2.7.11b on one raw pair of FASTQs from each condition, one library at a time, using the original GTF with `--sjdbOverhang 75 --quantMode GeneCounts --outSAMtype None`. Both runs completed with 87 warnings about the missing `chrMito` sequence. We skipped the first four summary lines of each `ReadsPerGene.out.tab` and summed columns 2, 3 and 4 across 7,072 gene rows.

| Run        | Input pairs | Unique mapping | Multiple loci | Unstranded | Forward | Reverse |
| ---------- | ----------: | -------------: | ------------: | ---------: | ------: | ------: |
| SRR5220175 |   1,047,426 |         45.69% |        49.55% |    434,922 | 245,424 | 244,049 |
| SRR5220178 |   1,556,264 |         45.15% |        52.01% |    639,567 | 368,290 | 361,172 |

Forward and reverse count totals differed by about 0.6% and 2.0%. This supports an unstranded setting for the pilot. Check consistency across all six libraries before interpreting the comparison. The unstranded STAR counts were 3 and 228 for ANB1 and 60 and 482 for HEM13 in table order. These are raw counts before workflow preprocessing. We fitted no differential expression model to these two libraries.

## Independent check on six libraries

The [independent script](../../../evals/yeast-oxygen-rnaseq/independent_check.py) counted R1 reads beginning with 31 bases that matched either strand of the target exon at exactly one position across sacCer3. For each gene we took the arithmetic mean of the three library rates in each group. Both means increased under argon, in line with the published direction.

| Gene  | Matches per million R1 in air | Matches per million R1 under argon |
| ----- | ----------------------------: | ---------------------------------: |
| ANB1  |                           2.9 |                              103.4 |
| HEM13 |                          41.7 |                              275.0 |

This screen misses reads with errors in the prefix. It does not correct for library composition or estimate significance. Relative RNA abundance alone cannot distinguish changes in synthesis from changes in decay.

## Galaxy setup

The isolated Galaxy 26.2.rc1 used the [pinned IWC draft](../../../content/guides/yeast-oxygen-rnaseq/depends.yml) at `458316ed76bc` with linked `rnaseq-pe` v1.8. The pilot used wrappers from GitHub under the workflow's tool IDs and versions, with BioContainers for the software. Key versions were fastp 1.4.0+galaxy0, RNA STAR 2.7.11b+galaxy1, featureCounts 2.1.1+galaxy1, DESeq2 2.11.40.8+galaxy7 and deg_annotate 1.1.0+galaxy1. The [source audit](../../../planning/guides/yeast-oxygen-rnaseq/SOURCES.md) covers public tool listings. No public server run is implied.

## Why the pilot needed a second account

The first browser invocation ran with the sacCer3 index and correct gene counts but 18 coverage jobs failed. Galaxy gave “Parameter 'input1': Unspecified genome build, click the pencil icon in the history item to set the genome build”. The report still contained both DESeq2 estimates. The [failed history](../../../evals/yeast-oxygen-rnaseq/wrong_states/missing-build.json) passed 59 of 60 initial checks. The check on all jobs caught the failure. The added tests also check normalized values and the two saved extracts.

The reference had been added while Galaxy was running. Reloading the data tables populated the picker and supplied the right STAR directory. However, STAR's output action still saw the older table and wrote an unknown build to its outputs. Galaxy's [output action code](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/lib/galaxy/tool_util/parser/output_actions.py#L290-L320) stores the table rows on initialization. Starting the isolated server with both indexes already in the table and repeating the browser steps in a fresh account assigned sacCer3 to the mapped reads.

## Six cultures

The table shows the two stranded columns in the STAR gene tables after the four summary lines. Forward and reverse were similar in every library. This agrees with both standalone pilots and supports unstranded counting. The last column is the assigned fragment count from featureCounts, which uses different counting rules.

| Run        | Forward | Reverse | Assigned |
| ---------- | ------: | ------: | -------: |
| SRR5220175 |  241644 |  240259 |   433782 |
| SRR5220176 |  243990 |  243494 |   438790 |
| SRR5220177 |  263442 |  262021 |   475035 |
| SRR5220178 |  362685 |  355382 |   638317 |
| SRR5220179 |  296189 |  293491 |   528998 |
| SRR5220180 |  273658 |  274213 |   486620 |

MultiQC gives 2.037814 million passing fastp reads in SRR5220175. STAR took 1,018,907 pairs. It mapped 982,327, including 470,022 unique and 512,305 multimapping. The sum of the featureCounts categories is 2,036,658 including 1,566,636 multimapping entries. Its reported 21.30% uses that total. Relative to pairs entering STAR, 433,782 assigned fragments correspond to 42.57%. Repeated alignments can contribute multiple records to the unassigned total. Check all six libraries before interpreting a single percentage.

## Successful browser run

The second invocation ran from 19:15:54 to 19:25:12 UTC including local queue time. Galaxy displayed 26 of 26 steps and 170 of 170 jobs complete. All seven invocations completed. All 18 coverage conversions succeeded. The sheet, six assignment summaries, MultiQC stats, full annotated gene table and normalized counts were identical byte for byte across the two accounts. The workflow ran without specified adapters. A double click activated a sheet cell, then Tab and Enter worked. Space toggled featureCounts. The entire route was not tested with a keyboard alone.

The full table had 7,127 gene rows. The selected list had 31. Each Filter result from the full table retained the header and one gene. The following values are rounded from [the saved state](state.json).

| Gene            | Air, normalized     | Argon, normalized      | log2 change | Standard error |   Adjusted P |
| --------------- | ------------------- | ---------------------- | ----------: | -------------: | -----------: |
| YJR047C (ANB1)  | 3.26, 1.09, 8.10    | 180.82, 132.17, 173.93 |      +5.259 |          0.461 | 4.16 × 10⁻²⁷ |
| YDR044W (HEM13) | 63.10, 61.01, 44.53 | 377.64, 365.05, 384.82 |      +2.745 |          0.178 | 2.97 × 10⁻⁵⁰ |

Both estimates agree in direction with the published short-term contrast and the independent read screen. ANB1 starts near the detection floor in air. Its larger log2 estimate comes with a larger standard error. Do not infer a precise induction factor from one near-zero denominator.
