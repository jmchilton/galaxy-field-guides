---
guide_id: workbook-import
title: "From a lab spreadsheet to organized data: checking seven phage libraries"
tease: Turn a spreadsheet of links into named, paired and grouped sequencing data in Galaxy, then find the one library that doesn't look like a single phage.
date: 2026-12-26
draft: true
guide_type: tutorial
topic: galaxy-interface
tags: [collections, upload, phage, quality-control]
subsites: [global]
level: Introductory
time_estimation: 1H15M
questions:
  - How do I get many sequencing files into Galaxy from a spreadsheet?
  - How do I keep sample names, read pairs and groups together?
  - Do libraries with the same label look alike, and does any of them look like more than one phage?
objectives:
  - Fill in a Galaxy import workbook with file links and sample names
  - Import paired reads as a collection grouped by phage
  - Find mistakes in a spreadsheet before Galaxy imports it
  - Compare GC content across libraries and recognize one that may be a mixture
key_points:
  - Galaxy uses the headers of a spreadsheet to decide what each column means
  - Count the rows before you import, because Galaxy can stop early without saying so
  - A collection keeps names, read pairs and groups attached to the files
  - An average can hide a mixture, so look at the distribution
requirements:
  - type: none
    title: An account on a Galaxy server
  - type: none
    title: A spreadsheet program that can save .xlsx files, such as Excel or LibreOffice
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

