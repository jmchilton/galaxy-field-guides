# Check the fly reads and MtnA independently of Galaxy

From the repository root, run this with Python 3.11 or later. It uses only the standard library.

```sh
python3 evals/fly-copper-rnaseq/independent_check.py --prepare
```

The script downloads 16 ENA FASTQs from [runs.tsv](../../planning/guides/fly-copper-rnaseq/runs.tsv) and the two UCSC archives for [GCF_000001215.4](../../planning/guides/fly-copper-rnaseq/SOURCES.md). Allow about 525 MB for the compressed files and the extracted annotation. It stages the reads and `fly.gtf` in the ignored `test-data/` folder used by `reads-tests.yml`. The Galaxy server needs a STAR index for that same FASTA.

- Rerun with `--prepare` after an interrupted transfer. The script requests the remaining bytes of each partial file and restarts the transfer if the server ignores the range. It checks sizes and MD5s before accepting a file. Investigate a mismatch before moving the affected file aside.
- Omit `--prepare` to check the staged files offline. If the UCSC archives are stored separately, pass `--references DIRECTORY` in either mode.

## What the numbers mean

The script compares mate identifiers in order and checks the number of pairs against each run. It counts R1 reads whose first 31 bases match the forward genomic strand in either shared MtnA exon on NT_033777.3. MtnA lies on the reverse strand and these libraries are reverse stranded. Each read contributes at most one match.

For the 8,023,090 pairs in the manifest, the matches per million R1 reads were higher under copper in each strain.

| Strain | Control | Copper |
| ------ | ------: | -----: |
| 22325  |    34.9 |  237.7 |
| 22318  |    39.7 |  401.9 |
| 22273  |    51.7 |  658.1 |
| 22255  |    51.2 |  251.4 |

This screen skips prefixes that span a splice junction. It does not test whether a match occurs elsewhere in the genome, adjust for library composition or estimate significance.

Every base in these ENA files has the quality character `?` (Phred 30). A flat quality plot tells you how the scores are stored here. It cannot show how sequencing quality varied across the original reads.
