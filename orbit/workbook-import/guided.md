---
title: "Checking seven phage libraries from a lab spreadsheet, with Orbit"
tease: "Tell Galaxy's agent Orbit to import a lab's sequencing files and run the quality checks. You check the spreadsheet, compare the libraries, and decide which ones to trust."
draft: true
---

*Vibrio coralliilyticus* is a bacterium that makes corals sick. Researchers in Japan looked in seawater from Okinawa for viruses that attack it, and [described three](https://doi.org/10.1016/j.margen.2017.06.005). Viruses that infect bacteria are called phages. These three are named RYC, CKB-S1 and CKB-S2.

Imagine that the lab has sent you its data as a spreadsheet of links. Before you put together a genome from each library, you want to know two things. Do libraries with the same label look alike? Does any library look like more than one phage?

This page asks the same questions as the guide [From a lab spreadsheet to organized data](/guides/workbook-import/), with the same files and tools. There you work in Galaxy yourself. Here you tell Orbit what to do, and it works in Galaxy for you. It can't know whether the lab's sheet is right, and it's your decision which libraries to use. So this page often asks you to stop and think before you send the next message.

## 1. Get ready

- Set up Orbit, if you haven't used it yet: [Do a guide with Orbit](/orbit/).
- Make a new, empty folder on your computer. Download these two spreadsheets and put them there: [phage_lab_sheet.xlsx](/guides/workbook-import/files/phage_lab_sheet.xlsx) and [phage_sheet_with_a_mistake.xlsx](/guides/workbook-import/files/phage_sheet_with_a_mistake.xlsx).
- Open Orbit in this folder. It greets you and then waits for a message.

Send the messages on this page one at a time, and wait for the answer before you go on. Orbit words its answers differently each time, but the numbers have to be the ones on this page. Yours may show more decimals.

## 2. Meet the samples

A sequencing library is a set of short DNA pieces made from one sample. The sequencer reads the letters of each piece, and each result is called a read. Here, it read every piece from both ends. So every library has two files: **forward** reads and **reverse** reads.

Open `phage_lab_sheet.xlsx` in your spreadsheet program. Each row is one library, with links to its two files. The files are on Zenodo, a public archive. Galaxy will fetch them, so don't download them yourself.

> **Question:** How many libraries and how many files are in the sheet? Which libraries have the same phage?
>
> <details>
> <summary>Solution</summary>
>
> Seven libraries with two files each make 14 files. Five libraries are labeled RYC: B-VC, D101-VC, D3rd-VC, S-VC and VC-L. CKB-S1 has only 7-LMG, and CKB-S2 has only 6-LMG.
>
> </details>

> **Question:** GC content is the share of G and C among the four DNA letters, and each genome has its own typical value. How do you expect the average GC contents of the libraries with the same phage to compare with each other?
>
> <details>
> <summary>Solution</summary>
>
> Single reads vary, because some parts of a genome hold more G and C than others. But the averages should be close. If one stood out, you would doubt its label or its purity.
>
> </details>

```orbit
sheet
```

Orbit reads the sheet on your computer and changes nothing. Compare its numbers and its groups with yours.

## 3. Check a spreadsheet before an import

Galaxy can import every file in a spreadsheet at once, without an agent. It goes by the headers, and it knows only its own:

| Your column holds | Header that Galaxy knows |
|---|---|
| The group of a sample | `Outer List Identifier` |
| The name of a sample | `Inner List Identifier` |
| Links to forward reads | `URI 1` |
| Links to reverse reads | `URI 2` |

A URI is a link, and an identifier is a name. Galaxy also knows `File type`. It leaves out a column that it doesn't know, and gives no message.

> **Question:** Which headers of the lab's sheet do you have to change, and to what?
>
> <details>
> <summary>Solution</summary>
>
> | Header in the lab sheet | Change it to |
> |---|---|
> | `Phage` | `Outer List Identifier` |
> | `Library` | `Inner List Identifier` |
> | `Forward reads` | `URI 1` |
> | `Reverse reads` | `URI 2` |
>
> `File type` can stay. Galaxy doesn't need the collection date and the isolation site for this import, so they can stay too.
>
> </details>

A colleague has already made such a copy, `phage_sheet_with_a_mistake.xlsx`. Open it and read its headers.

> **Question:** How many of the files would Galaxy import from the colleague's sheet? What is the cause?
>
> <details>
> <summary>Solution</summary>
>
> Only seven of the 14. The fourth header is still `Reverse reads`, not `URI 2`. Galaxy doesn't know that header, so it leaves out all the reverse reads. Nothing turns red, so you only notice if you count.
>
> </details>

```orbit
mistake
```

Orbit should find the same header and the same number of files. If it doesn't, open both sheets and compare them again.

## 4. Import the files

Orbit imports in another way than a person in Galaxy's window, so it doesn't need the new headers. But you still have to say what is a group, what is a name, and which files are a pair. The message asks for a **nested collection**. A collection is a set of files that Galaxy handles as one item, and in a nested one the samples are in groups.

The message also names `tools/fetch`, a part of Galaxy that keeps the link of each file. Orbit may ask you before it runs a command on your computer. Read the command, and say no if it does something you didn't ask for.

```orbit
import
```

This took between two and three minutes in our runs. If you see in Galaxy that the import has finished, and Orbit is silent, send "Galaxy has finished. Go on with what I asked you."

Compare Orbit's table with the lab's sheet. It needs 14 rows. Each library has to stand beside its own phage. Every link that ends in `_1.fastq.gz` has to be forward, and every link that ends in `_2.fastq.gz` reverse. Galaxy and Orbit know nothing about the experiment, so they can't find a wrong label in the lab's sheet.

> **Likely mistake:** A download failed. Galaxy shows the import job as finished, but the collection is red and empty. This happened in one of our runs. The number 504 means that the server with the files was too slow.
>
> **Recovery:** The message tells Orbit to look for this and to try again. If it gives up, wait a while. Then tell it to delete the failed collection and to import the files again.

> **Likely mistake:** Orbit asks you to approve a run of `__DATA_FETCH__`. Galaxy refuses to run this tool on its own, so the import can't work this way.
>
> **Recovery:** Don't approve it. Tell Orbit that it may import the files with Galaxy's API (tools/fetch) from the shell. If it still doesn't, import them yourself with [section 2 of the guide](/guides/workbook-import/#2-import-the-spreadsheet), in a history called `Phage libraries`. Then go on here with section 5.

> **Question:** What would the collection look like with the library outside and the phage inside?
>
> <details>
> <summary>Solution</summary>
>
> You would get seven groups with one phage in each. The outer name makes the groups.
>
> </details>

## 5. Check every library at once

FastQC reads one sequencing file and reports on its quality. MultiQC puts many FastQC reports on one page. Each of your files has three names, such as RYC, B-VC and forward. FastQC uses only the last one, so 14 reports would share two names. That is why the message first asks for the names to be joined, which Galaxy calls flattening.

```orbit
quality
```

Orbit doesn't start a tool yet. It shows its settings and an ID that starts with `prop-`, and asks you to type `/approve` and this ID. Do so. Orbit then shows a table with the exact run, and asks whether you approve it. This happens three times, once for each tool.

**Compare each table with your message before you say yes:**

1. **Flatten collection** has `Libraries by phage` as its input. If the table shows a value for joining the names, it is `_`.
2. **FastQC** has the version 0.74+galaxy1 and the flattened collection as its input.
3. **MultiQC** has the version 1.35+galaxy8 and the RawData collection of FastQC as its input, not the web pages.

If something is wrong, say no, and tell Orbit what to change. The three tools together took between four and five minutes in our runs, and other servers can be slower. If Orbit is silent after Galaxy has finished, tell it so, as in section 4.

At the end, Orbit shows a table with 14 averages. The published genomes have these GC contents:

| Phage | GC content of the genome |
|---|---|
| RYC | 39.0% |
| CKB-S1 | 61.4% |
| CKB-S2 | 46.0% |

> **Question:** Do the five RYC libraries agree, as you expected? There is no fixed limit, so use the RYC files as your measure: which other files are further from their published value than any RYC file?
>
> <details>
> <summary>Solution</summary>
>
> | Library | Forward | Reverse |
> |---|---|---|
> | RYC B-VC | 39% | 40% |
> | RYC D101-VC | 39% | 39% |
> | RYC D3rd-VC | 39% | 39% |
> | RYC S-VC | 39% | 40% |
> | RYC VC-L | 39% | 39% |
> | CKB-S1 7-LMG | 61% | 65% |
> | CKB-S2 6-LMG | 48% | 50% |
>
> The RYC libraries agree. All ten files are at most one point above the RYC genome. Three other files are further off: the reverse reads of 7-LMG, and both files of 6-LMG.
>
> In 7-LMG, the sequencer is probably the cause. We compared the reads with the published genome, outside Galaxy. The reverse reads have more mistakes, above all near their ends, and these seem to raise the GC content. So use the forward reads here to judge an average. In 6-LMG the forward reads are too high as well, so look for another cause.
>
> </details>

## 6. Look at the spread

An average is too high if all the reads are a little high, but also if most reads fit and some come from another genome. To tell these apart, look at how the values are spread. Do this in Galaxy yourself, before you ask Orbit:

1. Open the MultiQC report with the link that Orbit gave you, and sign in to Galaxy if it asks you to. If the tool panel is open, click **Tools** in the bar on the left to close it, so that the report can show its menu.
2. In that menu, under FastQC, click **Per Sequence GC Content**. You see one line for each file. Its height shows roughly what share of the reads has each GC content.
3. On the right edge of the report, click the crossed-out eye (**Hide**). Choose **Show only matching samples**, type `RYC` in the box and press Enter. Click **Apply**, then close the panel with the cross at its top (**Close**). Look at the ten lines that are left.
4. Click the crossed-out eye (**Hide**) again and click **Clear all**. Type `LMG` in the box, press Enter, click **Apply** and close the panel. Look at the four lines that are left.

Reads from one small genome usually make one hump. A second hump is a reason to look closer. In the thin tails, small bumps below 1% can be bad reads, a little foreign DNA or both.

> **Question:** Does any library look like more than one phage? If one does, where could the extra reads come from? Can the plot alone prove it? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> The RYC lines each have one hump, highest at 39% or 40%. The two lines with one tall hump on the right are 7-LMG, which looks like one phage.
>
> The other two lines are 6-LMG. Their tall hump is near 46%, where CKB-S2 belongs, but they have a second, low hump between 60% and 68%. That is where 7-LMG has its tall one. So a good guess is that some of the DNA in 6-LMG is from CKB-S1. But the plot can't prove it, because any other DNA with a similar GC content would make the same hump.
>
> The guide has [pictures of these lines](/guides/workbook-import/#4-look-at-the-spread).
>
> </details>

```orbit
spread
```

Orbit should first name the three files that you found in section 5. Then compare its table with these numbers:

| Files | Highest point | Another hump above 1% |
|---|---|---|
| All ten RYC files | 39% or 40% GC | None |
| 7-LMG forward | 63% GC | None |
| 7-LMG reverse | 65% GC | None |
| 6-LMG forward | 46% GC | At 63% GC, 1.9% high |
| 6-LMG reverse | 46% GC | At 67% GC, 1.8% high |

A hump can have more than one small tip, so Orbit may list a few more points close to these. The height of a hump is its highest point. It isn't the share of the reads that lie under it. If Orbit and you disagree about a hump, go by the plot.

Orbit may also give other reasons why the curves prove nothing, for example that the parts of one genome can differ in their GC content. That is right too.

> **Question:** The researchers described each sample in a public archive. If your idea about the extra reads is right, what should the records of 6-LMG and 7-LMG say? Write it down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> The record of 6-LMG should say that the sample holds DNA of CKB-S1 as well as CKB-S2. The record of 7-LMG should name only CKB-S1.
>
> </details>

```orbit
records
```

> **Question:** Do the records agree with the humps you saw?
>
> <details>
> <summary>Solution</summary>
>
> Yes. The record of 6-LMG says that the sample "was contained two phage DNA (CKB-S1, CKB-S2)" and that their ratio is 11.6 to 88.4. The mixture was known, but the short label CKB-S2 in the sheet doesn't mention it. The record of 7-LMG says nothing about a mixture, which doesn't rule one out.
>
> </details>

You can open the records yourself, of [6-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034152) and of [7-LMG](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034153), and check that Orbit copied the words correctly.

## What you can and can't conclude

> **Question:** Each RYC library has one hump. Does that show that they are pure? And do the heights of the humps of 6-LMG tell you how much of each phage there is? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> No, twice. Two genomes with a similar GC content make one hump together, so two strains of one species may not show. And the height of a hump doesn't show how much DNA is under it. The ratio comes from the archive record, not from the curves.
>
> </details>

```orbit
limits
```

Orbit writes its section into `notebook.md`, a file in your folder. Read it as you would read a colleague's draft, and correct it. It should agree with these points:

- **The five RYC libraries look alike.** All ten files have one hump, highest at 39% or 40%.
- **Library 6-LMG doesn't look like one genome.** Its forward and reverse reads both have two humps, and the archive record says why. Before you put a genome together from it, separate the reads or expect two genomes.
- **One hump doesn't show that a library is pure.** S-VC has one hump. Yet in 9% of its forward reads we found no DNA of the three phages, when we compared them outside Galaxy.
- **GC content is a hint, not a name.** Without the record, or a comparison with a genome, CKB-S1 would still be a guess.
- **The curves don't show how much of each phage there is,** or where the mixture came from.

The guide has [the full list of limits](/guides/workbook-import/#what-you-can-and-cant-conclude).

## Use your own data

Some mistakes in a spreadsheet give a wrong collection without a message: a group with two spellings, a name beside the wrong link, or two swapped links. Orbit may not notice them. So go through [Use your own data](/guides/workbook-import/#use-your-own-data) in the guide first. It also says when to stop and find out more about a library.

Then keep the order of this page: count your samples and files, tell Orbit what is a group and what is a name, compare its table with your sheet, and look at the curves before you ask what they mean. The links have to open without a password. What Orbit reads goes to the company that runs its language model. Don't use it for data that mustn't leave your institution, such as data from patients.

> **Your turn:** Another colleague wants the same seven libraries grouped by where the seawater was collected, not by phage. Work it out from `phage_lab_sheet.xlsx` first: which column makes the groups now, how many groups will there be, and which libraries will be in each? Write it down. Then send the message and compare.
>
> ```orbit
> by-site
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **The groups** come from the column Isolation site, and there are two.
> - **Bise, Okinawa** holds five libraries: B-VC, D101-VC, D3rd-VC, S-VC and VC-L.
> - **Sesoko, Okinawa** holds two: 7-LMG and 6-LMG.
>
> Look at the collection in Galaxy too. Orbit can read these numbers from your sheet before the files have arrived. A red collection, or one that is empty, means that a download failed.
>
> </details>
