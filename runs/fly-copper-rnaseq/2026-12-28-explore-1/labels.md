# From the archive to a paired sheet

## BRC Analytics

Custom Analysis → Configure Inputs → Related Tracks → Continue → None selected. Sequencing Data → ENA → Enter Accession(s) → Select initial filtering → Run, experiment, sample, or study accessions → Continue. Select Sequencing Runs showed 8 matching runs of 8. The columns include Run Accession, Fastq FTP and Sample Accession. The checkbox to the left of Run Accession changed Add 0 Sequencing Runs to Add 8 Sequencing Runs. After adding, the screen showed 8 Collections Selected and Paired-End Sequencing Data. Stop before Launch In Galaxy.

## Galaxy 26.2

- History pencil (Edit) → Name → Save.
- Workflows → Import → Upload file → choose the downloaded rnaseq-pe-de.ga → Import. The card says RNA-Seq Analysis: Paired-End Reads to Differential Expression (imported from uploaded file). Run workflow opens the form.
- GTF file of annotation → Upload → Browse Files → Start. Wait for fly.gtf. The file was already decompressed.
- Upload → Upload from Computer → Browse Files → Create a collection from these files → Collection Name → Collection Type → List of Pairs. Look under Pairing Preview for Forward and Reverse. With 15 files the message was “Last file will be skipped (odd number of files)”. Add More Files restored the missing final reverse read. Start → Upload Progress → Collection created. The history said “a list with 8 fastqsanger.gz pairs”.
- Run workflow → Sample sheet of paired-end reads → Create → An Existing Collection → Next → Eight fly libraries. Check Identifier (Unique Name). Double-click the first Condition cell, type the condition, Tab to Replicate, type a number, Tab to Batch_1, type the strain with S and press Enter. Repeat in each row. Leave Batch_2 and Batch_3 alone. Collection Name → Fly design → Build → Sample sheet collection successfully created!
- Reference genome → Drosophila melanogaster (GCF_000001215.4). Strandedness → stranded - reverse. Replace DESeq2 design formula with `~ Batch_1 + Condition`. Enter control in Reference level. Leave Target level and Model coefficient blank. Adjusted p-value threshold 0.05 and log2 fold change threshold 1.0. No Forward adapter or Reverse adapter.
- Use featureCounts for generating count tables starts off. Focus the switch and press Space to turn it on. Leave Generate additional QC reports, Compute StringTie FPKM and Compute Cufflinks FPKM off.
- Run Workflow → Invoked Workflow. Tabs include Overview, Steps, Inputs, Outputs, Report, Export and Metrics. Inputs shows true for featureCounts.
- Report → Runtime Report → Samples, Quality control, Differential expression, Significantly differentially expressed genes, Volcano plot, Heatmap of the significantly differentially expressed genes, More results, About this run.
- History eye (View) on MultiQC stats → Preview. Check the row with Sample and featurecounts-Assigned. The values in that column are in millions. View on Annotated DESeq2 results table → Preview. GeneID, Base mean, log2(FC), StdErr, Wald-Stats, P-value, P-adj and genomic annotation. In the history click the name DESeq2 Normalized Counts → Download (size). The downloaded tabular file starts with a blank cell and eight SRR identifiers. Search the complete file for MtnA in a text editor.
- Return via Workflow Invocations → the RNA-Seq Analysis entry → Report. Opening the side panel again closes it.

On 28 December 2026 the [US server STAR options](https://usegalaxy.org/api/tools/toolshed.g2.bx.psu.edu/repos/iuc/rgrnastar/rna_star/2.7.11b+galaxy1?io_details=true) showed the longer name used in step 3.1. The pilot used the same assembly code with a shorter label.
