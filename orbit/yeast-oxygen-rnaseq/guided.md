---
title: "Is ANB1 RNA more abundant in yeast after 90 minutes under argon? With Orbit"
tease: "Let Galaxy's agent Orbit take six yeast cultures from raw reads to gene counts. You decide whether a library with 21% assigned reads stays in, and read two genes before Orbit does."
draft: true
---

Does yeast have more *ANB1* RNA after 90 minutes under argon, a gas without oxygen? [Degreif and colleagues](https://pubmed.ncbi.nlm.nih.gov/28323063/) studied how yeast responds to limited oxygen. You'll compare three of their cultures kept in air with three exposed to argon.

One library poses a puzzle. The software that maps reads to the genome reports 96% mapped. The software that counts fragments for genes reports 21% assigned. Would you keep that library in the comparison?

This page asks the same questions as the guide [Is ANB1 RNA more abundant in yeast after 90 minutes under argon?](/guides/yeast-oxygen-rnaseq/), with the same files, workflow and settings. There you work in Galaxy yourself. Here you tell Orbit what to do, and it works in Galaxy for you. Which cultures you compare, which percentage answers your question and what the counts show is still your decision. So this page often asks you to stop and think before you send the next message.

## 1. Get ready

- Set up Orbit, if you haven't used it yet: [Do a guide with Orbit](/orbit/).
- Make a new, empty folder on your computer. You don't need to download anything into it. Galaxy gets the reads from the archive itself.
- Your Galaxy server needs an index of the yeast genome sacCer3 for the tool RNA STAR. We tested this page on our own server. [usegalaxy.org](https://usegalaxy.org) lists the index and the tools, but we haven't run it there.
- Allow about 3 GB in your Galaxy account.
- Open Orbit in your folder. It greets you and then waits for a message.

Send the messages on this page one at a time, and wait for the answer before you go on. Orbit words its answers differently each time, but the numbers have to be the ones on this page. Yours may show more decimals.

## 2. Choose the cultures

The study has 27 runs. These are nine of them, with their names in the [European Nucleotide Archive](https://www.ebi.ac.uk/ena/browser/view/PRJNA369411). BY stands for the strain, BY4742, kept in air. `ArgonST` is the short time under argon, 90 minutes, and `ArgonLT` is a longer one. The sequencer read both ends of each piece of RNA, so the archive has two files for each run: one ends in `_1` and one in `_2`.

| Run | Name in the archive |
|---|---|
| SRR5220175 | BY rep1 |
| SRR5220176 | BY rep2 |
| SRR5220177 | BY rep3 |
| SRR5220178 | ArgonST rep1 |
| SRR5220179 | ArgonST rep2 |
| SRR5220180 | ArgonST rep3 |
| SRR5220181 | ArgonLT rep1 |
| SRR5220182 | ArgonLT rep2 |
| SRR5220183 | ArgonLT rep3 |

> **Question:** Which runs do you need to compare 90 minutes under argon with air? How many files is that, and how many cultures? Make a table with a row for each culture: its run, `air` or `argon`, and its number.
>
> A colleague suggests treating BY rep1 and ArgonST rep1 as a pair, and the same for 2 and 3. What would you need to know before you do that?
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> You need the first six runs. They have twelve files, but they are only six cultures. The two files of a run hold the two ends of the same pieces of RNA, so they belong to one sample.
>
> To pair two cultures, you'd need a link in the experiment, such as two portions of one culture grown under different conditions. The records give three cultures for each group and no such link. So the number only tells the cultures of a group apart.
>
> The table is in the message:
>
> ```orbit
> samples
> ```
>
> </details>

Orbit reads the archive's records and the workflow, and changes nothing in Galaxy. Its list should have twelve files with 658,080,647 bytes together. It also explains the settings of the workflow. You choose them in section 5.

## 3. Bring the reads into Galaxy

The next message asks for the twelve files and for the gene annotation, which says where the exons of each gene lie. It names `tools/fetch`, the part of Galaxy that takes in files. Orbit may ask you before it runs a command on your computer. Read the command, and say no if it does something you didn't ask for.

Downloads from this archive often stop partway. A file that was cut short would look like a library with fewer reads. So the message asks Galaxy to compare each file with its checksum, which is a fingerprint of the complete file.

```orbit
import
```

Compare the sizes in Orbit's table with these, which are in bytes:

| Run | File `_1` | File `_2` |
|---|---:|---:|
| SRR5220175 | 45,902,503 | 47,457,205 |
| SRR5220176 | 47,776,385 | 49,545,888 |
| SRR5220177 | 52,795,660 | 55,659,058 |
| SRR5220178 | 68,590,831 | 70,308,066 |
| SRR5220179 | 58,435,611 | 60,854,542 |
| SRR5220180 | 49,335,795 | 51,419,103 |

The annotation `yeast.gtf` has 10,588,901 bytes. The import took six to eight minutes in our runs. If you see in Galaxy that all items are green, and Orbit is silent, send "Galaxy has finished. Go on with what I asked you."

> **Likely mistake:** Some files are red in Galaxy, with a message such as "Failed to fetch url" or "IncompleteRead". The archive refused the connection, or stopped before the file was complete. In our two runs this happened to one file and to four of the twelve.
>
> **Recovery:** Orbit should delete these files and import them again by itself. In our runs, all twelve were there after three tries at most. If Orbit gives up, wait half an hour and send "Import the files that are missing again, as before." Go on only when all twelve have the sizes in the table.

## 4. Keep the two files of a culture together

A sample sheet is a set of files in Galaxy with a small table attached: one row for each sample, with columns that describe it. Here each row holds two files, called `forward` and `reverse`.

> **Question:** Suppose the sheet had the `_1` file of one culture beside the `_2` file of another. Would counting the rows, the files or the labels show it? What do you have to look at?
>
> <details>
> <summary>Solution</summary>
>
> No. There would still be six rows, twelve files and three labels of each kind. You have to look at the names of both files in each row, and compare them with the name of the row.
>
> </details>

```orbit
sheet
```

Check each row of Orbit's table. The name of the row has to be in the names of both files, with `_1` as forward and `_2` as reverse. Then compare the condition and the replicate with your own table. Galaxy and Orbit don't know what happened to a culture, so they can't find a wrong label.

## 5. Set the comparison and run

The workflow trims the reads with fastp and maps them to the genome with STAR. Then featureCounts counts the fragments that belong to each gene, and DESeq2 compares the counts between the groups. A fragment is the piece of RNA that a pair of reads comes from.

For DESeq2 you choose two settings. The **design formula** names the columns of your sheet that explain the differences between the cultures. The **reference level** is the condition you compare against.

> **Question:** Your sheet has the columns `Condition` and `Replicate`. A formula starts with `~` and names the columns that it uses. What is yours, if you think of your answer to the colleague in section 2? And which reference level do you need, if a positive change should mean more RNA under argon? Write both down.
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> The formula is `~ Condition`. The numbers link no culture in air to one under argon, so `Replicate` has nothing to explain. The reference is `air`, because argon is then compared with it. Both are in the message:
>
> ```orbit
> run
> ```
>
> </details>

The other settings follow from these data:

- **sacCer3** is the build of the yeast genome that fits the annotation. The two use different names for the DNA of the mitochondria, so look only at genes in the nucleus. *ANB1* is one of them.
- **unstranded** counts a fragment in either direction. In these libraries, both directions gave about the same number of counts.
- The three outputs that are switched off aren't needed for this question.

Orbit doesn't start the workflow yet. It shows the settings and an ID that starts with `prop-`, and asks you to type `/approve` and this ID. Do so. Orbit then shows a table with the exact run, and asks whether you approve it.

**Compare this table with your message before you say yes.** It may name the inputs only by their IDs and the settings by numbers. The table in Orbit's answer just before it has the names. These values have to be there: `sacCer3`, `unstranded`, the formula and the reference from the solution above, 0.05 and 1, true for featureCounts, and false for the three outputs. If one is wrong or missing, say no, and tell Orbit what to change.

The workflow took about nine minutes on our server, and can take much longer on a busy one. If Orbit is silent after all jobs have finished, tell it so, as in section 3. At the end, Orbit should count 170 jobs. Galaxy skips 56 of them, because they belong to the outputs that you switched off. None should fail.

> **Likely mistake:** Some jobs fail with "Unspecified genome build". A table of genes can appear all the same.
>
> **Recovery:** Stop. Ask the people who run your server to check that the results of STAR carry the build sacCer3.

## 6. Follow one library

Before you read a gene, find out what became of the fragments. Three tools report numbers that look alike and count different things.

```orbit
trace
```

Orbit shows the numbers without a comment. This is what the columns count:

- `fastp-filtering_result_passed_filter_reads` counts single reads after trimming, in millions.
- `star-total_reads` counts pairs that went into STAR, in millions.
- `star-mapped_percent` is the share of these pairs with a place in the genome, and `star-uniquely_mapped_percent` the share with exactly one place.
- `featurecounts-Assigned` counts fragments given to a gene, in millions, and `featurecounts-percent_assigned` gives a percentage.

For SRR5220175 you should see 2.037814 million reads and 1.018907 million pairs, because two reads make a pair. 96.41% of the pairs are mapped, 46.13% to one place. 0.433782 million fragments are assigned, and the last column says 21.30%. The categories of featureCounts add up to 2,036,658, and the largest is `Unassigned_MultiMapping`. To get the counts of the other libraries, multiply by one million and round to a whole number.

> **Question:** Divide 433,782 first by 2,036,658 and then by 1,018,907. Which of the two answers "What fraction of the pairs entering STAR did we assign to genes?" Do the second one for the other five libraries too. Does SRR5220175 stand out enough to discard it? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> The first gives the 21.30% that featureCounts reports. The second, 42.57%, answers the question.
>
> | Run | Pairs into STAR | Assigned | Assigned, of the pairs |
> |---|---:|---:|---:|
> | SRR5220175 | 1,018,907 | 433,782 | 42.57% |
> | SRR5220176 | 1,066,835 | 438,790 | 41.13% |
> | SRR5220177 | 1,168,539 | 475,035 | 40.65% |
> | SRR5220178 | 1,517,136 | 638,317 | 42.07% |
> | SRR5220179 | 1,288,446 | 528,998 | 41.06% |
> | SRR5220180 | 1,083,346 | 486,620 | 44.92% |
>
> SRR5220175 lies within the range of the other five, from 40.65% to 44.92%. So keep it.
>
> A fragment that fits several places in the genome has an entry for each of them, and none of them is counted for a gene. There were 1,566,636 such entries. That is why the sum is larger than the number of pairs. All six libraries lose fragments in this way. So genes with nearly the same sequence as others have less evidence than the rest.
>
> </details>

```orbit
fraction
```

Compare Orbit's table and its decision with yours. If its percentages lie near 21%, it divided by the sum of the categories, and you should say so.

## 7. Read the change of ANB1

DESeq2 gives each gene a log2 fold change. 1 is twice as much, 2 is four times as much, and a negative number is less. `StdErr`, the standard error, says how uncertain this estimate is. `P-adj`, the adjusted P value, says how surprising the data would be if the gene didn't change at all, corrected because thousands of genes were tested.

The message asks Orbit to use the full table with 7,127 genes. The workflow also makes a short list of significant genes, and a gene can be missing there without being unchanged. YJR047C is the systematic name of *ANB1*.

```orbit
anb1
```

Orbit proposes this tool first, as it did with the workflow. Before you approve it, look for the condition `c1=='YJR047C'` and for 1 header line, and check that the input is **Annotated DESeq2 results table**.

You should see a log2 fold change of about 5.26, a standard error of 0.46 and an adjusted P value of about 4.16 × 10<sup>-27</sup>. The normalized counts are the counts of *ANB1* in each culture, corrected for how deeply it was sequenced and for its mix of RNA. Open Orbit's links and look at both tables in Galaxy too, because Orbit can make a mistake while it copies a number. In the table of normalized counts, YJR047C is about 5,160 lines down. Scroll until you reach it, or download the table and search for it in a text editor.

> **Question:** Is there more *ANB1* RNA under argon or less? Do all three argon cultures say so? 2<sup>5.26</sup> is about 38. How much would you trust this exact number? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> There is more. The reference is `air` and the sign is positive, and the counts agree:
>
> | Condition | Culture 1 | Culture 2 | Culture 3 |
> |---|---:|---:|---:|
> | Air | 3.26 | 1.09 | 8.10 |
> | Argon | 180.82 | 132.17 | 173.93 |
>
> Every argon value is larger than every air value, so the direction is well supported. The exact number is less certain. The counts in air are close to zero, so a few reads more or less there change the ratio a lot.
>
> </details>

Does this agree with the study? Its authors used other software, so compare the direction and not the exact number.

```orbit
study
```

Orbit should find +5.59 in cell G3579 of the study's workbook. The direction is the same as yours. Compare its other two answers with the solution above. This isn't a second experiment: the study's value comes from the same cultures.

## What you can and can't conclude

> **Question:** Do these data show that the cells make *ANB1* RNA faster under argon? And could the percentages in section 6 have shown you that two cultures had swapped labels? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> No, twice. More RNA can also come from a slower breakdown, and the counts can't tell the two apart. Mapping asks where a pair fits in the genome, and assignment asks whether it can be counted for a gene. Neither knows which culture was under argon.
>
> </details>

```orbit
limits
```

Orbit writes its section into `notebook.md`, a file in your folder. Read it as you would read a colleague's draft, and correct it. In our run it didn't say why the size of the change is uncertain, because the message doesn't ask for it. If that is missing in yours, add it. The section should agree with these points:

- **In this strain, *ANB1* RNA was more abundant after 90 minutes under argon** than in air, in all three cultures.
- **The size of the change is uncertain,** because there was almost no *ANB1* RNA in air, and there are three cultures for each group.
- **The data don't show why there is more.** Cells may make the RNA faster or break it down more slowly.
- **They don't say how the cells grow** during a longer time under argon.
- **Good percentages don't prove that the labels are right.** The guide [Which genes change when yeast loses CHD1?](/guides/sample-sheet-rnaseq/orbit/) shows how to find swapped labels.

The guide has [the full list of limits](/guides/yeast-oxygen-rnaseq/#what-you-can-and-cant-conclude).

## Use your own data

Go through [Use your own data](/guides/yeast-oxygen-rnaseq/#use-your-own-data) in the guide first. It says what to check about adapters, the genome, the direction of the library and the design before you run anything.

Then keep the order of this page: choose the samples from your records, check the files and the pairs, choose the formula from the way the experiment was done, follow the fragments, and only then read a gene. What Orbit reads goes to the company that runs its language model. Don't use it for data that mustn't leave your institution, such as data from patients.

> **Your turn:** The study reports a change for the gene *HEM13* (YDR044W) too. Write a message to Orbit that gets its numbers in the same way as for *ANB1*. Which table should it use, and what is the condition? What should Orbit keep to itself? Then compare your message with ours, and send one of them.
>
> <details>
> <summary>Our message</summary>
>
> ```orbit
> hem13
> ```
>
> </details>
>
> Decide for yourself: in which direction does *HEM13* change, and do all six counts fit? Which of the two log2 estimates, for *ANB1* or for *HEM13*, has the smaller standard error? Then ask Orbit:
>
> ```orbit
> compare
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **Direction:** there is more *HEM13* RNA under argon. The log2 fold change is about +2.75, and the study has +2.84 in cell G1112.
> - **Counts:** 63.10, 61.01 and 44.53 in air, and 377.64, 365.05 and 384.82 under argon. All six fit.
> - **Adjusted P value:** about 2.97 × 10<sup>-50</sup>.
> - **Standard error:** 0.18 for *HEM13* and 0.46 for *ANB1*. So the smaller change is the more precise estimate here. *HEM13* has more reads in air, so its ratio depends less on a few of them.
>
> </details>
