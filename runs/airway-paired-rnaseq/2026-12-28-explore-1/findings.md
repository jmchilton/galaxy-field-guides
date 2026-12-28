# Paired airway samples

## Inputs and independent checks

The [source audit](../../../planning/guides/airway-paired-rnaseq/SOURCES.md) maps the same eight airway cultures to the cell lines and treatments in Focaloop E08. The data here are count tables from Bioconductor airway 1.34.0, not Focaloop pipeline results. The reader archive contains the eight complete integer count columns in editable text, source information and the package license. We extracted this archive for the browser test. SHA-256 digests and raw counts are in [counts.tsv](../../../planning/guides/airway-paired-rnaseq/counts.tsv). All 63,677 unique gene IDs match the exon gene IDs in the Ensembl GRCh37.75 GTF.

The browser preserved the .gz filename and warned about its type. Reading the uploaded dataset back through Galaxy yielded 847,928,511 bytes and SHA-256 `84a3e413718ccfb793943a5c62b794042b51fc617808665518486b6a944156a4`, identical to the verified decompressed annotation. The filename alone cannot settle this.

The [independent script](../../../evals/airway-paired-rnaseq/README.md) used the 18,870 genes with positive counts in all eight samples to calculate median-of-ratios size factors. CRISPLD2 normalized dexamethasone to untreated ratios were 8.44, 6.35, 3.57 and 7.63 in line-code order. A separate R fit with DESeq2 1.40.2 and explicit factors matched the Galaxy model estimates. This verifies the encoding of the model using the same statistical package. The count ratios were calculated independently in Python.

The installed DESeq2 +galaxy7 wrapper enables sample sheet mode and passes the formula. In deseq2.R the formula variables become factors, numeric labels become characters and the last factor determines the primary comparison. Codes 1–4 are categorical. The workflow uses the earlier count-table revision recorded in depends.yml.

## The two fits

Planemo passed all three cases with version 4 of the count-table workflow. With the original sample order, the matched and relabeled fits gave log2 fold change 2.63126715, standard error 0.17965023 and adjusted P 4.72485 × 10⁻⁴⁶ for ENSG00000103196. Ignoring line gave 2.70054645, 0.26106554 and 2.23041 × 10⁻²². The tests substitute 3, 1, 4, 2 for the four codes without changing which two cultures go together.

In a new browser account, the upload created a list in descending order despite selection in ascending order. The labels ended in .tabular. Editing required checking every identifier and using a double click before each Condition, Tab to the line code and Enter to finish. No complete keyboard-only route was tested. We retained the same sheet and annotation in the two invocations. Changing the order of the input rows changed the last few digits of some estimates. For example, the matched adjusted P was 4.72484 × 10⁻⁴⁶ in the browser run. Match by accession, allow for numerical precision and compare the same gene. The normalized-count columns also changed order across models. The matrix values by accession stayed fixed.

Both browser reports finished with 14 of 14 steps scheduled and 24 of 24 jobs complete. The first workflow took 249 seconds and the second 241 seconds, including local queue time. The two history downloads had 63,678 lines each including the header. Under Settings the reference was untreated and the check gene was ENSG00000103196 both times. Both reports associated each treated culture with a higher normalized CRISPLD2 count than the untreated culture from the same line. The rounded log2 estimates were +2.63 and +2.70 respectively. Standard errors were 0.180 and 0.261. The latter is about 45% higher. This comparison concerns the precision of a prespecified estimate. Counting the genes crossing two thresholds cannot determine which design was appropriate.

The last question uses a deliberately crossed pair of line codes. Correct it using provenance. A third fit of the same corrected sheet would repeat the first result, so the reader only runs the two distinct models. No clinical benefit can be inferred from these four lines.