*Vibrio coralliilyticus* is a bacterium that makes corals sick. Researchers in Okinawa, Japan, looked in seawater for viruses that attack it, and [described three](https://doi.org/10.1016/j.margen.2017.06.005). Viruses that infect bacteria are called phages. These three are named RYC, CKB-S1 and CKB-S2. The researchers sequenced them as seven small libraries and put the reads in a public archive.

Imagine that this data has just reached you as a spreadsheet: seven rows and 14 links. You would like to assemble a genome from each library. Before you do, you want to know two things. Do libraries with the same label look alike? And does any library look like more than one phage?

You will import the files into Galaxy from the spreadsheet, check all seven libraries at once, and find the one that needs a closer look. No command line is needed.

## 1. Meet the samples

A sequencing library is a set of short DNA pieces made from one sample. Here, the sequencer read each piece from both ends. So every library has two files: the **forward** reads and the **reverse** reads. The two files only make sense together.

1. <a id="s1.1"></a>Download [phage_lab_sheet.xlsx](files/phage_lab_sheet.xlsx) and open it in your spreadsheet program.

   > **Expected result:** The sheet has one row of headers and seven rows of libraries. Five rows have the phage RYC, one has CKB-S1 and one has CKB-S2.

   Each row has a link to the forward reads and a link to the reverse reads. The files are on Zenodo, a public archive for research data. You don't need to download them yourself, because Galaxy will fetch them.

2. <a id="s1.2"></a>Sign in to Galaxy. The panel on the right is your history, where Galaxy keeps your files and results. If it already holds files, click the plus sign (**Create new history**) at the top of the panel.

3. <a id="s1.3"></a>Click the pencil icon beside the words "Unnamed history". Type `Phage libraries` in **Name** and click **Save**.

   > **Expected result:** The history panel has the title Phage libraries, and the history is empty.

> **Background:** GC content is the share of G and C among the four DNA letters. Each genome has its own typical value. If you work out the GC content of every read from one small genome and draw how often each value occurs, you usually get one main peak near the value for that genome.

> **Question:** Five of the libraries are labeled RYC. What do you expect of their GC content?
>
> <details>
> <summary>Solution</summary>
>
> It should be nearly the same in all five, because reads from the same genome have the same GC content. If one of the five stood out, you would doubt its label or its purity.
>
> </details>

## 2. Import three libraries first

Start small. If something is wrong with the spreadsheet, you find out after three libraries and not after three hundred.

1. <a id="s2.1"></a>Look at the bar on the left edge of Galaxy. At the bottom, click the three dots labeled **More**, then click **Rule-based Data Import**. Click **More** again to close the panel, so that the page has more room.

   > **Expected result:** The page has the title Rule Based Data Import. Along the top are numbered steps, and the first one is "What is being created?"

   ![The panel that opens from More, at the bottom left, with Rule-based Data Import in the list](images/s2.1-more-panel.png "The import page is under More")

2. <a id="s2.2"></a>Galaxy asks what you want to create. Choose **Collections** and click **Next**.

   A collection is a set of files that Galaxy handles as one item. It remembers the name of each sample and which two files are a pair. You can run a tool on all of it with one click.

3. <a id="s2.3"></a>Galaxy asks where the list of files comes from. Choose **External Workbook** and click **Next**.

4. <a id="s2.4"></a>Choose **List of Paired Datasets** and click **Next**.

5. <a id="s2.5"></a>Click **Download workbook.** and open the file, which is called `galaxy_sample_sheet_workbook.xlsx`.

   > **Expected result:** The first sheet has three headers: URI 1 (Forward), URI 2 (Reverse) and List Identifier. Notes from Galaxy are beside them.

   A URI is a link. The list identifier is the name each library will have in Galaxy.

6. <a id="s2.6"></a>Copy the first three libraries, B-VC, D101-VC and D3rd-VC, from the lab sheet into this workbook. The forward links go in the first column, the reverse links in the second and the library names in the third. Save the file as `.xlsx`.

   > **Expected result:** Three rows are filled in under the headers, each with two links and a name. The first link ends in `_1.fastq.gz` and the second in `_2.fastq.gz`.

   Leave no empty row between the headers and your data. If you get stuck, use our finished copy, [phage_first_import.xlsx](files/phage_first_import.xlsx).

7. <a id="s2.7"></a>Go back to Galaxy. Click **Drop completed workbook here or click to upload.** and choose your workbook.

   > **Expected result:** Galaxy moves on to Specify Rules and shows a table with six rows.

   ![The table in Specify Rules. It has six rows, with links in column A and the library names in column B, each name twice. The rules on the left say what each column means](images/s2.7-six-rows.png "Three libraries became six rows, one for each file")

   Read the table before you go on. The list on the left says how Galaxy understood your columns: a URL, a list identifier and a paired-end indicator. The last one is a new column. Scroll the table to the right to see it. It holds 1 for forward and 2 for reverse.

   > **Likely mistake:** Galaxy says "There was an error processing the file. Failed to find any URI or URL like column in the supplied workbook." The workbook has a second sheet with help, and Galaxy reads the sheet that was in front when you saved.
   >
   > **Recovery:** Click the first sheet, save the file and upload it again. The red message stays until you close it, even after an upload that works.

8. <a id="s2.8"></a>An orange message asks you to name the collection. Scroll down to below the table and type `RYC first three` in **Name**. Then click **Import**.

   > **Expected result:** After about half a minute, Galaxy says "Data imported and should be available in your history." The history has one green item, RYC first three, described as "a list with 3 fastqsanger.gz pairs".

   ![The history with one green item, 1: RYC first three, a list with 3 fastqsanger.gz pairs](images/s2.8-first-collection.png "Six files, shown as one item")

   > **Likely mistake:** Galaxy shows the same green message when a download failed. The item in the history is red then, and its description says 0 pairs. Trust the history, not the message.
   >
   > **Recovery:** Click the name of the red item to see which file failed and why. The number 504 means that the archive was too slow. That happened to us twice in one day, and nothing was wrong with the workbook. Go back to the history, click the trash can on the red item and then **Collection and elements**. Click the Galaxy logo at the top left and repeat from step 1 with the same workbook. For any other number, first check the links in your workbook.

   The word `fastqsanger.gz` is Galaxy's name for the file format. It is the usual one for compressed sequencing reads.

9. <a id="s2.9"></a>Click the name of the collection in the history to look inside. When you have seen it, click **History: Phage libraries** at the top of the panel to go back.

   > **Expected result:** The collection holds three pairs, named B-VC, D101-VC and D3rd-VC.

> **Question:** Why did three rows in your workbook become six rows in Galaxy?
>
> <details>
> <summary>Solution</summary>
>
> Galaxy needs one row for each file. It split every row in two and added the 1 or 2, so that it still knows which files belong together and which one is forward.
>
> </details>

## 3. Import all seven, grouped by phage

You don't need Galaxy's own workbook. Any sheet works if its headers are ones that Galaxy knows. The lab sheet already has everything, so you only have to rename four headers. This time you give each file two names, the phage and the library. Galaxy uses the first to make groups.

1. <a id="s3.1"></a>Make a copy of the lab sheet. In the copy, change these four headers and leave the rest as it is. Save it as `.xlsx`.

   | Header in the lab sheet | Change it to |
   |---|---|
   | `Phage` | `Outer List Identifier` |
   | `Library` | `Inner List Identifier` |
   | `Forward reads` | `URI 1` |
   | `Reverse reads` | `URI 2` |

   > **Expected result:** The headers are Outer List Identifier, Inner List Identifier, URI 1, URI 2, File type, Collection date and Isolation site.

   You can compare yours with [phage_all_libraries.xlsx](files/phage_all_libraries.xlsx).

2. <a id="s3.2"></a>In Galaxy, click the Galaxy logo at the top left. This clears the import page, which otherwise still shows your first import. Then click **More**, **Rule-based Data Import** and **More** again.

3. <a id="s3.3"></a>Choose **Collections** and click **Next**. Choose **External Workbook** and click **Next**. Galaxy now asks about the shape of the workbook. Click **Next** without changing it.

   That question only decides what the workbook you can download looks like. You have your own.

   > **Tip:** The arrow icon beside the page title is meant to be a shortcut to the upload. In Galaxy 26.2 nothing happens when you click it.

4. <a id="s3.4"></a>Click **Drop completed workbook here or click to upload.** and choose your copy of the lab sheet. Count the rows before you do anything else.

   > **Expected result:** The table has 14 rows, two for each library. The rules on the left mention list identifiers, a URL, a type and a paired-end indicator.

   ![The table in Specify Rules with 14 rows. Column A holds the phage and column B the library, and the last two rows are CKB-S2 with 6-LMG](images/s3.4-fourteen-rows.png "Seven libraries, 14 files")

   Galaxy recognized File type. It ignored Collection date and Isolation site, because those headers mean nothing to it.

   > **Warning:** If your sheet has an empty row in the middle, Galaxy 26.2 stops reading there. It gives no message and imports only the rows above. We tried it with an empty row after the fifth library: the import turned green, and CKB-S1 and CKB-S2 were not in it. The same happens at a row with no forward link. Count two table rows for each library, every time.

   > **Likely mistake:** The table has seven rows, one for each library, and no paired-end indicator. Galaxy didn't recognize the header of the reverse reads, so it left those files out.
   >
   > **Recovery:** Check that the header is `URI 2`, save the file, click **Back** and upload it again.

5. <a id="s3.5"></a>Type `Phage libraries by isolate` in **Name** and click **Import**. This takes about two minutes.

   > **Expected result:** The history has a second green item, Phage libraries by isolate, described as "a nested list with 3 fastqsanger.gz dataset collections".

   If the item is red, delete it as described in [step 2.8](#s2.8) and start again from step 2 of this section. The three collections inside are your three phages. While you wait, answer the question below.

6. <a id="s3.6"></a>Click the name of the new collection, then click RYC.

   > **Expected result:** The new collection holds CKB-S1, CKB-S2 and RYC. RYC is "a list with 5 fastqsanger.gz pairs", and the five libraries are in it.

   ![The collection opened in the history. It shows RYC with five pairs, CKB-S1 with one pair and CKB-S2 with one pair](images/s3.6-groups.png "Three groups, one for each phage")

   Click **History: Phage libraries** at the top of the panel to go back.

> **Question:** What would happen if the Library column came before the Phage column in your sheet?
>
> <details>
> <summary>Solution</summary>
>
> You would get seven groups with one phage in each. Galaxy goes by the order of the columns: the first list identifier makes the groups. The words Outer and Inner in the headers don't change that. We tried it, and Galaxy said "a nested list with 7 fastqsanger.gz dataset collections".
>
> </details>

## 4. Check every library at once

FastQC reads one sequencing file and reports on its quality. MultiQC puts many FastQC reports on one page. FastQC names each report after the innermost name, and in your collection that is only "forward" or "reverse". So first you join the three levels of names into one.

1. <a id="s4.1"></a>In the bar on the left, click **Tools**. Type `flatten` in the search box and click **Flatten collection**. Under **Input Collection**, check that `Phage libraries by isolate` is chosen. Leave the rest as it is and click **Run Tool**.

   > **Expected result:** The history has a new item that ends in "(flattened)", described as "a list with 14 fastqsanger.gz datasets".

   The files are the same. Only their names changed, for example to `CKB-S2_6-LMG_forward`.

   > **Warning:** If you skip this step, nothing turns red. We tried it. MultiQC then showed two samples, forward and reverse, instead of 14, because each library had replaced the one before.

2. <a id="s4.2"></a>Type `fastqc` in the search box and click **FastQC**. Under **Raw read data from your current history**, click the folder icon (**Dataset collection**). Check that the flattened collection is chosen, and click **Run Tool**.

   > **Expected result:** The history has two new items, one ending in Webpage and one in RawData. After about two minutes both are green, with 14 datasets each.

   With one click you started 14 jobs, one for each file. The middle of the page lists the results one by one. You don't need them.

3. <a id="s4.3"></a>Type `multiqc` in the search box and click **MultiQC**. Under **Which tool was used generate logs?**, choose **FastQC / Falco**. Then click **Insert FastQC or Falco output**.

   > **Expected result:** A new part of the form appears, with the title FastQC or Falco output.

4. <a id="s4.4"></a>In the new part, click the folder icon (**Dataset collection**). Open the list beside it and choose the FastQC item that ends in RawData. Click **Run Tool**.

   > **Expected result:** The history has two new items that start with MultiQC, one ending in Webpage and one in Stats. Both turn green within a minute.

   ![The MultiQC form with FastQC / Falco chosen as the tool and the FastQC RawData collection chosen as the input](images/s4.4-multiqc-form.png "MultiQC needs the raw data, not the web pages")

5. <a id="s4.5"></a>In the history, find the MultiQC item that ends in Webpage. Click the eye icon on it (**View**).

   > **Expected result:** The report opens in the middle of the page. Scroll down to the table General Statistics, which has 14 rows. The column GC shows 39% or 40% for every RYC file, 61% and 65% for 7-LMG, and 48% and 50% for 6-LMG.

   ![The table of 14 files with their GC content. The ten RYC files have 39 or 40 percent, the two 7-LMG files 61 and 65, and the two 6-LMG files 48 and 50](images/s4.5-general-statistics.png "Average GC content of each file")

   MultiQC counts the reads in millions, so the column Seqs shows 0.0 M. That is normal for files this small.

The five RYC libraries look alike, as their label says. That answers the first question.

> **Question:** The published genome of CKB-S1 has a GC content of 61.4%, and that of CKB-S2 has 46.0%. Library 6-LMG is labeled CKB-S2. Does 48% to 50% fit?
>
> <details>
> <summary>Solution</summary>
>
> Not quite. It is a little too high for CKB-S2 and much too low for CKB-S1. One number can't tell you why. All the reads could be slightly off, or most could fit CKB-S2 and some could come from something with more G and C. To tell these apart, you need to see how the values are spread.
>
> </details>

## 5. Look closer at one library

1. <a id="s5.1"></a>Click **Tools** in the bar on the left to close the tool panel, so that the report has room for its own menu. In that menu, under FastQC, click **Per Sequence GC Content**.

   > **Expected result:** You see a plot with 14 lines. The GC content is along the bottom, and the share of reads goes up the side.

   The colors show how FastQC graded each file. They don't show which library is which. Ignore them here, because FastQC grades the odd library and some of the others the same way.

2. <a id="s5.2"></a>Now hide the other libraries. Beside the plot, on the right edge of the report, is a column of icons. Click the crossed-out eye. Choose **Show only matching samples**. Type `6-LMG` in the box, click the plus sign beside it, and click **Apply**. Close the panel with the cross at its top.

   > **Expected result:** Two lines are left, the forward and the reverse reads of 6-LMG. Each has a tall peak between 45% and 49% and a second, low bump between 60% and 68%.

   ![The GC plot with only the two 6-LMG lines. Both have a tall peak between 45 and 49 percent and a clear low bump between 60 and 68 percent](images/s5.2-second-bump.png "Library 6-LMG has two peaks")

   The title of the plot still says 14 lines, although you see two.

3. <a id="s5.3"></a>Click the crossed-out eye again. Type `7-LMG` in the box, click the plus sign and then **Apply**. Close the panel. Move the pointer over a line to see its name.

   > **Expected result:** Four lines are left. The two 7-LMG lines have one main peak each, between 62% and 67%, and the bump of 6-LMG is underneath them.

   ![The GC plot with four lines. The low bump of the 6-LMG lines, between 60 and 68 percent, lies under the tall peaks of the 7-LMG lines](images/s5.3-bump-under-ckb-s1.png "The bump is where CKB-S1 has its peak")

> **Question:** Where could the bump in 6-LMG come from? What would settle it?
>
> <details>
> <summary>Solution</summary>
>
> A good guess is that some of the DNA in 6-LMG is from CKB-S1, the phage in 7-LMG, because the bump is where CKB-S1 has its peak. But any other DNA with a similar GC content would make the same bump. To test the guess, compare the reads with the CKB-S1 genome and see how many match.
>
> </details>

Now see what the researchers wrote. Open the [archive record of sample 6-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034152) and read the line Description.

> **Question:** Does the record agree with what you saw?
>
> <details>
> <summary>Solution</summary>
>
> Yes. It says that the sample "was contained two phage DNA (CKB-S1, CKB-S2)" and that their ratio is 11.6 to 88.4. The mixture was known, but the short label CKB-S2 doesn't mention it. Someone who had only the spreadsheet would have missed it.
>
> We also compared the forward reads with the three published genomes, outside Galaxy. In 6-LMG, 82% matched only CKB-S2 and 17% matched only CKB-S1. In 7-LMG, 98% matched CKB-S1.
>
> </details>

## What you can and can't conclude

You can conclude:

- **The five RYC libraries look alike.** Their GC content peaks at 39% or 40%. Nothing in this plot speaks against their label.
- **Library 6-LMG doesn't look like one genome.** It has two peaks in both the forward and the reverse reads. The archive record says why: the sample holds two phages. Before you assemble it, separate the reads or expect two genomes.

You can't conclude:

- **That a library is pure because it has one peak.** Two phages with a similar GC content would look like one.
- **Which organism the DNA comes from.** GC content is a hint, not a name. Without the record, or a comparison with a genome, CKB-S1 would still be a guess.
- **How much of each phage there is.** You can't read the 12 to 88 ratio from the height of the peaks.
- **Where the mixture came from.** It could be from the seawater, from picking the phages, or from making the library.

Three more things to know about this data. The archive links all five RYC libraries to one sample and doesn't explain how they differ, so don't call them replicates. The reverse reads have a slightly higher GC content than the forward reads in every library, so compare forward with forward and reverse with reverse. And about 3 in 100 reads of library B-VC have a GC content of 56% or more. That is more than in the other RYC libraries, but too little to interpret here.

## Use your own data

The steps are the same for your own files. These are the headers that you will need most:

| Your column holds | Header | Notes |
|---|---|---|
| Links to single files | `URI` | One file for each sample |
| Links to paired files | `URI 1` and `URI 2` | Forward reads first |
| Sample names | `List Identifier` | No two may be the same |
| Groups and names | `Outer List Identifier` and `Inner List Identifier` | Put the group column first |
| File format | `File type` | For example `fastqsanger.gz`. Without this column, Galaxy works it out |

The second sheet of the workbook you downloaded in [step 2.5](#s2.5) has the full list.

**The links must work for Galaxy.** Paste one into a private browser window. If the download starts without a password, Galaxy can use it. If a link is wrong, the collection turns red and stays empty. Click its name to see which link failed.

**Check your headers before the import:**

- Galaxy also recognizes headers that only contain a word it knows. It takes a column called Sample type or Cell type for the file format, and Genome size for the reference genome. Rename such columns, for example to Material or Cells.
- Sample names that are only numbers, such as 1 or 204, stop the upload in Galaxy 26.2 with "An internal server error occurred". Put a letter in front, as in S1.

**Check these things yourself, because Galaxy won't notice:**

- Two links swapped between forward and reverse
- A name beside the wrong link
- A file type that doesn't fit the files.

**Stop and find out more** if a library has two peaks and you expected one genome. But this only makes sense for samples that should hold one small genome. Samples such as gut or soil hold many, and so do RNA libraries with their many genes. More than one peak can be normal there.

To see how grouped data goes into a comparison between conditions, or to work with links that need more sorting, see the tutorials at the end of this page.

> **Your turn:** A colleague wants the same seven libraries grouped by where the seawater was collected, not by phage. Make that collection, starting from `phage_lab_sheet.xlsx`.
>
> <details>
> <summary>Check your answer</summary>
>
> Your new collection has two groups. "Bise, Okinawa" holds five pairs, and "Sesoko, Okinawa" holds two, 7-LMG and 6-LMG.
>
> If you have seven groups, the Library column is before the Isolation site column. Move Isolation site to its left. If you have the three phages again, Phage is still one of your list identifiers.
>
> </details>
