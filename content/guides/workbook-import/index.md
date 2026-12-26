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
time_estimation: 1H
questions:
  - How do I get many sequencing files into Galaxy from a spreadsheet?
  - How do I keep sample names, read pairs and groups together?
  - Do libraries with the same label look alike, and does any of them look like more than one phage?
objectives:
  - Give a spreadsheet the headers that Galaxy needs to import its files
  - Import paired reads as a collection grouped by phage
  - Find mistakes in a spreadsheet before Galaxy imports it
  - Compare GC content across libraries and recognize one that may be a mixture
key_points:
  - Galaxy uses the headers of a spreadsheet to decide what each column means
  - Count the rows before you import, because Galaxy can leave files out without saying so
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

*Vibrio coralliilyticus* is a bacterium that makes corals sick. Researchers in Japan looked in seawater from Okinawa for viruses that attack it, and [described three](https://doi.org/10.1016/j.margen.2017.06.005). Viruses that infect bacteria are called phages. These three are named RYC, CKB-S1 and CKB-S2. The researchers sequenced them as seven small libraries and put the data in a public archive.

Imagine that this data has just reached you as a spreadsheet: seven rows and 14 links. You would like to put together a genome from each library. Before you do, you want to know two things. Do libraries with the same label look alike? And does any library look like more than one phage?

You will import the files into Galaxy, check all seven libraries at once, and look closer at the ones that don't fit. No command line is needed. Galaxy fetches the files from links that open without a password. If your own files are on your computer or behind a login, [Use your own data](#use-your-own-data) has another way in.

## 1. Meet the samples

A sequencing library is a set of short DNA pieces made from one sample. The sequencer reads the letters of each piece, and each result is called a read. Here, it read every piece from both ends. So every library has two files: the **forward** reads and the **reverse** reads. Galaxy has to know which two files belong together, because later tools need both ends of a piece.

1. <a id="s1.1"></a>Download [phage_lab_sheet.xlsx](files/phage_lab_sheet.xlsx) and open it in your spreadsheet program.

   > **Expected result:** The sheet has one row of headers and seven rows of libraries. Five rows have the phage RYC, one has CKB-S1 and one has CKB-S2.

   Each row has a link to the forward reads and a link to the reverse reads. The files are on Zenodo, a public archive for research data. Galaxy will fetch them, so don't download them yourself.

2. <a id="s1.2"></a>Sign in to a server with Galaxy 26.2 or later, such as [usegalaxy.org](https://usegalaxy.org). The panel on the right is your history, where Galaxy keeps your files and results. If it already holds files, click the plus sign (**Create new history**) at the top of the panel.

3. <a id="s1.3"></a>Click the pencil icon (**Edit**) beside the words "Unnamed history". Type `Phage libraries` in the box that now holds that name and click **Save**.

   > **Expected result:** The history panel has the title Phage libraries, and the history is empty.

> **Question:** GC content is the share of G and C among the four DNA letters, and each genome has its own typical value. Five of the libraries are labeled RYC. What do you expect of their GC content?
>
> <details>
> <summary>Solution</summary>
>
> It should be nearly the same in all five, because reads from the same genome have the same GC content. If one of the five stood out, you would doubt its label or its purity.
>
> </details>

## 2. Import the spreadsheet

Galaxy can import every file in a spreadsheet at once. It uses the headers to decide what each column means, and it doesn't know the ones this lab chose. So you first rename four of them. Two of the new headers give each file two names, the phage and the library, and Galaxy uses the first one to make groups.

In Galaxy 26.2, the choices **Collections** and **External Workbook** in steps 2.3 and 2.4 react only to a mouse or a touch screen. We found no way to make them with a keyboard.

1. <a id="s2.1"></a>Make a copy of the lab sheet. In the copy, change these four headers and leave the rest as it is. Save it as `.xlsx`.

   | Header in the lab sheet | Change it to |
   |---|---|
   | `Phage` | `Outer List Identifier` |
   | `Library` | `Inner List Identifier` |
   | `Forward reads` | `URI 1` |
   | `Reverse reads` | `URI 2` |

   > **Expected result:** The headers are Outer List Identifier, Inner List Identifier, URI 1, URI 2, File type, Collection date and Isolation site.

   A URI is a link, and an identifier is a name. You can compare your copy with [phage_all_libraries.xlsx](files/phage_all_libraries.xlsx).

2. <a id="s2.2"></a>Look at the bar on the left edge of Galaxy. At the bottom, click the three dots labeled **More**, then click **Rule-based Data Import**. Click **More** again to close the panel, so that the page has more room.

   > **Expected result:** The page has the title Rule Based Data Import. Along the top are numbered steps, and the first one is "What is being created?"

   ![The panel that opens from More, at the bottom left, with Rule-based Data Import in the list](images/s2.2-more-panel.png "The import page is under More")

3. <a id="s2.3"></a>Galaxy asks what you want to create. Choose **Collections** and click **Next**.

   A collection is a set of files that Galaxy handles as one item. It remembers the name of each sample and which two files are a pair. You can run a tool on all its files with one click.

4. <a id="s2.4"></a>Galaxy asks where the list of files comes from. Choose **External Workbook** and click **Next**. The next page is about a blank workbook that Galaxy can make for you. You have your own, so click **Next** without changing anything.

   > **Expected result:** You see three boxes, called Step 1: Download, Step 2: Fill Out and Step 3: Upload.

5. <a id="s2.5"></a>Before you use your own copy, try one from a colleague, who made a mistake in it. Download [phage_sheet_with_a_mistake.xlsx](files/phage_sheet_with_a_mistake.xlsx). In Galaxy, click **Drop completed workbook here or click to upload.** and choose that file. Don't import it.

   > **Expected result:** Galaxy moves on to Specify Rules and shows a table. It gives no warning about the mistake.

   The table has one row for each file, so each library should have two.

   > **Question:** How many rows should the table have, and how many does it have? What is missing? Open the colleague's file and look for the cause.
   >
   > <details>
   > <summary>Solution</summary>
   >
   > Seven libraries with two files each make 14 rows, but the table has seven, one for each library. All the reverse reads are missing. In the colleague's file, the fourth header is still `Reverse reads`, not `URI 2`. Galaxy doesn't know that header, so it left out the whole column.
   >
   > </details>

6. <a id="s2.6"></a>Click **Back**. Upload your own copy of the lab sheet in the same way, and count the rows again.

   > **Expected result:** The table has 14 rows, two for each library. The rules on the left mention list identifiers, a URL, a type and a paired-end indicator.

   ![The table in Specify Rules with 14 rows. Column A holds the phage and column B the library, and the last two rows are CKB-S2 with 6-LMG](images/s2.6-fourteen-rows.png "Seven libraries, 14 files")

   The paired-end indicator is a new column at the right end of the table, with 1 for forward and 2 for reverse. Galaxy ignored Collection date and Isolation site, because it doesn't know those headers.

   > **Warning:** Galaxy 26.2 stops reading at an empty row, and also at a row with no forward link. It gives no message and imports only the rows above, and the result turns green. So count the rows before every import.

7. <a id="s2.7"></a>An orange message asks you to name the collection. Scroll down past the table and type `Libraries by phage` in **Name**. Then click **Import**. This takes one to four minutes, depending on how busy the server and the archive are.

   > **Expected result:** The history has one green item, Libraries by phage, described as "a nested list with 3 fastqsanger.gz dataset collections".

   A nested list is a list of lists: three phages, each with its own list of libraries. The word `fastqsanger.gz` is Galaxy's name for the usual format of sequencing reads.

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
   > **Recovery:** Import the sheet again.
   >
   > 1. Click the name of the red item to see which file failed and why. The number 504 means that the archive was too slow, and nothing is wrong with your sheet. The number 404 means that the link is wrong.
   > 2. Click **History: Phage libraries** to go back. On the red item, click the trash can (**Delete**) and then **Collection and elements**.
   > 3. Click the Galaxy logo (**homepage**) at the top left, which clears the import page. Repeat steps [2.2](#s2.2) to [2.4](#s2.4), then upload and import your copy.

8. <a id="s2.8"></a>Click the name of the collection in the history to look inside, then click RYC. When you have seen it, click **History: Phage libraries** at the top of the panel to go back.

   > **Expected result:** The collection holds CKB-S1, CKB-S2 and RYC. RYC is "a list with 5 fastqsanger.gz pairs", and the five libraries are in it.

   ![The collection opened in the history. It shows RYC with five pairs, CKB-S1 with one pair and CKB-S2 with one pair](images/s2.8-groups.png "Three groups, one for each phage")

Groups tell later tools which samples belong together, for example treated and untreated ones. Here, they keep each library's phage attached to its files, and you will soon see it in every file name.

## 3. Check every library at once

FastQC reads one sequencing file and reports on its quality. MultiQC puts many FastQC reports on one page. Each of your files has three names, such as RYC, B-VC and forward. FastQC uses only the last one, so 14 reports would share two names. First you join the three into one, `RYC_B-VC_forward`.

1. <a id="s3.1"></a>In the bar on the left, click **Tools**. Type `flatten` in the search box and click **Flatten collection**. Under **Input Collection**, check that `Libraries by phage` is chosen. Leave the rest as it is and click **Run Tool**.

   > **Expected result:** The history has a new item that ends in "(flattened)", described as "a list with 14 fastqsanger.gz datasets".

   Your grouped collection is still there. The new item holds the same files under longer names.

2. <a id="s3.2"></a>Type `fastqc` in the search box and click **FastQC**. Under **Raw read data from your current history**, an orange box says that no datasets are available, because Galaxy is looking for single files. Click the folder icon (**Dataset collection**) beside it. Check that the flattened collection is chosen, and click **Run Tool**.

   > **Expected result:** The history has two new items with 14 datasets each, one ending in Webpage and one in RawData. After a few minutes both are done: they turn green, and their progress bars disappear.

   > **Likely mistake:** A FastQC item is red. At least one of its jobs failed, often because the server was too busy.
   >
   > **Recovery:** Do this step once more. In step [3.4](#s3.4), choose the new green item. If a MultiQC item is red, repeat steps [3.3](#s3.3) and [3.4](#s3.4).

3. <a id="s3.3"></a>Type `multiqc` in the search box and click **MultiQC**. Under **Which tool was used generate logs?**, choose **FastQC / Falco**. Then click **Insert FastQC or Falco output**.

   > **Expected result:** A gray bar appears in the form, with the title "1: FastQC or Falco output".

4. <a id="s3.4"></a>Under the new bar is another orange box. Click the icon with two folders (**Dataset collection**) beside it. Open the list and choose the FastQC item that ends in RawData. Click **Run Tool**.

   > **Expected result:** The history has two new items that start with MultiQC, one ending in Webpage and one in Stats. Within a minute both are done: they turn green, and the turning circle in front of their numbers disappears.

   ![The MultiQC form with FastQC / Falco chosen as the tool and the FastQC RawData collection chosen as the input](images/s3.4-multiqc-form.png "MultiQC needs the raw data, not the web pages")

   > **Likely mistake:** The orange box stays, or the list has no item that ends in RawData. FastQC ran on the grouped collection, and this form doesn't offer results that are in groups.
   >
   > **Recovery:** Repeat step [3.2](#s3.2) and choose the collection that ends in "(flattened)". If there is none, start at step [3.1](#s3.1).

5. <a id="s3.5"></a>In the history, find the MultiQC item that ends in Webpage. Click the eye icon on it (**View**). The report opens in the middle of the page. Scroll down in it to the table General Statistics.

   > **Expected result:** The table has 14 rows, one for each file, and a column called GC.

   ![The table General Statistics. GC content, forward then reverse: 7-LMG 61 and 65 percent, 6-LMG 48 and 50, B-VC 39 and 40, D3rd-VC 39 and 39, D101-VC 39 and 39, S-VC 39 and 40, VC-L 39 and 39](images/s3.5-general-statistics.png "Average GC content of each file")

   The column Seqs counts reads in millions, so it shows 0.0 M for files this small.

> **Question:** The published genomes have these GC contents: RYC 39.0%, CKB-S1 61.4% and CKB-S2 46.0%. FastQC rounds its averages down, so 39.0% in the table can mean anything up to 39.9%. Do the five RYC libraries agree, as you expected? Which files don't fit their label?
>
> <details>
> <summary>Solution</summary>
>
> All ten RYC files show 39% or 40%, close to the RYC genome. Three files don't fit well. The reverse reads of 7-LMG have 65%, where 61.4% is expected. Both files of 6-LMG are too high, with 48% and 50% where 46.0% is expected.
>
> </details>

Two different things are behind these values. One is the sequencer. It made more mistakes in the reverse reads, above all near their ends, and many of them put a G or C in place of another letter. In 7-LMG that lifts the GC content by almost four points. In the RYC libraries the difference is about half a point. So judge a library by its forward reads.

The other can't be seen in a table of averages. An average is too high if all the reads are a little high, but also if most reads fit and some come from another genome. To tell these apart, look at how the values are spread.

## 4. Look at the spread

For every file, MultiQC draws how many reads have each GC content. Reads from one small genome make one hump around the value of that genome. A second hump means that some of the reads are different.

1. <a id="s4.1"></a>Click **Tools** in the bar on the left to close the tool panel, so that the report has room for its own menu. In that menu, under FastQC, click **Per Sequence GC Content**.

   > **Expected result:** You see a plot with 14 lines. The GC content is along the bottom, and the share of reads goes up the side.

   The colors show how FastQC graded each file, not which library it is. You don't need them.

2. <a id="s4.2"></a>Look at the RYC libraries first. On the right edge of the report is a column of icons. Click the crossed-out eye (**Hide**). Choose **Show only matching samples**, type `RYC` in the box and press Enter. Click **Apply**, then close the panel with the cross at its top (**Close**).

   > **Expected result:** Ten lines are left, close together. Each has one hump, with its highest point at 39% or 40%. A few have a thin tail to the right that stays below 1%. The title of the plot still says 14 lines.

   ![The GC plot with only the ten RYC lines. They lie close together and have one hump, with the highest point at 39 or 40 percent. A few have a thin tail between 50 and 65 percent that stays below 1 percent](images/s4.2-ryc-lines.png "The ten files labeled RYC")

   This is what a library looks like when most of its reads come from one genome. A thin tail can be bad reads, a little foreign DNA or both, and the plot doesn't say which.

3. <a id="s4.3"></a>Now the other two libraries. Click the crossed-out eye (**Hide**) again and click **Clear all**. Type `LMG` in the box, press Enter, click **Apply** and close the panel.

   > **Expected result:** Four lines are left, two for 7-LMG and two for 6-LMG.

   ![The GC plot with four lines. Two have one tall hump each, between 62 and 67 percent. The other two have a tall hump between 45 and 49 percent and a low one between 60 and 68 percent](images/s4.3-four-lines.png "The files of 7-LMG and 6-LMG")

> **Tip:** You can also read each line as numbers. In the history, click the FastQC item that ends in RawData, then the eye icon (**View**) of one file. Under "Per sequence GC content" is the number of reads for each percentage. With one hump, the numbers rise and fall once. Try it with the files of these two libraries.

> **Question:** Use the averages from [step 3.5](#s3.5) to work out which lines belong to which library. Does either library look like more than one phage? Where could the extra reads come from, and what would settle it?
>
> <details>
> <summary>Solution</summary>
>
> The two lines with one tall hump on the right are 7-LMG, which looks like one phage. The other two are 6-LMG. Their tall hump is near 46%, where CKB-S2 belongs, but they have a second, low hump between 60% and 68%. In numbers, `CKB-S2_6-LMG_forward` goes from 347 reads at 46% down to 25 at 57%, and up again to 58 at 63%.
>
> The low hump is where 7-LMG has its tall one. So a good guess is that some of the DNA in 6-LMG is from CKB-S1. But any other DNA with a similar GC content would make the same hump. To test the guess, compare the reads with the CKB-S1 genome and see how many match.
>
> </details>

4. <a id="s4.4"></a>See what the researchers wrote. Open the [archive record of sample 6-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034152) and read the line Description. The archive calls the sample LMG-6.

> **Question:** Does the record agree with what you saw?
>
> <details>
> <summary>Solution</summary>
>
> Yes. It says that the sample "was contained two phage DNA (CKB-S1, CKB-S2)" and that their ratio is 11.6 to 88.4. The mixture was known, but the short label CKB-S2 doesn't mention it. Someone who had only the spreadsheet would have missed it.
>
> We also compared the forward reads with the three published genomes, outside Galaxy. In 6-LMG, 82% matched only CKB-S2 and 17% matched only CKB-S1. That looks like more CKB-S1 than the record says, but both can be right. The CKB-S1 genome is 1.4 times as long, so each copy gives about 1.4 times as many reads. Corrected for that, the reads give 13 to 87. This is a likely explanation, because the record doesn't say how its ratio was measured.
>
> The published CKB-S2 genome probably came from this same library, so the match with CKB-S2 proves little. The match with CKB-S1, which has its own library, is the stronger evidence.
>
> </details>

## What you can and can't conclude

You can conclude:

- **The five RYC libraries look alike.** All ten files have one hump, with its highest point at 39% or 40%, and the RYC genome has 39.0%.
- **Library 6-LMG doesn't look like one genome.** It has two humps in both the forward and the reverse reads. The archive record says why: the sample holds two phages. Before you put a genome together from it, separate the reads or expect two genomes.

You can't conclude:

- **That a library is pure because it has one hump.** The RYC library S-VC has one hump and only a thin tail near 50%. Yet 9% of its forward reads match none of the three phages, and about four in ten of those match published genomes of *V. coralliilyticus*, the bacterium that these phages infect. The tail near 60% is from B-VC and is mostly reads of poor quality.
- **Which organism the DNA comes from.** GC content is a hint, not a name. Without the record, or a comparison with a genome, CKB-S1 would still be a guess.
- **How much of each phage there is.** You can't read the ratio from the height of the humps.
- **Where the mixture came from.** The record describes the sample itself as a mixture, which points to a time before the library was made. CKB-S1 and CKB-S2 also come from the same place, four days apart. The plot can't show any of this.

The archive links all five RYC libraries to one sample and doesn't explain how they differ, so don't call them replicates.

## Use your own data

**If you aren't sure that your links are open,** paste one into a private browser window. If the download starts without a password, Galaxy can use it. Public archives give such links.

**If your files are on your computer or behind a login,** download them first if you need to. Then:

1. In Galaxy, click **Upload**, then **Upload from Computer**, then **Browse Files**, and choose your files.
2. Switch on **Create a collection from these files** and type a name for the collection.
3. For paired files, set **Collection Type** to **List of Pairs**. Galaxy pairs the files in the order of the list, so check the preview.
4. Click **Start**. From section 3 on, the steps are the same.

This gives you a list without groups. The GTN tutorial [Using dataset collections](https://training.galaxyproject.org/training-material/topics/galaxy-interface/tutorials/collections/tutorial.html) explains other kinds of collections.

**If you have links, choose your headers.** These are the ones you will need most:

| Your column holds | Header | Notes |
|---|---|---|
| Links to single files | `URI` | One table row for each sample |
| Links to paired files | `URI 1` and `URI 2` | Forward reads first. Two table rows for each sample |
| Sample names | `List Identifier` | No two may be the same |
| Groups and names | `Outer List Identifier` and `Inner List Identifier` | Put the group column first |
| File format | `File type` | For example `fastqsanger.gz`. Without this column, Galaxy works it out |

For the full list, click **Download workbook.** in [step 2.4](#s2.4) and open the second sheet. If you fill in that workbook, save it with its first sheet in front, because Galaxy reads the one in front.

**Check your headers before the import:**

- Galaxy looks for the words it knows anywhere in a header. It takes a column called Sample type or Cell type for the file format, and Genome size for the reference genome. Rename such columns, for example to Material or Cells.
- Sample names that are only numbers, such as 1 or 204, stop the upload in Galaxy 26.2 with "An internal server error occurred". Put a letter in front, as in S1.

**Check your links and names**, because Galaxy won't notice if two links are swapped, a name is beside the wrong link or a file type doesn't fit. Count the table rows too.

**Flatten before MultiQC** if your files are in pairs or groups. A plain list of single files doesn't need it.

**Stop and find out more** if a library has two humps and you expected one genome. The GTN tutorial [Quality and contamination control](https://training.galaxyproject.org/training-material/topics/sequence-analysis/tutorials/quality-contamination-control/tutorial.html) shows how to find out which organisms are in it. Counting humps only suits samples that should hold one small genome. Gut or soil samples hold many genomes and RNA libraries hold many genes, so more than one hump can be normal there.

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
