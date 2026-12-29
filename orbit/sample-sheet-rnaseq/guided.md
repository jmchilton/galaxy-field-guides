---
title: "Which genes change when yeast loses CHD1? With Orbit"
tease: "Tell Galaxy's agent Orbit about four yeast samples and let it run the workflow. You check the samples, read the genes, and decide what they show."
draft: true
---

DNA in a cell is wrapped around proteins, in packages called nucleosomes. The protein Chd1 moves these packages while genes are being read. What happens to the other genes when a yeast cell has no Chd1?

This page asks the same question as the guide [Which genes change when yeast loses CHD1?](/guides/sample-sheet-rnaseq/), with the same four samples, workflow and settings. There you work in Galaxy yourself. Here you tell Orbit what to do, and it works in Galaxy for you.

Orbit is quick at the computing. It can't know which sample is which, and it may not tell you clearly when samples are mixed up. That is still your part, so this page often asks you to stop and think before you send the next message.

## 1. Get ready

- Set up Orbit, if you haven't used it yet: [Do a guide with Orbit](/orbit/).
- Make a new, empty folder on your computer. Download the workflow, [rnaseq_sample_sheet.ga](/guides/sample-sheet-rnaseq/files/rnaseq_sample_sheet.ga), and put it there.
- Open Orbit in this folder. It greets you and then waits for a message.

Send the messages on this page one at a time, and wait for the answer before you go on. Orbit words its answers differently each time, but the numbers have to be the ones on this page. Yours may show more decimals.

## 2. Meet the samples

| File | Cells | Condition | Replicate |
|---|---|---|---|
| SRR5085167 | Normal | `wt` | 1 |
| SRR5085168 | Normal | `wt` | 2 |
| SRR5085169 | *CHD1* deleted | `mut` | 1 |
| SRR5085170 | *CHD1* deleted | `mut` | 2 |

