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

*Vibrio coralliilyticus* is a bacterium that makes corals sick. Researchers in Japan looked in seawater from Okinawa for viruses that attack it, and [described three](https://doi.org/10.1016/j.margen.2017.06.005). Viruses that infect bacteria are called phages. These three are named RYC, CKB-S1 and CKB-S2. The researchers sequenced them as seven small libraries and put the data in a public archive.

Imagine that this data has just reached you as a spreadsheet: seven rows and 14 links. Before you put together a genome from each library, you want to know two things. Do libraries with the same label look alike? Does any library look like more than one phage?

You will import the files into Galaxy, check all seven libraries at once, and look closer at the ones that don't fit. No command line is needed. Galaxy fetches the files from links that open without a password. For files on your computer or behind a login, see [Use your own data](#use-your-own-data).

## 1. Meet the samples

A sequencing library is a set of short DNA pieces made from one sample. The sequencer reads the letters of each piece, and each result is called a read. Here, it read every piece from both ends. So every library has two files: **forward** reads and **reverse** reads. Galaxy has to know which two files belong together, because later tools need both ends of a piece.

1. <a id="s1.1"></a>Download [phage_lab_sheet.xlsx](files/phage_lab_sheet.xlsx) and open it in your spreadsheet program.

   > **Expected result:** The sheet has one row of headers and seven rows of libraries. Five rows have the phage RYC, one has CKB-S1 and one has CKB-S2.

   Each row has links to the forward and the reverse reads. The files are on Zenodo, a public archive. Galaxy will fetch them, so don't download them yourself.

2. <a id="s1.2"></a>Sign in to a server with Galaxy 26.2 or later, such as [usegalaxy.org](https://usegalaxy.org). The panel on the right is your history, where Galaxy keeps your files and results. If it already holds files, click the plus sign (**Create new history**) at the top of the panel.

3. <a id="s1.3"></a>Click the pencil icon (**Edit**) beside the words "Unnamed history". Replace that name in the box with `Phage libraries` and click **Save**.

   > **Expected result:** The history panel has the title Phage libraries, and the history is empty.

> **Question:** GC content is the share of G and C among the four DNA letters, and each genome has its own typical value. Five of the libraries are labeled RYC. How do you expect their average GC contents to compare with each other?
>
> <details>
> <summary>Solution</summary>
>
> Single reads vary, because some parts of a genome hold more G and C than others. But the averages of the five should be close. If one stood out, you would doubt its label or its purity.
>
> </details>

## 2. Import the spreadsheet

Galaxy can import every file in a spreadsheet at once. It uses the headers to decide what each column means, and it doesn't know the ones this lab chose. So you first rename four of them. Two of the new headers give each file two names, the phage and the library, and Galaxy makes groups from the one whose column comes first.

In Galaxy 26.2, **Collections** in step 2.3 and **External Workbook** in step 2.4 react only to a mouse or a touch screen. If you use only a keyboard, ask somebody for these two clicks. We found nothing else on this page that needs a mouse.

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

   ![The right side of the table, with 14 rows. The links end in _1.fastq.gz and _2.fastq.gz by turns, and the last column, Paired Indicator, has 1 and 2 beside them](images/s2.6-fourteen-rows.png "Seven libraries, 14 files")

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

   ![The collection opened in the history. It shows RYC with five pairs, CKB-S1 with one pair and CKB-S2 with one pair](images/s2.8-groups.png "Three groups, one for each phage")

Groups tell later tools which samples belong together, for example treated and untreated ones.

## 3. Check every library at once

FastQC reads one sequencing file and reports on its quality. MultiQC puts many FastQC reports on one page. Each of your files has three names, such as RYC, B-VC and forward. FastQC uses only the last one, so 14 reports would share two names. First you join the three into one, `RYC_B-VC_forward`.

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

   ![The table General Statistics. GC content, forward then reverse: 7-LMG 61 and 65 percent, 6-LMG 48 and 50, B-VC 39 and 40, D3rd-VC 39 and 39, D101-VC 39 and 39, S-VC 39 and 40, VC-L 39 and 39](images/s3.5-general-statistics.png "Average GC content of each file")

   The column Seqs counts reads in millions, so it shows 0.0 M for files this small.

> **Question:** The published genomes have these GC contents: RYC 39.0%, CKB-S1 61.4% and CKB-S2 46.0%. Do the five RYC libraries agree, as you expected? There is no fixed limit, so use the RYC files as your measure: which other files are further from their published value than any RYC file?
>
> <details>
> <summary>Solution</summary>
>
> Yes, the RYC libraries agree. In the table, all ten files show 39% or 40%, at most one point above the RYC genome. Three other files are further off. The reverse reads of 7-LMG have 65%, where 61.4% is expected. Both files of 6-LMG are too high, with 48% and 50% where 46.0% is expected. The forward reads of 7-LMG, with 61%, are as close as the RYC files.
>
> In 7-LMG, the sequencer is probably the cause. We compared the reads with the published genome. The reverse reads have more mistakes, above all near their ends, and these seem to raise the GC content by almost four points. So use the forward reads here to judge an average. In 6-LMG the forward reads are too high as well, so look for another cause.
>
> </details>

## 4. Look at the spread

An average is too high if all the reads are a little high, but also if most reads fit and some come from another genome. To tell these apart, look at how the values are spread.

MultiQC draws one line for each file. Its height shows roughly what share of the reads has each GC content. Reads from one small genome usually make one hump, and a second hump is a reason to look closer.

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

> **Tip:** You can also read each line as numbers. In the history, click the FastQC item that ends in RawData, then the eye icon (**View**) of one file. The file takes the place of the report, so if you can read the plot, answer the question below first. Far down in the file, under "Per sequence GC content", are the values behind the line. The column is called Count, but FastQC weights the reads, so these aren't numbers of reads. With one hump, they rise and fall once, apart from small ups and downs in the tails.

> **Question:** Use the averages from [step 3.5](#s3.5) to work out which lines belong to which library. Does either library look like more than one phage? If one does, where could the extra reads come from? Can the plot alone prove it?
>
> <details>
> <summary>Solution</summary>
>
> The two lines with one tall hump on the right are 7-LMG, which looks like one phage. The other two are 6-LMG. Their tall hump is near 46%, where CKB-S2 belongs, but they have a second, low hump between 60% and 68%. The taller of these two lines, `CKB-S2_6-LMG_forward`, falls from about 11% at 46% GC to under 1% at 57%, and rises to nearly 2% at 63%.
>
> The low hump is where 7-LMG has its tall one. So a good guess is that some of the DNA in 6-LMG is from CKB-S1. But the plot can't prove it, because any other DNA with a similar GC content would make the same hump. To test the guess, compare the reads with the CKB-S1 genome and see how many match.
>
> </details>

4. <a id="s4.4"></a>Open the researchers' archive records of [sample 6-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034152) and [sample 7-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034153). The archive calls them LMG-6 and LMG-7. If a record opens in place of this page, use your browser's Back button to return. Only one record has a line called Description. Read it.

> **Question:** Do the records agree with the humps you saw?
>
> <details>
> <summary>Solution</summary>
>
> Yes. The record of 6-LMG says that the sample "was contained two phage DNA (CKB-S1, CKB-S2)" and that their ratio is 11.6 to 88.4. The mixture was known, but the short label CKB-S2 doesn't mention it. The record of 7-LMG says nothing about a mixture, which doesn't rule one out.
>
> We also compared the forward reads of 6-LMG with the three published genomes, outside Galaxy. In 82% of the reads we found DNA that, of the three, only CKB-S2 has. Another 17% hold DNA that only CKB-S1 has. The record's ratio is a little different, perhaps because each copy of the longer CKB-S1 genome gives more reads. The record doesn't say how it was measured.
>
> </details>

## What you can and can't conclude

You can conclude:

- **The five RYC libraries look alike.** All ten files have one hump, highest at 39% or 40%, and the RYC genome has 39.0%.
- **Library 6-LMG doesn't look like one genome.** Its forward and reverse reads both have two humps. The archive record says why: the sample holds two phages. Before you put a genome together from it, separate the reads or expect two genomes.

You can't conclude:

- **That a library is pure because it has one hump.** Two genomes with a similar GC content make one hump together, so two strains of one species may not show. The RYC library S-VC has one hump and only a thin tail near 50%. Yet in 9% of its forward reads we found no DNA of the three phages, and about four in ten of those hold DNA found in *V. coralliilyticus*, the bacterium that these phages infect.
- **Which organism the DNA comes from.** GC content is a hint, not a name. Without the record, or a comparison with a genome, CKB-S1 would still be a guess.
- **How much of each phage there is.** The height of the humps doesn't show the ratio.
- **Where the mixture came from.** The record describes the sample as a mixture, so it was probably there before the library was made. The plot can't show this.

The archive links all five RYC libraries to one sample and doesn't explain how they differ, so don't call them replicates.

## Use your own data

The 14 files of this guide have only 38 MB in all. Larger ones take longer. Check first that your account has enough space.

**If you aren't sure that your links are open,** paste one into a private browser window. The download should start without a password. The Galaxy server has to reach it too, so a link that works only inside your institute fails.

**If your files are on your computer or behind a login,** download them first if you need to. If the data are private, check that you may put them on this server. Then:

1. Click **Upload**, then **Upload from Computer**, then **Browse Files**, and choose your files.
2. Switch on **Create a collection from these files** and type a name for the collection.
3. For paired files, set **Collection Type** to **List of Pairs**. Galaxy takes the files two by two, in the order of the list. Check in **Pairing Preview:** that both names in each pair are from one sample, with the forward file (R1 or 1) first. If a pair is wrong, add any missing files and click **Name** above the list to sort it. Do this before **Start**, because the finished collection doesn't show the file names.
4. Click **Start**. With a list of pairs, go on at [step 3.1](#s3.1). With a plain list, open the tool panel with **Tools** in the bar on the left and go on at [step 3.2](#s3.2).

This gives you a list without groups, and it works with a keyboard alone.

**If you have links, choose your headers.** Galaxy reads only the sheet that was in front when the file was saved. The headers must be in its first row, from the first cell on. You will need these most:

| Your column holds | Header | Notes |
|---|---|---|
| Links to single files | `URI` | One link for each sample. Without a `List Identifier` column, Galaxy makes no collection |
| Links to paired files | `URI 1` and `URI 2` | Both links in one row, forward (R1 or 1) first. Galaxy goes by the order of the columns, not by the numbers. Put samples with only one file in a sheet of their own |
| Sample names | `List Identifier` | No two may be the same. If a sample has several pairs, such as one from each lane, call them S1_L1 and S1_L2. They stay separate samples |
| Groups and names | `Outer List Identifier` and `Inner List Identifier` | Put the group column first |
| File format | `File type` | Galaxy's own name for the format: `fastqsanger.gz` for most files that end in `.fastq.gz`, and `fastqsanger` if they aren't compressed. Without this column, Galaxy works it out |

**Check your sheet before the upload.** Galaxy often gives no message about these four mistakes:

| In your sheet | What Galaxy does | What to do |
|---|---|---|
| A group is in a merged cell, or only in the first row of its samples | It puts the other samples of all groups together in one group called None | Write the group in every row |
| A group has two spellings, such as treated and Treated, or a space at the end | It makes two groups | Use one spelling |
| A header is empty | It ignores all columns to the right of it | Write a header |
| One MD5 column stands beside paired links | It compares both files with the same MD5. One file ends up empty, but the collection turns green | Call the column Checksum |

Your other columns can stay. Galaxy ignores them, unless a header begins or ends with a word that it knows: name, info, tag, type, extension, genome, build, url, uri, MD5, SHA1, SHA256 or SHA512. So rename headers such as Strain name, Genotype, Genome size and even Urine. Checksum is a safe name for the checksums that sequencing centers often add, but Checksum (MD5) isn't.

**Check the table after the upload.** Repeat the checks of [step 2.6](#s2.6), because Galaxy won't notice swapped links, a name beside the wrong link or a wrong file type. In names such as `S1_R1_001.fastq.gz`, go by R1 (forward) or R2 (reverse), not by the 001. No cell should be empty. The words in brackets above the columns say what Galaxy made of your headers. If one stands above a column that you didn't mean for Galaxy, such as Hash (MD5), rename that column and upload again. With single links, expect one row for each sample and no Paired Indicator. In a long table, check that your last sample is at the end.

**Check the groups after the import,** as in [step 2.8](#s2.8). Count them, and the samples in each.

**If Galaxy 26.2 stops with a message,** it may not name the cause:

| Message | Usual cause | What to do |
|---|---|---|
| "Failed to find any URI" | The headers aren't in the first row, a header to the left of the links is empty, or the links have another header | Delete titles and empty rows above the headers, write the missing header, or correct the wrong one |
| "An internal server error occurred" | Paired links have no list identifier, there are more than two list identifiers, or a name, a group, a header or a value that Galaxy reads is only a number or a date | Correct the headers, put a letter in front of the number, as in S1, or rename the column |
| "Cannot read properties of undefined" | Galaxy doesn't know a file type, such as `fq.gz`, a column such as Genotype or SHA256 wasn't renamed, a link is missing, or a cell shows a text and hides the link behind it | Use Galaxy's own name for the file type, rename the column, or write the link itself in the cell |

**Flatten before FastQC** if your files are in pairs or groups.

**Stop and find out more** if you expected one genome and a library has two humps, or one hump in the forward reads that is far from the GC content of that genome. The GTN tutorial [Quality and contamination control](https://training.galaxyproject.org/training-material/topics/sequence-analysis/tutorials/quality-contamination-control/tutorial.html) shows how to find out which organisms are in it. Gut or soil samples hold many genomes and RNA libraries hold many genes, so more than one hump can be normal there.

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
