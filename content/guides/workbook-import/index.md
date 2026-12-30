---
guide_id: workbook-import
title: "From a lab spreadsheet to organized data: checking seven phage libraries"
tease: Turn a spreadsheet of links into named, paired, and grouped sequencing data in Galaxy, then find the one library that doesn't look like a single phage.
date: 2026-12-26
draft: true
guide_type: tutorial
topic: galaxy-interface
tags: [collections, upload, phage, quality-control]
subsites: [global]
level: Introductory
time_estimation: 1H
questions:
  - How do I get many sequencing files into Galaxy from a spreadsheet?
  - How do I keep sample names, read pairs, and groups together?
  - Do libraries with the same label look alike, and does any library look like more than one phage?
objectives:
  - Give a spreadsheet the headers that Galaxy needs to import its files
  - Import paired reads as a collection grouped by phage
  - Find mistakes in a spreadsheet before Galaxy imports it
  - Compare GC content across libraries and recognize one that may be a mixture
key_points:
  - Galaxy uses the headers of a spreadsheet to decide what each column means
  - Count the rows before you import, because Galaxy can leave files out without saying so
  - A collection keeps sample names, read pairs, and groups attached to the files
  - An average can hide a mixture, so look at the distribution
requirements:
  - type: none
    title: An account on a Galaxy server
  - type: none
    title: A spreadsheet program that can save .xlsx files, such as Excel or LibreOffice
  - type: none
    title: A mouse or a touch screen for one choice each in steps 2.3 and 2.4
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training:
  - type: internal
    topic_name: sequence-analysis
    tutorials: [quality-control, quality-contamination-control]
  - type: internal
    topic_name: galaxy-interface
    tutorials: [collections, upload-rules]
edam_ontology: [topic_3077, topic_3168, topic_0781]
contributions: {}
maintainers: []
---

