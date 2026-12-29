---
title: "How does matching airway cells change the estimate for CRISPLD2? With Orbit"
tease: "Tell Galaxy's agent Orbit to measure how a drug changes one gene in four cell lines, with two models. You match the samples, compare the two estimates, and decide which one to report."
draft: true
---

Dexamethasone is a steroid. [Himes and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC4057123/) grew airway smooth muscle cells from four people. They treated some cultures with the drug for 18 hours and others with a control that has no active drug. One of the genes they looked at is *CRISPLD2*.

Suppose the cells of one person already have more *CRISPLD2* RNA than the cells of another. How can you separate that difference from the response to the drug? And what happens to your estimate if you leave out who the cells came from?

This page asks the same questions as the guide [How does matching airway cells change the estimate for CRISPLD2?](/guides/airway-paired-rnaseq/), with the same files, workflow and settings. There you work in Galaxy yourself. Here you tell Orbit what to do, and it works in Galaxy for you. Which cultures belong together, and which result you report, is still your decision. So this page often asks you to stop and think before you send the next message.

## 1. Get ready

- Set up Orbit, if you haven't used it yet: [Do a guide with Orbit](/orbit/).
- Make a new, empty folder on your computer. Download these two files and put them there: the count tables, [airway-counts.zip](/guides/airway-paired-rnaseq/files/airway-counts.zip), and the workflow, [rnaseq_sample_sheet.ga](/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga). You don't need to unpack the zip file.
- Open Orbit in this folder. It greets you and then waits for a message.
- Allow about 1 GB in your Galaxy account, most of it for the gene annotation.

Send the messages on this page one at a time, and wait for the answer before you go on. Orbit words its answers differently each time, but the numbers have to be the ones on this page. Yours may show more decimals.

## 2. Match the samples

The study has 16 cultures. These are the names in its [public record](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE52778), with the number of each file. A name starts with the cell line, which stands for one person. `Dex` is dexamethasone, and `Alb` is albuterol, another drug.

| File | Name in the record |
|---|---|
| SRR1039508 | N61311_untreated |
| SRR1039509 | N61311_Dex |
| SRR1039510 | N61311_Alb |
| SRR1039511 | N61311_Alb_Dex |
| SRR1039512 | N052611_untreated |
| SRR1039513 | N052611_Dex |
| SRR1039514 | N052611_Alb |
| SRR1039515 | N052611_Alb_Dex |
| SRR1039516 | N080611_untreated |
| SRR1039517 | N080611_Dex |
| SRR1039518 | N080611_Alb |
| SRR1039519 | N080611_Alb_Dex |
| SRR1039520 | N061011_untreated |
| SRR1039521 | N061011_Dex |
| SRR1039522 | N061011_Alb |
| SRR1039523 | N061011_Alb_Dex |

> **Question:** You want to compare dexamethasone alone with no drug. Which files do you need? Make a table with a row for each file: its cell line, `dex` or `untreated`, and a number from 1 to 4 for the cell line. How often can you compare the drug with no drug in cells of the same person?
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> You need eight files. Leave out every culture that got albuterol, also those that got both drugs. You can compare four times, once for each cell line. The table is in the message below. If yours has other numbers for the cell lines, that is fine, as long as both cultures of a line have the same one. Use the numbers of the message, so that you can compare with this page.
>
> ```orbit
> samples
> ```
>
> </details>

Orbit unpacks the tables, looks at them and changes nothing in Galaxy. Each table should have 63,677 genes and a first line with the names `gene_id` and `count`. All eight should list the same genes. If they didn't, you couldn't compare them. Orbit also explains the settings of the workflow. You choose them in section 4.

## 3. Give Galaxy the samples

A sample sheet is a set of files in Galaxy with a small table attached: one row for each sample, with columns that describe it. The workflow calls its second column `Replicate`. Here it holds the number of the cell line.

The next message asks for the sheet and for the gene annotation, which adds a name to each gene ID. It names `tools/fetch`, the part of Galaxy that takes in files. Orbit may ask you before it runs a command on your computer. Read the command, and say no if it does something you didn't ask for.

```orbit
import
```

This took about three minutes in our runs. The annotation has 39 MB, and its server can be slower than it was for us. If you see in Galaxy that both items are green, and Orbit is silent, send "Galaxy has finished. Go on with what I asked you."

