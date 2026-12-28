# Check the yeast inputs and the direction of change

Run from the repository root with Python 3.11 or later. The script uses only the standard library.

```sh
python3 evals/yeast-oxygen-rnaseq/independent_check.py --prepare
```

Allow about 675 MB for the 12 ENA FASTQs in [runs.tsv](../../planning/guides/yeast-oxygen-rnaseq/runs.tsv), the [Zenodo annotation](https://zenodo.org/records/13987631) and the [UCSC sacCer3 FASTA](https://hgdownload.soe.ucsc.edu/goldenPath/sacCer3/bigZips/sacCer3.fa.gz). The reads and `yeast.gtf` go in the ignored `test-data/` folder used by `reads-tests.yml`. Galaxy also needs a sacCer3 STAR index.

- After a failed transfer, repeat the command to resume. The script keeps partial files and restarts a transfer if the server ignores the requested byte range. It checks each size and MD5 before accepting the file. Investigate any mismatch before moving the affected file aside.
- Omit `--prepare` to check existing files offline. Pass `--references DIRECTORY` in either mode to store or find `sacCer3.fa.gz` separately.

## What the script checks

For each sample, compare the mate identifiers in order and check the pair count against ENA. Count R1 reads whose first 31 bases match either strand of the annotated exon of ANB1 (YJR047C) or HEM13 (YDR044W). Keep only 31-base sequences that occur at exactly one position in the whole reference, counting both strands. This lets us check both nuclear genes without assuming a library direction.

The GTF uses `chrMito` for 312 rows covering 55 mitochondrial genes. The reference uses `chrM`. Leave the annotation unchanged and restrict interpretation to nuclear genes. The 16 nuclear chromosome names agree and all nuclear coordinates fit.

## Direction check

Compare the mean number of matches per million R1 reads across the three libraries in each condition. Give each library equal weight.

| Gene  |  Air | Argon, 90 minutes |
| ----- | ---: | ----------------: |
| ANB1  |  2.9 |             103.4 |
| HEM13 | 41.7 |             275.0 |

This check uses exact matches at the start of a read. It misses matches with sequencing errors and does not adjust for library composition or estimate significance. Compare direction with the [published analysis](../../planning/guides/yeast-oxygen-rnaseq/SOURCES.md). The ratios here and the estimates from Cuffdiff and DESeq2 can differ.
