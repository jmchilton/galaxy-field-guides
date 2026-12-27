# Count tables that aren't like ours

Galaxy itself wasn't used. The scripts of the two tools ran in containers (DESeq2 1.40.2), with the options that the workflow gives them. We counted the genes with a P-adj below 0.1 and a log2(FC) beyond 0.5. A teaching reviewer had found the two silent mistakes with copies of their own. The copies here are new. `cases.py` makes them, and `results.json` has the numbers.

**Not seen here:** how these mistakes look in Galaxy. Exploration 9 tried the most important ones there.

## The same genes in the same order

| Tables | Result |
|---|---|
| As they are | 14 genes. *CHD1* 15.9, 28.0, 0, 0 |
| Both `mut` tables sorted by name | 3,616 genes, no message. *CHD1* 15.2, 26.5, 12.7, 15.8 |
| Both `wt` tables sorted by name | 3,579 genes, no message. *CHD1* 15.1, 27.0, 0.7, 0. **So the gene for the check looks right** |
| One `mut` table sorted | 76 genes, no message. *CHD1* 14.9, 26.5, 0, 17.2 |
| All four sorted | 14 genes, as at first |
| 100 genes missing in one table | Stops, "arguments imply differing number of rows: 7127, 7027" |
| Both `mut` tables sorted, no column names, setting off | Stops, "Gene IDs (first column) differ between files." |
| 100 genes missing, no column names, setting off | Stops with the same message |
| Both `mut` tables sorted, no column names, then all four sorted alike | 14 genes |
| As they are, but without column names, setting off | 14 genes, the same file byte for byte |

**Why:** with column names, `get_deseq_dataset.R` joins the tables with `cbind` and takes the names of the genes from the first one. Without them, it calls `DESeqDataSetFromHTSeqCount`, which compares the first columns. So a reader can make DESeq2 do the comparison by removing the first line.

**Sort** of Galaxy runs `sort -f` on the column. That command, run by hand on the tables with different orders, gave the same order for all four.

`smallest.R` shows the same with two genes. The fourth file has them in the other order, and geneA gets the 5 reads of geneB.

## Tables of STAR

The manual of STAR 2.7.11b describes `ReadsPerGene.out.tab`: gene, counts for unstranded RNA-seq, counts for the first read strand, counts for the second read strand. The source (`Transcriptome.cpp`, `quantsOutput`) writes four lines first, `N_unmapped`, `N_multimapping`, `N_noFeature` and `N_ambiguous`, and no column names. We made such tables from ours, with a fiftieth of the reads in the columns of a wrong strand.

| Tables | Result |
|---|---|
| Untouched, reads in column 2, a fiftieth in 3 and 4 | An empty list, no message. *CHD1* 0 in all four, because DESeq2 reads the last column |
| Untouched, reads in columns 2 and 4 | 13 genes. The four `N_` lines count as genes |
| Only the first two columns | 13 genes, for the same reason |
| Without the four lines, first two columns | 14 genes, the same file as at first |
| Untouched, **Count tables have header** on | Stops |

The GTN tutorial ref-based does the same with **Remove beginning** (`4`) and **Cut** (`c1,c2`) on a collection, and shows how to find out the kind of the library from the counts of STAR.

## The setting for the column names

- Tables without names and the setting on: 14 genes, but YDL246C, the first gene, is lost with no message.
- Tables with names and the setting off: stops.
- Three columns, with names and the setting on: stops.

## Files from R, and decimals

- `write.table` of R gives the column of genes no name, so the first line has one name fewer. Two columns with such a line, with and without quotation marks, and the setting on: right. The result and the normalized counts are the same files as at first, so the sample check is right too.
- Numbers with decimals, as Salmon and RSEM give them: stops with "some values in assay are not integers", with the setting on and off.

What happens to a reader who rounds such numbers, with our own four tables and no message in any run:

| Tables | Result |
|---|---|
| Estimated counts: ours with up to 0.9 of a read more or less, rounded | 12 genes, all but two of the 14 |
| TPM, with the lengths of the exons from our annotation, rounded | 137 genes, 71 of them higher |
| Millionths of all reads of the sample, rounded | 99 genes, 28 of them higher |

**Why:** DESeq2 takes the numbers for reads. Our samples have far fewer than a million, so a million makes the counts look more exact than they are. In made-up data without any change, three samples in each group and 170,000 to 180,000 reads, the millionths gave 1 false gene and the counts none. So the harm isn't always as large.

## Names

- `01` to `04`: stops with "Sample sheet does not match the input collection", because R reads them as numbers.
- `mut#4`: stops with "line 4 did not have 3 elements".
- The condition `5' end`: stops with the message about the collection.
- `1-wt`, `3 mut`, `4+mut`, `wild type` and `drug-A 10 uM` work.

## Samples and labels, with made-up data

4,000 genes, a dispersion of 0.05 within a group. In the first four rows and the last, 300 genes change four times. The random numbers are fixed.

| Experiment | Result |
|---|---|
| Six samples in each group | 328 genes, 297 of them really changed |
| The same, labels of one pair swapped | 44 genes, 42 of them really changed |
| Six donors, each before and after, `~ Condition` | 124 genes, all really changed |
| The same, with the donor in the formula | 315 genes, 296 of them really changed |
| Nothing changed, two samples in each group | 0 genes |
| Nothing changed, one sample in each group, sequenced twice | 772 genes, all false |
| Three in each group, one count of three genes made very large | `NA` for the P value and the P-adj of these three |

We also split our own tables into two runs each. One `wt` against one `mut` gave 11 genes, and one `wt` against the other gave 0. So a list that is far too long can happen and doesn't have to. Our samples have few reads.

## Pairs, with the number of the donor under Replicate

In plain R a column of whole numbers is a quantity, and DESeq2 then fits one slope over 1, 2, 3 and so on. **The tool doesn't do this.** `deseq2.R` turns each column of the formula into text and then into a factor. We compared this with the six made-up donors:

| Formula `~ Replicate + Condition` | Listed | Really changed, of 300 |
|---|---|---|
| The tool, donors 1 to 6 | 315 | 296 |
| The tool, donors `p1` to `p6` | the same file byte for byte | |
| The tool, donors 10, 2, 33, 4, 105 and 60 | the same file byte for byte | |
| Plain R, donor as a factor | 315 | 296 |
| Plain R, donor as a number | 143 | 143 |
| `~ Condition` alone | 124 | 124 |

The log2(FC) of the tool and of plain R with a factor differ by less than 0.0000001. `donors.R` is the comparison.

- `~ Condition + Replicate`: stops with "Reference level 'wt' not found in factor 'Replicate'."
- One empty cell under Replicate: stops with "subscript out of bounds".
- Six samples in each group that aren't pairs, with numbers 1 to 6 in both: 319 genes instead of 328. Our own four tables: 10 instead of 14. So the formula is only for real pairs.

Exploration 9 ran the formula in Galaxy.

## Names in the annotation

`deg_annotate.py` with our result and our annotation: every gene has a chromosome, and 1,967 of 7,127 have `NA` as their name. With `.1` behind each gene of the result: `NA` for all six added columns in all rows. The first seven columns stay as they are.