Compare each row of Orbit's table with your own. Each number from 1 to 4 has to be there twice, once with `dex` and once with `untreated`. A checksum is a fingerprint of a file. If it is the same in your folder and in Galaxy, the right file is behind the name. Galaxy and Orbit don't know who the cells came from, so they can't find a wrong number.

The annotation should have 2,828,317 lines, and its first lines name the build GRCh37. Galaxy itself shows about 2.9 million, because it only estimates the number for a large file.

> **Likely mistake:** Galaxy says that the annotation has about 135,000 lines, and that the file doesn't appear to be of the type gtf. Then it is still compressed. We saw this when the import didn't ask Galaxy to unpack the file.
>
> **Recovery:** Tell Orbit to delete it and to import it again with `auto_decompress` set to true. If the file has 2,828,317 lines and Galaxy still shows a warning about its type, you can go on.

## 4. Choose the model and run

The workflow uses the tool DESeq2. For each gene, it fits a model that explains the differences between the samples. The **design formula** says what the model may use. The last name in it is the one you compare, and names before it are other reasons for a difference. The **reference level** is the condition you compare against.

The message will also name a gene to check the samples with. The study reported that *CRISPLD2* rises with dexamethasone, so this gene can show you whether `dex` and `untreated` were swapped.

> **Question:** You want one common effect of the drug, and each cell line may start from its own level. Your sheet has the columns `Condition` and `Replicate`. What is your formula? And which condition is the reference, if a positive change should mean more RNA after the drug? Write both down.
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> `~ Replicate + Condition`. `Replicate` gives each cell line its own level, and `Condition` comes last because you compare the drug. The numbers are only labels here. Another number for each line would give the same result.
>
> The reference is `untreated`. Both are in the message:
>
> ```orbit
> matched
> ```
>
> </details>

Orbit doesn't start the workflow yet. It shows the settings and an ID that starts with `prop-`, and asks you to type `/approve` and this ID. Do so. Orbit then shows a table with the exact run, and asks whether you approve it.

**Compare this table with your message before you say yes.** These values have to be there: the formula and the reference from the solution above, `ENSG00000103196`, 0.05, 1 and true. If one is wrong or missing, say no, and tell Orbit what to change.

The workflow took about four minutes on our server, and can take longer on a busy one. If Orbit is silent after all jobs have finished, tell it so, as in section 3.

At the end, Orbit should count 24 jobs, and none that failed.

## 5. Check the samples

A mix-up of samples gives no message, and every job ends well. So look at the samples before the result.

```orbit
check
```

The table shows the reads of *CRISPLD2* in each sample, corrected for how deeply the sample was sequenced and for its mix of RNA molecules. These are called normalized reads. The last column says whether two samples have the same numbers for every gene, as they would if you had used one file twice.

> **Question:** Divide the `dex` value by the `untreated` value for each cell line. Do all four lines go in the same direction? In which line is the ratio smallest? Write your numbers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> | Cell line | Untreated | Dex | Dex divided by untreated |
> |---|---|---|---|
> | N61311 | 762.0 | 6,431.8 | 8.4 |
> | N052611 | 989.4 | 6,284.6 | 6.4 |
> | N080611 | 753.2 | 2,689.7 | 3.6 |
> | N061011 | 781.9 | 5,963.9 | 7.6 |
>
> All four rise, as the study reported, so the labels `dex` and `untreated` fit. The ratio is smallest in N080611. The response isn't equally large in every line. No two samples have the same numbers.
>
> </details>

## 6. Read the first estimate

DESeq2 puts the four lines together in one estimate, the log2 fold change. 1 is twice as much, 2 is four times as much. The standard error says how uncertain this estimate is. A small standard error means a precise estimate, if the model is right. The adjusted P value says how surprising the data would be if the gene didn't change at all, corrected because thousands of genes were tested.

```orbit
estimate
```

Compare Orbit's ratios with yours. The second table should have a log2 fold change of about 2.63, a standard error of 0.180 and an adjusted P value of about 4.72 × 10<sup>-46</sup>. The estimate means about 6.2 times as much RNA after the drug, because 2<sup>2.63</sup> is 6.2. **Write these three numbers down.**

Look at the table in Galaxy too, because Orbit can make a mistake while it copies a number. Sign in to Galaxy in your browser with the same account, and open Orbit's link to Annotated DESeq2 results table. Scroll down to ENSG00000103196, which was in row 54 in our run. The third column is the log2 fold change, the fourth the standard error, and the seventh the adjusted P value.

## 7. Leave out the cell line