`wt` stands for wild type. The replicate number only tells the two samples of a group apart. The samples come from [Lee and others](https://doi.org/10.1093/nar/gkx321). For this training, the reads were cut down to 5% of the original, so that everything runs in minutes.

> **Question:** In the `mut` samples the gene *CHD1* is gone. How many reads of *CHD1* do you expect there? Write your answer down.
>
> <details>
> <summary>Solution</summary>
>
> None, or very few. A gene that isn't there can't make RNA. A sample with many *CHD1* reads can't be a deletion sample, whatever its label says.
>
> </details>

```orbit
predict
```

Orbit reads the workflow and lists its settings. It may name thresholds of 0.05 and 1, because these are the values in the workflow. You will choose looser ones, because this small dataset has little evidence for each gene. Compare what it says about *CHD1* with your own answer.

## 3. Describe the samples

A sample sheet is a set of files in Galaxy with a small table attached: one row for each sample, with columns that describe it. The next message asks for the sheet, and for the gene annotation, which says where each gene lies and what it is called.

The message names `tools/fetch`, a part of Galaxy that keeps the link of each file. Orbit's own way to upload doesn't. Orbit may ask you before it runs a command on your computer. Read the command, and say no if it does something you didn't ask for.

```orbit
sheet
```

Compare each row of Orbit's table with the table in section 2, and check that the link in each row ends with the name of the sample. Galaxy and Orbit know neither your experiment nor your lab book, so they can't find a wrong label.

> **Likely mistake:** Orbit says that a download failed or took too long. A number such as 504 means that the server with the files was too slow.
>
> **Recovery:** Wait a few minutes. Then tell Orbit to delete what failed and to import it again.

## 4. Choose the comparison and run

Two settings decide what is compared with what:

- **The design formula** says what explains the differences between the samples. `~ Condition` means "the condition does".
- **The reference level** is the condition you compare against. A gene with a positive change is higher than in the reference, and one with a negative change is lower.

> **Question:** You are going to use `wt` as the reference. Will the change of *CHD1* itself be positive or negative?
>
> <details>
> <summary>Solution</summary>
>
> Negative, because there is less *CHD1* RNA in `mut` than in `wt`.
>
> </details>

```orbit
run
```

Orbit doesn't start the workflow yet. It shows the settings and an ID that starts with `prop-`, and asks you to type `/approve` and this ID. Do so. Orbit then shows a table with the exact run, and asks whether you approve it.

**Compare this table with your message before you say yes.** These values have to be there: `~ Condition`, `wt`, `YER164W`, 0.1, 0.5 and true. If one is wrong or missing, say no, and tell Orbit what to change.

The workflow took between two and four minutes on our server, and can take longer on a busy one. Orbit looks at the jobs from time to time. When all have finished, it says so. If you see in Galaxy that they have, and Orbit is silent, send "Galaxy has finished. Go on with what I asked you."

At the end, Orbit should count 24 jobs, and none that failed. Don't ask about the genes yet.

## 5. Check the samples before the genes

A mix-up of samples gives no message, and every job ends well. So look at the samples first.

```orbit
check
```

The table shows the reads of *CHD1* in each sample, corrected for how deeply the sample was sequenced. These are called normalized reads. YER164W is the systematic name of *CHD1*.

> **Question:** Are your samples in order? Does *CHD1* fit the condition in every row, as you predicted in section 2? And does any sample have the same numbers as another one?
>
> <details>
> <summary>Solution</summary>
>
> | sample | Condition | normalized reads of YER164W | same numbers as |
> |---|---|---|---|
> | SRR5085167 | wt | 15.9 | no other sample |
> | SRR5085168 | wt | 28.0 | no other sample |
> | SRR5085169 | mut | 0 | no other sample |
> | SRR5085170 | mut | 0 | no other sample |
>
> *CHD1* fits: some reads in `wt`, none in `mut`. The numbers in `wt` are small because the reads were cut down to 5%. No two samples are the same. You can go on to the genes.
>
> </details>

> **Question:** In another run, the two `wt` samples had 15.9 and 0 reads of *CHD1*, and the two `mut` samples 28.0 and 0. The list of genes was empty. What happened?
>
> <details>
> <summary>Solution</summary>
>
> The `wt` sample with 0 reads must come from deletion cells, and the `mut` sample with 28.0 from normal ones. One `wt` sample and one `mut` sample changed places. We did this on purpose, and didn't tell Orbit. It reported that no gene changes. It added that the check of *CHD1* didn't fit, but never said that samples look swapped. That is why you look at this table yourself.
>
> </details>

If your own table doesn't fit, stop here. Compare the sheet with section 2 again, and have Orbit make a new one.

## 6. Read the list of genes

```orbit
genes
```

Orbit should count 14 genes. Open the table in Galaxy too, with the link that Orbit gives you, and compare a few rows. In one of our runs, Orbit wrote a wrong ID for a gene while it copied a table. Galaxy had the right one.

The log2 fold change is the change in `mut` compared with `wt`. 1 is twice as much, -1 is half, -2 is a quarter. The adjusted p-value says how surprising a difference this large would be if the gene didn't change at all, corrected because thousands of genes were tested at once.

> **Question:** Which of the 14 genes are higher without *CHD1*? Is there more *PHO84* RNA in cells without *CHD1*, or less, and by how much? What would its log2 fold change be with `mut` as the reference? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> - Two genes are higher, *BNA4* and *BAT2*. They have a positive sign. The other twelve are lower.
> - There is less *PHO84* RNA, because the sign is negative and `wt` is the reference. -1.95 is close to -2, so there is about a quarter as much.
> - About +1.95. The cells are the same, and only the question is turned round. You would get the same list if all labels were swapped by mistake. The list alone can't tell the two apart, but the table in section 5 can.
>
> </details>

```orbit
signs
```

If Orbit and you disagree, go by the signs in Galaxy's table and by which condition is the reference.

***CHD1* is on the list too,** with a log2 fold change of about -7.2. Don't turn this number into a ratio. You saw 0 reads in both `mut` samples, and 0 has no log2 value. The tool uses a small number in its place. What you can say is that there were reads in `wt` and none in `mut`.

## What you can and can't conclude

> **Question:** The gene *ENO2* isn't on the list. Does that mean it doesn't change? And what could it mean if the whole list were empty? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> *ENO2* has an adjusted p-value of about 0.02, which passes. Its log2 fold change of about -0.26 doesn't, because it has to be above 0.5 or below -0.5. So *ENO2* may well change, by about a sixth.
>
> An empty list can mean that labels or files are mixed up, or that no gene passes these thresholds. With few samples or few reads, real changes often don't. It may also be true that hardly anything changes, but an empty list alone can't show it.
>
> </details>

```orbit
limits
```

Orbit writes its section into `notebook.md`, a file in your folder. Read it as you would read a colleague's draft, and correct it. It should agree with these points:

- **In these samples, the cells without *CHD1* have less *PHO84* RNA,** about a quarter of the normal level.
- **The list doesn't show that the missing *CHD1* is the reason.** The two groups may differ in something else too. Four of the genes, *PHO84*, *PHO5*, *VTC3* and *VTC4*, are switched on when yeast is short of phosphate. So perhaps the `wt` cells had less phosphate. This is our guess, and these data can't test it. Did Orbit think of a reason like this?
- **A gene that isn't on the list may still change.** There was too little evidence, or the change was too small for the thresholds.

The guide has [the full list of limits](/guides/sample-sheet-rnaseq/#what-you-can-and-cant-conclude), with sources.

## Use your own data

Some mistakes in the design of an experiment or in its tables give a wrong list without a message, and Orbit may not notice. So go through [Use your own data](/guides/sample-sheet-rnaseq/#use-your-own-data) in the guide first. It says what the count tables must look like, and when to stop.

Then keep the order of this page: tell Orbit your samples, choose the reference yourself, name a gene whose reads you can predict, and look at that gene before the list. What Orbit reads goes to the company that runs its language model. Don't use it for data that mustn't leave your institution, such as data from patients.

> **Your turn:** A colleague has made a sample sheet for the same yeast experiment. They got 13 genes, only one of them higher without *CHD1*. There is a mistake in the sheet, which is in the message below. Find it yourself, with the table in section 2. Decide too which reference level makes a positive change mean "higher without *CHD1*". Then send the message and compare.
>
> ```orbit
> colleague
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **What was wrong:** culture_2 and culture_4 had the same file, so one sample was there twice. SRR5085168, a normal sample, was missing.
> - **What to ask:** which of the two is SRR5085168. The file names can't tell you which culture was which.
> - **Reference level:** `normal`. A positive change means higher than in the reference, so the reference must be the cells that still have *CHD1*.
>
> Your colleague answers that it is culture_4. Send this message. When Orbit proposes the run, check that the reference level is the one you chose before you approve it.
>
> ```orbit
> corrected
> ```
>
> - **The samples now:** 15.9 and 28.0 reads of *CHD1* in the two `normal` samples, 0 in the two others, and "no other sample" in all four rows.
> - **Higher without *CHD1*:** *BNA4* and *BAT2*, as in your own run.
>
> </details>