*Vibrio coralliilyticus* is a bacterium that causes disease in corals. Researchers in Japan isolated viruses that infect it—called phages—from Okinawa seawater and [described three](https://doi.org/10.1016/j.margen.2017.06.005): RYC, CKB-S1, and CKB-S2. They sequenced the phages as seven small libraries and deposited the data in a public archive.

Suppose this dataset reaches you as a spreadsheet with seven rows and 14 links. Before assembling a genome from each library, you want to answer two questions: do libraries with the same label look alike, and does any library look like more than one phage?

In this guide, you will import the files into Galaxy without using the command line, check all seven libraries at once, and look more closely at the ones that don't fit. Galaxy fetches the files directly from public links that need no password. For files on your computer or behind a login, see [Use your own data](#use-your-own-data).

## 1. Meet the samples

A sequencing library is a set of short DNA fragments prepared from one sample. Because the sequencer read each fragment from both ends, every library has two files: **forward** reads and **reverse** reads. Galaxy needs to know which two files belong together, because downstream tools use both ends of each fragment.

1. <a id="s1.1"></a>Download [phage_lab_sheet.xlsx](files/phage_lab_sheet.xlsx) and open it in your spreadsheet program.

   > **Expected result:** The sheet has one row of headers and seven rows of libraries. Five rows have the phage RYC, one has CKB-S1 and one has CKB-S2.

   Each row has links to the forward and the reverse reads. The files are on Zenodo, a public archive. Galaxy will fetch them, so don't download them yourself.

2. <a id="s1.2"></a>Sign in to a server with Galaxy 26.2 or later, such as [usegalaxy.org](https://usegalaxy.org). The panel on the right is your history, where Galaxy keeps your files and results. If it already holds files, click the plus sign (**Create new history**) at the top of the panel.

3. <a id="s1.3"></a>Click the pencil icon (**Edit**) beside the words "Unnamed history". Replace that name in the box with `Phage libraries` and click **Save**.

   > **Expected result:** The history panel has the title Phage libraries, and the history is empty.

> **Question:** GC content is the proportion of G and C bases in a DNA sequence, and each genome has a typical value. Five of the libraries are labeled RYC. How do you expect their average GC contents to compare?
>
> <details>
> <summary>Solution</summary>
>
> Individual reads vary because some regions of a genome have more G and C than others, but the averages across the five RYC libraries should be close. If one stood out, you would question its label or its purity.
>
> </details>

## 2. Import the spreadsheet

Galaxy can import every file in a spreadsheet at once, using the column headers to decide what each column means. Because it doesn't recognize the headers this lab chose, you will rename four of them first. Two of the new headers assign each file a phage name and a library name, and Galaxy groups the collection by whichever of those two columns comes first.

In Galaxy 26.2, **Collections** in [step 2.3](#s2.3) and **External Workbook** in [step 2.4](#s2.4) respond only to a mouse or a touch screen. If you navigate by keyboard alone, ask someone for help with those two clicks—every other step in this guide works with a keyboard.

1. <a id="s2.1"></a>Make a copy of the lab sheet. In the copy, change these four headers and leave the rest as it is. Save it as `.xlsx`.

   | Header in the lab sheet | Change it to |
   |---|---|
   | `Phage` | `Outer List Identifier` |
   | `Library` | `Inner List Identifier` |
   | `Forward reads` | `URI 1` |
   | `Reverse reads` | `URI 2` |

   > **Expected result:** The headers are Outer List Identifier, Inner List Identifier, URI 1, URI 2, File type, Collection date and Isolation site.

   A URI is a link, and an identifier is a name. You can compare your copy with [phage_all_libraries.xlsx](files/phage_all_libraries.xlsx).

2. <a id="s2.2"></a>At the bottom of the bar on the left, click the three dots labeled **More**. In the panel that opens, click **Rule-based Data Import**, near the end of the list. In a small window, scroll down to it. Then click **More** again to close the panel.

   > **Expected result:** The page has the title Rule Based Data Import. Along the top are numbered steps, and the first one is "What is being created?"

   ![The panel that opens from More, at the bottom left, with Rule-based Data Import in the list](images/s2.2-more-panel.png "The import page is under More")

3. <a id="s2.3"></a>Galaxy asks what you want to create. Choose **Collections** and click **Next**.

   A collection is a set of files that Galaxy handles as one item. It remembers the name of each sample and which two files are a pair.

4. <a id="s2.4"></a>Galaxy asks where the list of files comes from. Choose **External Workbook** and click **Next**, which is below the cards. In a small window, scroll down to it. On the next page, leave **Flat List** as it is and click **Next**. That choice only shapes Galaxy's own blank workbook. The headers in your sheet decide the type.

   > **Expected result:** You see three boxes, called Step 1: Download, Step 2: Fill Out and Step 3: Upload.

5. <a id="s2.5"></a>First try a colleague's copy, which has a mistake in it. Download [phage_sheet_with_a_mistake.xlsx](files/phage_sheet_with_a_mistake.xlsx). In Galaxy, click **Drop completed workbook here or click to upload.** and choose that file. Don't import it.

   > **Expected result:** Galaxy moves on to Specify Rules and shows a table. The orange box only asks for a name. There is no warning about the mistake.

   The table has one row for each file, so each library should have two.

   > **Question:** Count the rows. Which files are missing? Open the colleague's file and look for the cause.
   >
   > <details>
   > <summary>Solution</summary>
   >
   > Seven libraries with two files each make 14 rows, but the table has seven, one for each library. All the reverse reads are missing. In the colleague's file, the fourth header is still `Reverse reads`, not `URI 2`. Galaxy doesn't know that header, so it left out the whole column.
   >
   > </details>

6. <a id="s2.6"></a>Scroll down below the table and click **Back**. Upload your own copy in the same way and count the rows again. Then scroll the table sideways to its last column, Paired Indicator, or go to a cell with a click or Tab and press the right arrow key.

   > **Expected result:** The table has 14 rows, with the phage in column A and the library in column B. Every link that ends in `_1.fastq.gz` has the paired indicator 1, and every link that ends in `_2.fastq.gz` has 2.

   ![The right side of the table, showing 14 rows. The links alternate between _1.fastq.gz and _2.fastq.gz, with 1 and 2 in the last column, Paired Indicator](images/s2.6-fourteen-rows.png "Seven libraries, 14 files")

   If you can't see the ends of the links beside the indicators, click **History** at the top right to close that panel, or make the browser window wider. Compare them first. The arrow in its place brings the panel back, but the table then jumps back to the links. If you need a large zoom, check your copy of the sheet instead: the links under `URI 1` must end in `_1.fastq.gz`, and those under `URI 2` in `_2.fastq.gz`.

   Forward is 1 and reverse is 2. If the number in a link and the indicator beside it differ, two links are swapped. If the phage, the library or the indicator is missing, a header is wrong. Galaxy warns about neither. Correct your copy and repeat this step. A red message, such as "Failed to find any URI", usually means that new headers are missing, and it stays even after a good upload.

   > **Warning:** Galaxy 26.2 stops reading at an empty row, and also at a row with no forward link. It gives no message and imports only the rows above, and the result turns green. So count the rows before every import.

7. <a id="s2.7"></a>Scroll down below the table and type `Libraries by phage` in **Name**. Then click **Import**. This took one to four minutes on our server, and others can be slower. While you wait, it is normal that the new item says "0 dataset collections".

   > **Expected result:** The history has one green item, Libraries by phage, described as "a nested list with 3 fastqsanger.gz dataset collections".

   A nested list is a list of lists: three phages, each with its own list of libraries. `fastqsanger.gz` is Galaxy's name for the usual format of sequencing reads.

   > **Question:** While you wait: what would happen if the Library column came before the Phage column in your sheet?
   >
   > <details>
   > <summary>Solution</summary>
   >
   > You would get seven groups with one phage in each. Galaxy goes by the order of the columns: the first list identifier makes the groups. The words Outer and Inner in the headers don't change that.
   >
   > </details>

   > **Likely mistake:** A download failed. The item is red and described as "a nested list with 0 dataset collections", but the middle of the page still says "Data imported and should be available in your history." Trust the history, not the message.
   >
   > **Recovery:** Find the cause, then import again.
   >
   > 1. Click the name of the red item to see which file failed and why. The number 404 means that the link leads nowhere. Compare it with the one in the lab sheet and correct your copy. If they are the same, the file is gone. The number 504 means that a server was too slow, so wait a few minutes.
   > 2. Click **History: Phage libraries** to go back. On the red item, click the trash can (**Delete**) and then **Collection and elements**.
   > 3. Click the Galaxy logo (**homepage**) at the top left, which clears the import page. Repeat [steps 2.2](#s2.2) to [2.4](#s2.4), then upload and import your copy.

8. <a id="s2.8"></a>Click the name of the collection in the history to look inside, then click RYC. Click **History: Phage libraries** at the top of the panel to go back.

   > **Expected result:** The collection holds CKB-S1, CKB-S2 and RYC. RYC is "a list with 5 fastqsanger.gz pairs", and the five libraries are in it.

   ![The opened collection in the history, showing RYC with five pairs, CKB-S1 with one pair, and CKB-S2 with one pair](images/s2.8-groups.png "Three groups, one for each phage")

Grouping files in a collection tells downstream tools which samples belong together, such as treated and control samples.

## 3. Check every library at once

FastQC evaluates the quality of one sequencing file at a time, and MultiQC combines many FastQC reports into a single summary page. Right now, each file is nested under three identifiers—such as RYC, B-VC, and forward—and FastQC labels its output with only the last one, which would leave 14 reports sharing two names. To keep every file distinct, you will first flatten the collection so each dataset gets one combined name, such as `RYC_B-VC_forward`.

1. <a id="s3.1"></a>In the bar on the left, click **Tools**, unless the tool panel is already open. Type `flatten` in the search box and click **Flatten collection**. Under **Input Collection**, check that `Libraries by phage` is chosen. Leave the rest as it is and click **Run Tool**.

   > **Expected result:** The history has a new item with a name such as "collection 1 (flattened)", described as "a list with 14 fastqsanger.gz datasets".

2. <a id="s3.2"></a>Type `fastqc` in the search box, in place of `flatten`, and click **FastQC**. Under **Raw read data from your current history**, an orange box says "No compatible datasets available", because Galaxy is looking for single files. Click the folder icon (**Dataset collection**) beside it. Check that the flattened collection is chosen, and click **Run Tool**. The new items can take a minute or two to appear, or longer on a slower server.

   > **Expected result:** The history has two new items with 14 datasets each, one ending in Webpage and one in RawData. Both are done when they turn green and their progress bars disappear. This took one to five minutes on our server, and others can be slower.

   > **Likely mistake:** A FastQC item is red. At least one of its jobs failed, often because the server was too busy.
   >
   > **Recovery:** Wait a few minutes. Delete both FastQC items with the trash can (**Delete**) and **Collection and elements**, then do this step again. If a MultiQC item is red, delete both MultiQC items and repeat [steps 3.3](#s3.3) and [3.4](#s3.4).

3. <a id="s3.3"></a>Type `multiqc` in the search box, in place of `fastqc`, and click **MultiQC**. Open the list under **Which tool was used generate logs?**, scroll down in it and choose **FastQC / Falco**. Then click **Insert FastQC or Falco output**.

   > **Expected result:** A gray bar appears in the form, with the title "1: FastQC or Falco output".

4. <a id="s3.4"></a>Under the new bar is another orange box. Click the icon with two folders (**Dataset collection**) beside it. With a keyboard, go up to it with Shift+Tab, because Tab leads to the one under Image content. Open the list and choose the FastQC item that ends in RawData. Leave the orange box under Image content, because you have no images to add. Click **Run Tool**.

   > **Expected result:** The history has two new items that start with MultiQC, one ending in Webpage and one in Stats. Both are done when they turn green and the turning circle in front of their numbers disappears. This took less than a minute on our server, and others can be slower.

   ![The MultiQC form with FastQC / Falco as the tool and the FastQC RawData collection as the input](images/s3.4-multiqc-form.png "MultiQC needs the raw data, not the web pages")

   > **Likely mistake:** The orange box under the new bar stays, or the list has no item that ends in RawData. FastQC ran on the grouped collection, and this form doesn't offer results that are in groups.
   >
   > **Recovery:** Go back to [step 3.2](#s3.2), choose the collection that ends in "(flattened)", and go on from there. If there is none, start at [step 3.1](#s3.1).

5. <a id="s3.5"></a>In the history, click the eye icon (**View**) of the MultiQC item that ends in Webpage. In the report, scroll down to the table General Statistics.

   > **Expected result:** The table has 14 rows, one for each file, and a column called GC.

   ![The General Statistics table showing GC content (forward then reverse): 7-LMG 61 and 65 percent, 6-LMG 48 and 50, B-VC 39 and 40, D3rd-VC 39 and 39, D101-VC 39 and 39, S-VC 39 and 40, and VC-L 39 and 39](images/s3.5-general-statistics.png "Average GC content of each file")

   The column Seqs counts reads in millions, so it shows 0.0 M for files this small.

> **Question:** The published genomes have GC contents of 39.0% for RYC, 61.4% for CKB-S1, and 46.0% for CKB-S2. Do the five RYC libraries agree as you expected? Because there is no fixed cutoff, use the RYC files as your baseline: which other files lie farther from their published value than any RYC file?
>
> <details>
> <summary>Solution</summary>
>
> Yes, the RYC libraries agree: all ten files sit at 39% or 40%, at most one percentage point above the RYC genome. Three other files deviate further. The reverse reads of 7-LMG are at 65% instead of the expected 61.4%, and both files of 6-LMG are elevated at 48% and 50% instead of 46.0%. By contrast, the forward reads of 7-LMG (61%) are as close to their published genome as the RYC files.
>
> In 7-LMG, sequencing error is probably the cause. Comparing the reads with the published genome shows that the reverse reads have more base-calling errors, especially near their ends, and those errors appear to raise the GC content by almost four percentage points. That makes the forward reads a more reliable guide to the average here. In 6-LMG, however, the forward reads are also elevated, pointing to a different cause.
>
> </details>

## 4. Look at the spread

An average GC content can be elevated either because all reads shift upward or because a subset of reads comes from another organism. To tell those cases apart, look at the distribution across reads.

MultiQC plots one curve per file, where height shows roughly what share of reads falls at each GC percentage. Reads from a single small genome usually form one hump, so a second hump is a reason to look more closely.

1. <a id="s4.1"></a>If the tool panel is open, click **Tools** in the bar on the left to close it, so that the report can show its menu. In that menu, under FastQC, click **Per Sequence GC Content**.

   > **Expected result:** You see a plot whose title says 14 lines. The GC content is along the bottom, and a percentage goes up the side.

   The colors show how FastQC graded each file, not which library it is.

2. <a id="s4.2"></a>Look at the RYC libraries first. On the right edge of the report is a column of icons. Click the crossed-out eye (**Hide**). Choose **Show only matching samples**, type `RYC` in the box and press Enter. Click **Apply**, then close the panel with the cross at its top (**Close**).

   > **Expected result:** Ten lines are left, too close together to count. Each has one hump, with its highest point at 39% or 40%, and no other tall hump is left. A few have a thin tail to the right, with small bumps that stay below 1%. The title of the plot still says 14 lines.

   ![The GC plot with only the ten RYC lines. They lie close together and have one hump, highest at 39 or 40 percent. A few have a thin tail between 50 and 65 percent, with small bumps below 1 percent](images/s4.2-ryc-lines.png "The ten files labeled RYC")

   This is what a library looks like when most of its reads come from one genome. A thin tail can be bad reads, a little foreign DNA or both, and the plot doesn't say which.

3. <a id="s4.3"></a>Now the other two libraries. Click the crossed-out eye (**Hide**) again and click **Clear all**. Type `LMG` in the box, press Enter, click **Apply** and close the panel.

   > **Expected result:** Four lines are left, two for 7-LMG and two for 6-LMG.

   ![The GC plot with four lines. Two have one tall hump each, between 62 and 67 percent. The other two have a tall hump between 45 and 49 percent and a low one between 60 and 68 percent](images/s4.3-four-lines.png "The files of 7-LMG and 6-LMG")

> **Tip:** You can also inspect the numbers behind each curve. In the history, click the FastQC item ending in RawData, then click the eye icon (**View**) on one file. Opening that file replaces the MultiQC report in the center pane, so answer the question below first if you are reading the plot. Near the bottom of the file, under "Per sequence GC content", you will find the table behind the curve. The column is labeled Count, but FastQC weights the reads, so those numbers aren't raw read counts. For a single hump, the values rise and fall once, aside from small fluctuations in the tails.

> **Question:** Using the averages from [step 3.5](#s3.5), work out which curves belong to which library. Does either library look like more than one phage? If so, where could the extra reads come from, and can the plot alone prove it?
>
> <details>
> <summary>Solution</summary>
>
> The two curves with a single tall hump on the right belong to 7-LMG, which looks like one phage. The other two belong to 6-LMG: their main hump sits near 46% GC, matching CKB-S2, but they also show a second, lower hump between 60% and 68%. The taller of the two curves, `CKB-S2_6-LMG_forward`, drops from about 11% at 46% GC to under 1% at 57%, then rises again to nearly 2% at 63%.
>
> Because that lower hump sits in the same GC range as 7-LMG's main hump, a reasonable hypothesis is that some of the DNA in 6-LMG comes from CKB-S1. The plot alone can't prove it, however, because any DNA with a comparable GC content would produce a hump in the same place. To test that hypothesis, you need to compare the reads directly against the CKB-S1 genome.
>
> </details>

4. <a id="s4.4"></a>Open the researchers' archive records of [sample 6-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034152) and [sample 7-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034153). The archive calls them LMG-6 and LMG-7. If a record opens in place of this page, use your browser's Back button to return. Only one record has a line called Description. Read it.

> **Question:** Do the archive records agree with the humps you saw?
>
> <details>
> <summary>Solution</summary>
>
> Yes. The archive record for 6-LMG states that the sample "was contained two phage DNA (CKB-S1, CKB-S2)" in an 11.6 to 88.4 ratio. The mixture was already known, even though the short label CKB-S2 omits it. The 7-LMG record mentions no mixture, though a blank description doesn't prove the sample is pure.
>
> Comparing the forward reads of 6-LMG directly against the three published phage genomes (outside Galaxy) confirms both phages: 82% of the reads contain sequence unique to CKB-S2 among the three genomes, and another 17% contain sequence unique to CKB-S1. That share of reads differs from the archive's 11.6 to 88.4 ratio, perhaps because each copy of the longer CKB-S1 genome yields more reads, though the record doesn't say how its ratio was measured.
>
> </details>

## What you can and can't conclude

**You can conclude:**

- **The five RYC libraries look alike.** All ten files form a single hump highest at 39% or 40% GC, close to the published RYC genome's 39.0%.
- **Library 6-LMG doesn't look like a single genome.** Both its forward and reverse reads show two humps, and the archive record explains why: the sample contains two phages. Before assembling a genome from this library, separate the reads or expect two genomes.

**You can't conclude:**

- **That a single hump proves a library is pure.** Two genomes whose GC contents are close merge into one hump, so two strains of the same species can look like one. For example, the RYC library S-VC shows one hump and only a thin tail near 50% GC, yet 9% of its forward reads match none of the three phage genomes—and about four in ten of those unmatched reads contain DNA found in *V. coralliilyticus*, the bacterial host.
- **Which organism the extra DNA comes from.** GC content is a clue, not an identification. Without the archive record or a sequence comparison against a reference genome, attributing the second hump to CKB-S1 remains a guess.
- **The exact proportion of each phage.** The relative heights of the humps do not give the true ratio of the two genomes.
- **When the mixture occurred.** Because the archive describes the sample itself as a mixture, both phages were probably present before library preparation, but the GC plot alone can't tell you when the mixing happened.

The archive links all five RYC libraries to a single sample without explaining how they differ, so don't call them replicates.

## Use your own data

The 14 files in this guide total only 38 MB. Larger sequencing datasets take longer to upload and process, so check first that your Galaxy account has enough storage space.

**If you aren't sure whether your links are public,** paste one into a private browser window—the download should start without a password. Because the Galaxy server fetches the files directly, any link that works only on your institute's internal network will fail.

**If your files are on your computer or behind a login,** download them locally first if needed. If the data are sensitive or private, verify that you are permitted to upload them to your Galaxy server. Then:

1. Click **Upload**, then **Upload from Computer**, then **Browse Files**, and select your files.
2. Turn on **Create a collection from these files** and enter a name for the collection.
3. For paired-end files, set **Collection Type** to **List of Pairs**. Galaxy pairs files consecutively in the order listed. Check **Pairing Preview:** to confirm that each pair belongs to the same sample with the forward file (R1 or 1) first. If a pair is mismatched, add any missing files and click **Name** above the list to sort it before clicking **Start**, because the finished collection no longer displays the original file names.
4. Click **Start**. For a list of pairs, continue at [step 3.1](#s3.1). For a plain list, open the tool panel by clicking **Tools** in the bar on the left and continue at [step 3.2](#s3.2).

This approach creates an ungrouped collection and works with a keyboard alone.

**If you have public links, choose your column headers.** Galaxy reads only the sheet that was active when the workbook was saved, and the headers must sit in the first row starting at cell A1. These are the headers you will use most often:

| Column contents | Header | Notes |
|---|---|---|
| Links to single files | `URI` | One link per sample. Without a `List Identifier` column, Galaxy imports individual datasets instead of a collection |
| Links to paired files | `URI 1` and `URI 2` | Both links in the same row, with forward (R1 or 1) first. Galaxy pairs by column order rather than by the numbers in the headers. Put single-end samples in a separate sheet |
| Sample names | `List Identifier` | Every name must be unique. If one sample has multiple pairs, such as across lanes, name them S1_L1 and S1_L2 (they remain separate samples) |
| Groups and sample names | `Outer List Identifier` and `Inner List Identifier` | Place the group column to the left of the sample column |
| File format | `File type` | Use Galaxy's format name: `fastqsanger.gz` for most `.fastq.gz` files, or `fastqsanger` if uncompressed. If you omit this column, Galaxy detects the format automatically |

**Check your sheet before uploading.** Galaxy often gives no warning for these four mistakes:

| In your sheet | What Galaxy does | What to do |
|---|---|---|
| A group name is in a merged cell, or listed only on the first row of the group | Places all remaining samples from every group into one group called None | Repeat the group name in every row |
| A group has inconsistent spelling (such as treated and Treated) or a trailing space | Creates separate groups | Use one consistent spelling with no trailing spaces |
| A column header is blank | Ignores every column to the right of it | Give every column a header |
| A single MD5 column accompanies paired links | Checks both files against the same MD5 hash, leaving one file empty while the collection still turns green | Rename the column to Checksum |

Extra metadata columns can stay in the sheet. Galaxy ignores any column whose header it doesn't recognize, unless the header begins or ends with a reserved keyword: name, info, tag, type, extension, genome, build, url, uri, MD5, SHA1, SHA256, or SHA512. Rename headers such as Strain name, Genotype, Genome size, and even Urine so Galaxy doesn't misinterpret them. Checksum is safe for the checksums sequencing centers often provide, whereas Checksum (MD5) is not.

**Check the preview table after uploading.** Repeat the checks from [step 2.6](#s2.6), because Galaxy won't catch swapped links, a sample name matched to the wrong link, or an incorrect file type. In Illumina-style names such as `S1_R1_001.fastq.gz`, look at R1 (forward) or R2 (reverse) rather than the trailing 001. Confirm that no cell is empty. The bracketed labels above the columns show how Galaxy interpreted each header—if a label such as Hash (MD5) appears above a column you meant Galaxy to ignore, rename that header and upload the workbook again. For single-end links, expect one row per sample and no Paired Indicator column. In a long table, scroll to the bottom to make sure your last sample is present.

**Check the groups after importing,** as in [step 2.8](#s2.8), verifying both the number of groups and the number of samples in each.

**If Galaxy 26.2 stops with an error message,** the message may not identify the real cause:

| Message | Usual cause | What to do |
|---|---|---|
| "Failed to find any URI" | The headers aren't in the first row, a header to the left of the links is blank, or the link columns have unrecognized headers | Remove title or blank rows above the headers, fill in any blank header, or fix the link headers |
| "An internal server error occurred" | Paired links lack a list identifier, the sheet has more than two list identifiers, or a sample name, group, header, or value that Galaxy reads is purely numeric or a date | Fix the headers, prefix numeric names with a letter (such as S1), or rename the affected column |
| "Cannot read properties of undefined" | Galaxy doesn't recognize a file type (such as `fq.gz`), a column such as Genotype or SHA256 wasn't renamed, a link is missing, or a cell displays hyperlink text instead of the raw URL | Use Galaxy's format name, rename the column, fill in the missing link, or paste the plain URL into the cell |

**Flatten the collection before running FastQC** whenever your files are paired or grouped.

**Stop and investigate further** if you expected a single genome and a library shows two humps, or if the forward reads show a single hump far from the expected GC content. The GTN tutorial [Quality and contamination control](https://training.galaxyproject.org/training-material/topics/sequence-analysis/tutorials/quality-contamination-control/tutorial.html) explains how to identify which organisms are present. By contrast, gut or soil metagenomes contain many genomes and RNA-seq libraries span many genes, so multiple humps can be expected in those datasets.

> **Your turn:** A colleague wants the same seven libraries grouped by where the seawater was collected, not by phage. Make that collection, starting from `phage_lab_sheet.xlsx`, and call it `Libraries by site`. To open the import page again, repeat [steps 2.2](#s2.2) to [2.4](#s2.4) with the same choices.
>
> <details>
> <summary>Check your answer</summary>
>
> Libraries by site has two groups. "Bise, Okinawa" holds five pairs: B-VC, D101-VC, D3rd-VC, S-VC and VC-L. "Sesoko, Okinawa" holds two: 7-LMG and 6-LMG.
>
> Phage can stay where it is, because Galaxy ignores that header. With three list identifiers, the upload stops with "An internal server error occurred". If you have seven groups, move Isolation site to the left of Library. If you have the three phages again, Phage is still a list identifier. If you already imported a wrong sheet, click the Galaxy logo at the top left to clear the import page, then start again at [step 2.2](#s2.2). The wrong collection stays in the history under the same name, but the number of groups tells the two apart.
>
> </details>