Imagine that you had received the same eight files with only the labels `dex` and `untreated`. You can repeat that analysis: leave the sheet as it is, and take `Replicate` out of the formula.

**Before you send the message, predict what the run with `~ Condition` will give.** Will the normalized reads of a sample change? Will the log2 fold change, and will its standard error? In which direction? Write it down. The run itself will tell you whether you were right.

```orbit
unmatched
```

Compare the table with the message again before you say yes. This time the formula has to be `~ Condition`, and everything else as before.

This run took about as long as the first. When it has finished, check that only the formula differs. Otherwise you can't say what caused a difference. Open Orbit's links to the two runs in Galaxy, and click the tab **Inputs** in each. Both should show the same sheet, Lines and treatment, the same annotation and the same settings, apart from the formula.

Then ask for the numbers of the second run:

```orbit
second
```

> **Question:** Put the numbers of both runs side by side. Did the amount of RNA in any sample change? What happened to the estimate, and what to its standard error? Which of the two estimates would you report, and why? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> | Result | `~ Replicate + Condition` | `~ Condition` |
> |---|---|---|
> | log2 fold change | 2.63 | 2.70 |
> | Standard error | 0.180 | 0.261 |
> | Adjusted P value | 4.72 × 10<sup>-46</sup> | 2.23 × 10<sup>-22</sup> |
>
> The eight normalized values are the same, because both runs start from the same counts and correct them in the same way. The estimate changed by about 0.07. Its standard error grew by about 45%.
>
> Report the first one, because each cell line gave both a treated and an untreated culture. That is how the experiment was done, so you could choose this model before you saw a P value. The smaller P value isn't the reason.
>
> </details>

```orbit
explain
```

Compare Orbit's answers with the solution above, and above all its reason for the choice. A smaller standard error or a smaller P value isn't a reason, because a model that leaves out something important can give small numbers too.

## What you can and can't conclude

> **Question:** All four lines went up. Does that show that the cells of every person respond equally? And 1,011 genes are on the list of the first run, with a cutoff of 1 for the log2 fold change. Does the test show that each of them really changes more than twofold? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> No, twice. The model has one common effect for all lines, and you saw ratios from 3.6 to 8.4. And DESeq2 tests here whether a change differs from zero. The cutoff of 1 comes afterwards and only looks at the estimate. The true change of a gene on the list can be smaller than twofold.
>
> </details>

```orbit
limits
```

Orbit writes its section into `notebook.md`, a file in your folder. Read it as you would read a colleague's draft, and correct it. It should agree with these points:

- **In these four cell lines, *CRISPLD2* RNA was higher after dexamethasone,** about 6.2 times in the model that knows the lines.
- **The model estimates one common response.** It doesn't show that every person's cells respond equally.
- **The cells grew in a laboratory, and only RNA was measured.** This doesn't tell you what the drug does in a patient.
- **The list of significant genes comes from a test against zero** and then a cutoff for the size of the estimate. To look up one gene, use the full table.

The guide has [the full list of limits](/guides/airway-paired-rnaseq/#what-you-can-and-cant-conclude).

## Use your own data

A wrong number for a cell line gives no message, and neither does a wrong formula. Go through [Use your own data](/guides/airway-paired-rnaseq/#use-your-own-data) in the guide first. It says what the count tables must look like, and when a design can't answer your question at all.

Then keep the order of this page: match the samples from your records, choose the formula from the way the experiment was done, check the samples, and only then read the estimate. Use a formula with pairs only if your records name what the two samples of a pair share. What Orbit reads goes to the company that runs its language model. Don't use it for data that mustn't leave your institution, such as data from patients.

> **Your turn:** A colleague has typed the sheet for the same eight files again. It is in the message below. All `dex` and `untreated` labels are right, and there are four of each. Yet something is wrong. Find it with the names in section 2, and write down how you would repair it. Could you also have found it from the reads of *CRISPLD2* alone? Then send the message and compare.
>
> ```orbit
> colleague
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **What was wrong:** SRR1039513 has the number 3, but belongs to N052611, so it has to be 2. SRR1039517 has the number 2, but belongs to N080611, so it has to be 3. Each number was still there once with `dex` and once with `untreated`, so counting the rows doesn't show it.
> - **The check of the samples doesn't show it either.** It has no column for the cell line, and the reads fit `dex` and `untreated` in every row.
> - **The reads can't settle it.** The drug can move a value far from its control, and two similar values don't prove that the cells came from one person. Only the records of the study tell you.
>
> </details>
