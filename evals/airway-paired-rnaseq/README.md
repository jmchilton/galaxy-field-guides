# Check the airway counts and matched design

## Prepare the files

From the repository root, run this with [uv](https://docs.astral.sh/uv/).

```sh
uv run --python 3.12 evals/airway-paired-rnaseq/independent_check.py --prepare
```

Allow 1 GB for the downloads and exports, plus space for Python and its packages. The script downloads two archives into `test-data/sources/` beside the script, checks both SHA-256 digests and writes the files for `airway-tests.yml` in the ignored `test-data/` folder. Omit `--prepare` to verify existing files. To use another folder for the independent calculation, add `--data DIRECTORY`.

- The eight tables come from Michael Love's [Bioconductor airway 1.34.0](https://bioconductor.org/packages/3.24/data/experiment/src/contrib/airway_1.34.0.tar.gz) package (LGPL). Each table contains one unmodified column of the full count matrix, with gene IDs and a header. The script compares the sample metadata in the R object with the package's sample table and the [archive records](../../planning/guides/airway-paired-rnaseq/runs.tsv) for [Himes et al. (2014)](https://doi.org/10.1371/journal.pone.0099625). It checks the [size and digest of each export](../../planning/guides/airway-paired-rnaseq/counts.tsv).
- The script decompresses [Ensembl GRCh37 release 75](https://ftp.ensembl.org/pub/release-75/gtf/homo_sapiens/Homo_sapiens.GRCh37.75.gtf.gz) to `Homo_sapiens.GRCh37.75.gtf` and checks the exon gene IDs against the matrix. All 63,677 IDs match. This checks the key used to add gene names. It cannot tell us whether the exon boundaries used to count reads were identical. See the [Ensembl terms](https://www.ensembl.org/info/about/legal/disclaimer.html).

## Check the four comparisons without DESeq2

For each of the 18,870 genes with positive counts in every sample, subtract its mean log count from each sample's log count. Within each sample, take the median of these differences and exponentiate it to get the size factor. Divide each count by its sample's factor. This implements [median-of-ratios normalization](https://doi.org/10.1186/gb-2010-11-10-r106).

| Cell line | Untreated | Dexamethasone | Treated / untreated |
| --------- | --------: | ------------: | ------------------: |
| N61311    |  761.9809 |     6431.8389 |              8.4409 |
| N052611   |  989.4139 |     6284.5697 |              6.3518 |
| N080611   |  753.1813 |     2689.7083 |              3.5711 |
| N061011   |  781.9469 |     5963.9132 |              7.6270 |

These are normalized counts of CRISPLD2 (`ENSG00000103196`) and their ratios. The counts rose in all four pairs. The ratios alone give no estimate of statistical significance.

## Check the fits outside Galaxy

`fit.R` calls DESeq2 directly. It reads the verified exports and sets cell line and condition as factors. To run it with the same DESeq2 package as the workflow, use Docker after preparing the inputs.

```sh
docker run --rm --network none --cpus 1 \
  -v "$PWD/evals/airway-paired-rnaseq/fit.R:/fit.R:ro" \
  -v "$PWD/planning/guides/airway-paired-rnaseq/counts.tsv:/counts.tsv:ro" \
  -v "$(realpath evals/airway-paired-rnaseq/test-data):/data:ro" \
  quay.io/biocontainers/mulled-v2-7659558cb19fdc912d0cd19e19bf435130b46160:87a8bb04f733cb6f18f6b98efe33ef26ee46e137-0 \
  Rscript /fit.R /counts.tsv /data
```

The script estimates dexamethasone versus untreated twice, with and without the cell line in the model. It then changes the four line labels from 1, 2, 3, 4 to 3, 1, 4, 2 and repeats the matched analysis. The labels identify groups, so the treatment estimates, standard errors and adjusted P values should stay the same. The script compares these across genes. It also checks that omitting the line preserves the size factors.

DESeq2 1.40.2 gave the following results outside Galaxy. The last column counts genes with adjusted P below 0.05 and absolute log2 fold change above 1.

| Design                  | CRISPLD2 log2 fold change | Standard error |  Adjusted P | Genes passing both cutoffs |
| ----------------------- | ------------------------: | -------------: | ----------: | -------------------------: |
| Matched                 |                  2.631267 |       0.179650 | 4.72485e-46 |                      1,011 |
| Ignoring cell line      |                  2.700546 |       0.261066 | 2.23041e-22 |                        877 |
| Matched with new labels |                  2.631267 |       0.179650 | 4.72485e-46 |                      1,011 |

The comparison across genes passed. The estimates refer to the same treatment contrast in each fit. The choice of model follows from how the cultures were paired, regardless of how many genes pass the cutoffs.

## Test the workflow in Galaxy

Use `pnpm test:workflow airway-paired-rnaseq` with the [local server](../../docs/GALAXY_SERVER.md) after preparing the default inputs. The three cases check the exported sample sheet, all eight normalized counts in **Sample check** and the annotated CRISPLD2 row, including its model-specific effect, standard error and adjusted P.

The [version 4 workflow](../../content/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga) uses DESeq2 wrapper 2.11.40.8+galaxy7. In sample sheet mode with a custom formula, [the wrapper](https://github.com/galaxyproject/tools-iuc/blob/68b3bb8f771cc9b8c8640d1a57eda34f847d524e/tools/deseq2/deseq2.R#L565-L595) converts the levels of each variable into an R factor, including numeric cell line labels. The last term supplies the comparison.
