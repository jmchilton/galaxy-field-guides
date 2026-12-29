---
title: "Does copper change MtnA expression in fly heads? With Orbit"
tease: "Let Galaxy's agent Orbit take eight fly samples from raw reads to gene counts. You decide which sequencing runs count as samples, what belongs together, and what the counts of one gene show."
draft: true
---

Does copper in the food change how much *MtnA* RNA there is in the heads of fruit flies? [Everman and Macdonald](https://pmc.ncbi.nlm.nih.gov/articles/PMC11021028/) studied 96 strains of *Drosophila melanogaster*. Adult females spent eight hours on food prepared with water (control) or with 50 mM copper sulfate. You'll use four of the strains. For each strain and condition, the researchers pooled the heads of flies from three vials into one sample.

A colleague finds 16 sequencing runs for these samples. How many comparisons between copper and control do they give you? The answer isn't 16, and it isn't 8.

This page asks the same questions as the guide [Does copper change MtnA expression in fly heads?](/guides/fly-copper-rnaseq/), with the same files, workflow and settings. There you work in Galaxy yourself. Here you tell Orbit what to do, and it works in Galaxy for you. Which runs you compare, what belongs together and what the counts show is still your decision. So this page often asks you to stop and think before you send the next message.

## 1. Get ready

- Set up Orbit, if you haven't used it yet: [Do a guide with Orbit](/orbit/).
- Make a new, empty folder on your computer. You don't need to download anything into it. Galaxy gets the reads from the archive itself.
- Your Galaxy server needs an index of the fly genome GCF_000001215.4 for the tool RNA STAR. We tested this page on our own server. [usegalaxy.org](https://usegalaxy.org) lists the index and the tools, but we haven't run it there.
- Allow about 4 GB in your Galaxy account.
- Open Orbit in your folder. It greets you and then waits for a message.

Send the messages on this page one at a time, and wait for the answer before you go on. Orbit words its answers differently each time, but the numbers have to be the ones on this page. Yours may show more decimals.

## 2. Find out which runs are separate samples

The [European Nucleotide Archive](https://www.ebi.ac.uk/ena/browser/view/PRJNA993605) gives each sequencing run a number that starts with `SRR`. The **BioSample** accession, which starts with `SAMN`, stands for the material that was sequenced. Here that is one pool of heads. The researchers prepared one library from each pool.

These are the runs of heads of strain 22318. In the names, `NA` stands for control and `Cu` for copper.

| Run | BioSample | Name of the library |
|---|---|---|
| SRR25242302 | SAMN36404420 | HS_22318_NA_S56_MO |
| SRR25242303 | SAMN36404419 | HS_22318_Cu_S93_MO |
| SRR25242457 | SAMN36404420 | HS_22318_NA_S56_HO |
| SRR25242458 | SAMN36404419 | HS_22318_Cu_S93_HO |

> **Question:** How many samples of flies are behind these four runs? How often can you compare copper with control in this strain? What would go wrong if you gave the four runs to a statistical test as four samples? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> There are two samples, because each BioSample is there twice. So you can compare copper with control once.
>
> The second run of a library reads more fragments from the same heads. It doesn't tell you how other flies of this strain would differ. A test that takes the two runs for two samples sees that they agree, and trusts the result too much.
>
> </details>

The other three strains are 22325, 22273 and 22255. Their libraries were sequenced twice as well. `MO` and `HO` stand for a medium and a high output of the sequencer. The authors of the study put the two runs of a library together. This page uses only the `MO` run of each library, because its files are smaller.

> **Question:** You take the `MO` runs of the four strains, SRR25242300 to SRR25242307. Open the [archive's list of these eight runs](https://www.ebi.ac.uk/ena/portal/api/search?result=read_run&includeAccessions=SRR25242300,SRR25242301,SRR25242302,SRR25242303,SRR25242304,SRR25242305,SRR25242306,SRR25242307&fields=run_accession,sample_accession,library_name&format=tsv), with their BioSamples and names. Its order can differ. Make a table with a row for each run: its strain, `control` or `copper`, and a number from 1 to 4 for the strain. How many samples do you have, and how many comparisons between copper and control?
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> You have eight samples and four comparisons, one in each strain. The table is in the message. If you numbered the strains in another order, use the numbers of the message, so that you can compare with this page.
>
> ```orbit
> samples
> ```
>
> </details>

Orbit reads the archive's records and the workflow, and changes nothing in Galaxy. Compare its first table with yours. All eight BioSamples have to differ, and the strain and the treatment have to be those of your table. The names of the libraries are only names. The record of the BioSample says what the sample is. If the archive doesn't answer, Orbit may take the records from the American archive, NCBI. They have the same accessions.

The second table should have sixteen files with 379,468,409 bytes together. Orbit also explains the settings of the workflow. You choose them in section 5.

## 3. Bring the reads into Galaxy

The sequencer read both ends of each piece of RNA. So each run has two files: one ends in `_1` and one in `_2`. The next message asks for the sixteen files and for the gene annotation, which gives the positions and names of the genes. It names `tools/fetch`, the part of Galaxy that takes in files. Orbit may ask you before it runs a command on your computer. Read the command, and say no if it does something you didn't ask for.

Downloads from this archive often stop partway. A file that was cut short would look like a library with fewer reads. So the message asks Galaxy to compare each file with its checksum, which is a fingerprint of the complete file.

```orbit
import
```

Compare the sizes in Orbit's table with these, which are in bytes:

| Run | File `_1` | File `_2` |
|---|---:|---:|
| SRR25242300 | 19,663,297 | 19,794,592 |
| SRR25242301 | 25,404,929 | 25,572,400 |
| SRR25242302 | 24,912,288 | 25,069,232 |
| SRR25242303 | 22,548,816 | 22,676,911 |
| SRR25242304 | 19,148,893 | 19,273,582 |
| SRR25242305 | 25,713,977 | 25,853,310 |
| SRR25242306 | 27,163,776 | 27,311,672 |
| SRR25242307 | 24,595,528 | 24,765,206 |

The annotation `fly.gtf` has to have 90,825,251 bytes. The import took five to six minutes in our runs. If you see in Galaxy that all items are green, and Orbit is silent, send "Galaxy has finished. Go on with what I asked you."

> **Likely mistake:** Some files are red in Galaxy, with a message such as "Failed to fetch url" or "IncompleteRead". The archive refused the connection, or stopped before the file was complete. In our three runs this happened to two, five and eight of the sixteen files.
>
> **Recovery:** Orbit should delete these files and import them again by itself. In our runs, all sixteen were there after three tries at most. If Orbit gives up, wait half an hour and send "Import the files that are missing again, as before." Go on only when all sixteen have the sizes in the table.

> **Likely mistake:** `fly.gtf` has 5,139,617 bytes, and Galaxy shows it in green. Then it is still compressed, and the tools can't read it.
>
> **Recovery:** Tell Orbit to delete it and to import it again with `auto_decompress` set to true. If the file has 90,825,251 bytes and Galaxy still warns that it doesn't look like a gtf file, you can go on. We saw this warning with the right file too.

## 4. Keep two kinds of pairs apart

A sample sheet is a set of files in Galaxy with a small table attached: one row for each sample, with columns that describe it. In this workflow, the columns are `Condition`, `Replicate`, `Batch_1`, `Batch_2` and `Batch_3`. A batch column takes anything that several samples have in common.

> **Question:** Two kinds of things form a pair in your data. What are they? Which kind belongs in one row of the sheet, and how does the sheet show the other kind?
>
> Then suppose that somebody puts the `_1` file of SRR25242300 beside the `_2` file of SRR25242301. Both come from strain 22325. Why would that matter? Write your answers down before you go on.
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> - **Two files of one run** hold the two ends of the same pieces of RNA. They belong in one row. Galaxy calls them `forward` and `reverse`.
> - **Two samples of one strain**, control and copper, are what you compare. They need two rows. What they share is the strain, so both rows get the same strain in `Batch_1`.
>
> The two files of the mix-up come from two pools of flies, one with copper and one without. The software would treat reads that have nothing to do with each other as the two ends of one piece. And the row can have only one condition, which would be wrong for one of its files.
>
> ```orbit
> sheet
> ```
>
> </details>

Check each row of Orbit's table. The name of the row has to be in the names of both files, with `_1` as forward and `_2` as reverse. Then compare the condition, the number and the strain with your own table. Each strain has to be there twice, once with `control` and once with `copper`. Galaxy doesn't know what the flies ate, so it can't find a wrong label.

## 5. Set the comparison and run

The workflow trims the reads with fastp and maps them to the genome with STAR. Then featureCounts counts the fragments that belong to each gene, and DESeq2 compares the counts. A fragment is the piece of RNA that a pair of reads comes from.

For DESeq2 you choose two settings. The **design formula** starts with `~` and names the columns of your sheet that explain the differences between the samples, with a `+` between them. The last one is what you compare. Names before it are other reasons for a difference. The **reference level** is the condition you compare against.

> **Question:** Strains can differ in how much *MtnA* RNA they usually have. You want to let each strain start from its own level, and to estimate one effect of copper. What is your formula? And which reference level do you need, if a positive change should mean more RNA under copper? Write both down.
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> The formula is `~ Batch_1 + Condition`. `Batch_1` holds the strain, and `Condition` comes last because you compare copper with control. The reference is `control`.
>
> You may have thought of `Replicate`, because it numbers the strains too. Use `Batch_1`, as we did, so that you can compare your results with this page.
>
> ```orbit
> run
> ```
>
> </details>

The other settings follow from these data:

- **GCF_000001215.4** is the version of the fly genome that fits the annotation. Another index of the fly genome, `dm6`, has other names for the chromosomes. With that one, the reads would find their place, and the counter could fail to find the genes.
- **stranded - reverse** comes from [the way the libraries were made](https://www.ebi.ac.uk/ena/browser/view/SRX20988696). The first read of a pair comes from the strand opposite the RNA.
- The three outputs that are switched off aren't needed for this question.

Orbit doesn't start the workflow yet. It shows the settings and an ID that starts with `prop-`, and asks you to type `/approve` and this ID. Do so. Orbit then shows a table with the exact run, and asks whether you approve it.

**Compare this table with your message before you say yes.** It may name the inputs only by their IDs and the settings by numbers. The table in Orbit's answer just before it has the names. These values have to be there: `GCF_000001215.4`, `stranded - reverse`, the formula and the reference from the solution above, 0.05 and 1, true for featureCounts, and false for the three outputs. If one is wrong or missing, say no, and tell Orbit what to change.

The workflow took about 17 minutes on our server, and can take much longer on a busy one. If Orbit is silent after all jobs have finished, tell it so, as in section 3. At the end, Orbit should count 212 jobs. Galaxy skips 74 of them, because they belong to the outputs that you switched off. None should fail.

> **Likely mistake:** Some jobs fail with "Unspecified genome build". A table of genes can appear all the same.
>
> **Recovery:** Stop. Ask the people who run your server to check that the results of STAR carry the build GCF_000001215.4.

## 6. Check the samples and the libraries

Before you read a gene, look at what went into the comparison.

```orbit
quality
```

Compare the first table with your own, row by row. These are the labels that DESeq2 used. The columns `Batch_2` and `Batch_3` are empty.

The second table follows the fragments of each library:

- `star-total_reads` counts the pairs of reads that went into STAR, in millions.
- `star-uniquely_mapped_percent` is the share of them with exactly one place in the genome.
- `featurecounts-Assigned` counts the fragments given to a gene, in millions. For SRR25242300, 0.760309 means 760,309 fragments.

> **Question:** Which library has the lowest share with one place in the genome, and how far is it from the others? Divide the assigned fragments of SRR25242300 and of SRR25242303 by their pairs. Is there a library that you would look into before you go on?
>
> Then suppose that all eight libraries had mapped as well as here, but almost no fragments had been given to a gene. Which two settings or files would you check?
>
> <details>
> <summary>Solution</summary>
>
> SRR25242303 has the lowest share, 92.24%. The others lie between 93.29% and 95.65%. Of its pairs, 87.7% were given to a gene, and 91.5% for SRR25242300. That is a small difference, and no library falls far behind.
>
> Good mapping with almost no assigned fragments points to the annotation or to the strand setting. The annotation may use other names for the chromosomes than the genome. Or the counter looks for the fragments on the wrong strand.
>
> </details>

These numbers can't show whether two labels were swapped. They don't know what the flies ate.

## 7. Read the change of MtnA

DESeq2 gives each gene a log2 fold change. 1 is twice as much, 2 is four times as much, and a negative number is less. `StdErr`, the standard error, says how uncertain this estimate is. `P-adj`, the adjusted P value, says how surprising the data would be if the gene didn't change at all, corrected because thousands of genes were tested.

The normalized counts are the counts of a gene in each sample, corrected for how deeply it was sequenced and for its mix of RNA.

```orbit
mtna
```

You should see a log2 fold change of about 2.98, a standard error of 0.162 and an adjusted P value of about 3.48 × 10<sup>-72</sup>. Look at both tables in Galaxy too, because Orbit can make a mistake while it copies a number. Sign in to Galaxy in your browser with the same account, and open Orbit's links. In Annotated DESeq2 results table, *MtnA* is the first gene. In DESeq2 Normalized Counts it is about 3,600 lines down. Scroll until you reach it, or download the table and search for it in a text editor.

> **Question:** The log2 fold change is one number for all four strains. Match the eight counts with your table from section 2. Which condition has more *MtnA* RNA in each strain? Now cover the strain with the largest count. Does the pattern still hold? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> | Strain | Control | Copper | Copper divided by control |
> |---|---:|---:|---:|
> | 22325 | 98.2 | 611.5 | 6.2 |
> | 22318 | 125.8 | 1,363.4 | 10.8 |
> | 22273 | 214.5 | 2,054.1 | 9.6 |
> | 22255 | 119.9 | 706.1 | 5.9 |
>
> The count is higher under copper in every strain. The largest count is that of strain 22273. The other three show the same direction without it.
>
> The sign of the log2 fold change agrees, because the reference is `control`. 2<sup>2.98</sup> is about 7.9, so the model estimates about 7.9 times as much RNA under copper. That is one common estimate. The ratios of the strains go from 5.9 to 10.8.
>
> </details>

```orbit
explain
```

Compare Orbit's table and its answers with the solution above.

## What you can and can't conclude

> **Question:** All four strains agree. Does that show that every fly responds to copper in this way? And suppose that a gene is missing from the workflow's list of significant genes. Does that show that copper leaves it alone? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> No, twice. You have four of 96 strains, and each sample is a pool of heads. So you don't see single flies, and other strains may respond differently.
>
> A gene gets on the list if its adjusted P value is below 0.05 and its log2 fold change is above 1 or below -1. A gene can miss it because it changes less than twofold, or because the data are too few to be sure. Its row in the full table has the estimate.
>
> </details>

```orbit
limits
```

Orbit writes its section into `notebook.md`, a file in your folder. Read it as you would read a colleague's draft, and correct it. It should agree with these points:

- **In the heads of these four strains, *MtnA* RNA was more abundant after eight hours on food with copper.** The estimate is about 7.9 times as much, from four comparisons.
- **The model estimates one common change.** It doesn't show that every strain or every fly responds equally.
- **The counts don't show how copper raises the amount of this RNA.** Cells may make it faster or break it down more slowly.
- **They say nothing about another tissue.** The study also looked at guts, and we didn't.
- **A gene that is missing from the short list may still change.**

The authors report the same direction, in Figure 1 of their paper. That isn't a second experiment, because your samples are some of theirs. The guide has [the full list of limits](/guides/fly-copper-rnaseq/#what-you-can-and-cant-conclude).

## Use your own data

Go through [Use your own data](/guides/fly-copper-rnaseq/#use-your-own-data) in the guide first. It says what to check about the samples, the adapters, the genome, the strand and the design before you run anything.

Then keep the order of this page: find out which runs come from the same sample, check the files and the pairs, choose the formula from the way the experiment was done, check the libraries, and only then read a gene. What Orbit reads goes to the company that runs its language model. Don't use it for data that mustn't leave your institution, such as data from patients.

> **Your turn:** A colleague wants to add the run [SRR25242454](https://www.ebi.ac.uk/ena/browser/view/SRR25242454) as a fifth control. Open its [record in the archive](https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR25242454&result=read_run&fields=run_accession,sample_accession,library_name), and compare the `sample_accession` with the BioSamples in Orbit's first table. Write a short reply: does the run belong in the comparison, how many independent comparisons do you have, and in which direction does *MtnA* change? Then send the message and compare.
>
> ```orbit
> colleague
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **The sample:** SRR25242454 has the BioSample SAMN36404422, the same as SRR25242300. It is the second run of the same control library, from strain 22325.
> - **The comparison:** don't add it as a fifth control. It would count the same flies twice. You could put its reads together with those of SRR25242300, as the authors did, but that gives a deeper sample and not another one.
> - **How many:** you still have four independent comparisons, one in each strain.
> - **The direction:** the normalized count of *MtnA* is higher under copper in all four.
>
> </details>
