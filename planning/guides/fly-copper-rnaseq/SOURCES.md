# Fly heads and copper

Checked 2026-12-28. See the [Galaxy pilot](../../../runs/fly-copper-rnaseq/2026-12-28-explore-1/findings.md) for the local test.

## What the guide adds

Searched the GTN, Hub, Galaxy documentation and Help for RNA-seq, paired sample sheets and technical replicates. The [GTN reference tutorial](https://training.galaxyproject.org/topics/transcriptomics/tutorials/ref-based/tutorial.html) covers fly RNA-seq and the [Hub reanalysis](https://galaxyproject.org/news/2026-06-09-llm-agents-reanalyze-rnaseq/) uses BRC references and separate IWC workflows. [Galaxy 26.1 collection semantics](https://docs.galaxyproject.org/en/release_26.1/dev/collection_semantics.html) explains nested pairs. [A Help question](https://help.galaxyproject.org/t/paired-end-rna-seq-with-biological-replicates/7434) shows the problem of replicate levels. I found no worked example that distinguishes mates, resequencing and strain matching inside a single paired sample sheet. The existing yeast guide starts from counts.

## Study and reads

Read the sequencing, analysis and results sections of [Everman and Macdonald, G3, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/). They combined two runs of one head pool, used variant-aware HISAT2 with fly release 6.33 and modelled several factors with limma. Figure 1 reports higher MtnA expression under copper in both tissues. This subset asks a narrower question with a different reference annotation and statistical model.

[ENA run report](https://www.ebi.ac.uk/ena/portal/api/filereport?accession=PRJNA993605&result=read_run&fields=run_accession,sample_accession,library_name,library_layout,base_count,read_count,fastq_ftp,fastq_bytes,fastq_md5) and [runs.tsv](runs.tsv) give the accession mapping, URLs, sizes and MD5s in mate order. Confirmed strain, treatment and tissue in all eight BioSamples [SAMN36404415](https://www.ebi.ac.uk/ena/browser/view/SAMN36404415) through [SAMN36404422](https://www.ebi.ac.uk/ena/browser/view/SAMN36404422). Selected the eight consecutive `_MO` libraries before examining expression. Each has a second run on the same BioSample. [SRX20988696](https://www.ebi.ac.uk/ena/browser/view/SRX20988696) specifies TruSeq Stranded mRNA. The paper says paired 37 bp. ENA records 76 bases per pair for these runs and the R1 files checked below contain 38-base reads.

Sixteen compressed FASTQs total 379,468,409 bytes. Downloaded all sixteen, checked sizes and MD5s against ENA, and compared the first identifier on every R1 and R2 record in order. All 8,023,090 pairs matched across the eight runs. Including the two reference files below brings the total to 431,413,757 compressed bytes. These are [public INSDC records](https://www.insdc.org/about-insdc/). No separate Creative Commons license for raw reads was identified. Link directly to the archive and credit the authors.

## BRC Analytics and reference

Checked [Custom Analysis](https://brc-analytics.org/data/assemblies/GCF_000001215_4/analyze/custom) in Chromium, BRC v0.37.0-784b9b2. Continue past related tracks. Under ENA select Enter Accession(s), paste the following and continue.

```text
SRR25242300, SRR25242301, SRR25242302, SRR25242303, SRR25242304, SRR25242305, SRR25242306, SRR25242307
```

Saw “8 matching runs of 8” with paired file links. Stopped before launching. The [assembly record](https://brc-analytics.org/data/assemblies/GCF_000001215_4) links both files below. Downloaded them, verified [UCSC MD5s](https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/md5sum.txt) and checked every GTF contig occurs in the FASTA. See [UCSC use terms](https://www.genome.ucsc.edu/license/).

| File                                                                                                                                              | Compressed bytes | MD5                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------: | ---------------------------------- |
| [FASTA](https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/GCF_000001215.4.fa.gz)                                               |       46,805,731 | `c3226c7ab0057297fa9f42d5a3b952f8` |
| [RefSeq GTF](https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz) |        5,139,617 | `dcc1569a007289b361e28fe3d8253eee` |

This GTF has `MtnA` as both `gene_id` and `gene_name` on `NT_033777.3`. The UCSC `dm6` index uses different sequence names. Even the [NCBI GTF for this assembly](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/215/GCF_000001215.4_Release_6_plus_ISO1_MT/GCF_000001215.4_Release_6_plus_ISO1_MT_genomic.gtf.gz) uses a different ID for this gene, `Dmel_CG9470` (FBgn0002868).

## Independent check

Counted MD5-verified R1 reads whose first 31 bases match exactly anywhere on the forward genomic strand of either shared MtnA exon (1-based inclusive 9783778–9783959 and 9784224–9784370). MtnA is on the reverse strand. Matches per million R1 reads rose from control to copper in all four comparisons. Strain 22325 gave 34.9 to 237.7, 22318 gave 39.7 to 401.9, 22273 gave 51.7 to 658.1 and 22255 gave 51.2 to 251.4. This screen skips splice junctions and does not verify mapping uniqueness, account for library composition or estimate significance.

## Workflow

Read [IWC #1584 at 458316e](https://github.com/mvdbeek/iwc/tree/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de) and inspected the [draft file](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga). Galaxy 26.1+ resolves linked rnaseq-pe v1.8. The embedded differential expression step requests DESeq2 2.11.40.8+galaxy7 and deg_annotate 1.1.0+galaxy1 with exon features. [Server checks](../../rnaseq-options.md) cover availability. The pilot resolved annotation, strand, runtime and model results locally. It did not launch against a public server.
