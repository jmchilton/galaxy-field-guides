---
title: "Turn an analysis into a report you can run again, with Orbit"
tease: "Tell Galaxy's agent Orbit to find the genes that change when milk glands start to make milk, and to repeat it on other cells. You read the results, write the findings, and decide what the report may say."
draft: true
---

When a mouse gives birth, its mammary glands start to make milk. The gland has two main kinds of cells. Luminal cells make the milk. Basal cells lie around them and help to squeeze it out. [Fu and others](https://doi.org/10.1038/ncb3117) measured gene expression in both, from pregnant mice and from mice that were giving milk (lactating). Do basal cells change in the same way as luminal cells?

You will find the genes that change most clearly in luminal cells and write down what you see. Then you turn your notes into a workflow, which asks the same question of the basal cells and writes a report.

This page does the same analysis as the guide [One analysis, two cell types](/guides/notebook-to-workflow/), with the same files, tools and settings. There you work in Galaxy yourself. Here you tell Orbit what to do, and it works in Galaxy for you. It is quick at the computing. What the results mean, and whether a report is ready to send, is still your decision. So this page often asks you to stop and think before you send the next message.

## 1. Get ready

- Set up Orbit, if you haven't used it yet: [Do a guide with Orbit](/orbit/).
- Make a new, empty folder on your computer. You don't need to download any files.
- Open Orbit in this folder. It greets you and then waits for a message.
- Sign in to Galaxy in your browser too, on the same server and with the same account as in Orbit. You will look at results there, and run one tool yourself.

Send the messages on this page one at a time, and wait for the answer before you go on. Orbit words its answers differently each time, but the numbers have to be the ones on this page. Yours may show more decimals.

Two messages hold sentences of ours that should be yours. They are in a solution, so that you write your own first.

## 2. Meet the data

The comparison of pregnant with lactating mice is already done, once for each kind of cell. Each result is a table with a row for each gene. A third file holds the expression values behind both. You start with the luminal table and the expression values.

You need four of the table's eight columns. Galaxy's tools call them by number: `c4` is column 4.

| Column | Header | What it holds |
|---|---|---|
| 2 | SYMBOL | The short name of the gene |
| 4 | logFC | The change (log fold change), pregnant minus lactating, on a log2 scale. Each step of 1 doubles the difference |
| 7 | P.Value | How surprising the data would be if the gene really changed by 1.5 times or less. Small is surprising |
| 8 | adj.P.Val | The P value, adjusted because thousands of genes were tested at once |

> **Question:** The gene *Csn1s2b* carries the plan for a protein in milk. Do you expect more of it in pregnancy or in lactation? Which sign should its logFC have? Write your answers down.
>
> <details>
> <summary>Solution</summary>
>
> You would expect more of it in lactation. In pregnant minus lactating, a gene that is higher in lactation gets a negative number.
>
> Test the direction like this, with a gene you know, in every table you are given.
>
> </details>

The message names `tools/fetch`, a part of Galaxy that keeps the link of each file. You will need these links in section 7. Orbit may ask you before it runs a command on your computer. Read the command, and say no if it does something you didn't ask for.

```orbit
direction
```

Each file has 15,805 lines: one with the names of the columns, and 15,804 genes. Orbit may count only the genes.

This took about a minute and a half in our runs. *Csn1s2b* has a logFC of about -8.6. Does the sign fit what you wrote down? A logFC of -8.6 is a difference of about 390 times, because doubling 8.6 times gives 2<sup>8.6</sup>. You didn't tell Orbit that this table is about luminal cells only, so it may speak of the whole gland.

> **Likely mistake:** A download failed. The number 504 means that the server with the files was too slow.
>
> **Recovery:** The message tells Orbit to start again in a new history. If it gives up, wait a while and tell it to try once more. Deleting the red file isn't enough here, because it would still change a name in your workflow later.

## 3. Find the genes that change most clearly

Eight small tools lead from the two files to two short tables and a heatmap. The next message asks for the first four. Filter keeps the genes with an adjusted P value below 0.01. With this cutoff, expect at most about 1 in 100 of the genes you keep to be false alarms, which means that they really change by 1.5 times or less.

```orbit
count
```

Orbit doesn't start a tool yet. It shows its settings and an ID that starts with `prop-`, and asks you to type `/approve` and this ID. Do so. Orbit then shows a table with the exact run, and asks whether you approve it. This happens once for each tool, and sometimes Orbit proposes two tools together.

**Compare each table with your message before you say yes:**

1. **Filter** has the condition `c8<0.01` and 1 header line.
2. **Compute** has `c4<0`, which is true for genes that are higher in lactation.
3. **Datamash** groups by column 9 and counts.
4. **Sort** has column 7 and ascending order, because small P values are the clearest. Its style has to be `gennum`, Galaxy's short name for the general numeric sort. Any other style sorts values such as `3.8e-15` wrongly, and gives no message.

If something is wrong, say no, and tell Orbit what to change. If you see in Galaxy that a tool has finished, and Orbit is silent, send "Galaxy has finished. Go on with what I asked you."

The four tools together took between four and five minutes in our runs, and other servers can be slower. At the end, 1,610 genes should pass: 669 are higher in pregnancy and 941 in lactation. Write these numbers down, because you need them for your notes.

### Run one tool yourself

The next tool takes the first 20 genes of the sorted list. Orbit 0.9.1 can't start this one, because the name that Galaxy uses for it has a space in it. So run it in Galaxy yourself:

1. Open the history Mammary gland: pregnancy to lactation with the link in Orbit's first answer. If the page is empty, you aren't signed in: sign in to Galaxy and open the link again. At the top of the page, click **Switch to this history**. If this button is gray, you are in this history already.

   > **Expected result:** The panel on the right has the name of this history and six green items.

2. In the bar on the left, click **Tools**, if the list of tools isn't open. Type `select first` in the search box, and click **Select first** lines from a dataset. If there is a second one with "(head)" at the end, leave it alone.

   > **Expected result:** A form opens in the middle. It says version 1.0.2.

3. Fill in the form:

   - **Select first**: `20`
   - **from**: Genes by P value
   - Switch on **Dataset has a header**. Without it, the header counts as a line and you get 19 genes.

   Click **Run Tool**.

   > **Expected result:** The history has a new item that starts with Select first. After a short time it is green.

4. Click the pencil icon (**Edit attributes**) of the new item. Type `Top 20 genes` under **Name** and click **Save**.

   > **Expected result:** The item is called Top 20 genes. A click on its name shows that it has 21 lines.

   Take care to spell the name in this way. Orbit looks for it.

Then tell Orbit how to go on:

```orbit
top
```

This time Orbit proposes three tools. Check these settings:

1. **Join two Datasets** has Top 20 genes and Normalised counts as its inputs, each with column 1. This column holds the number of the gene, which is how Galaxy matches the rows.
2. **Cut** has the columns `c2,c12-c23`, the name of the gene and the 12 samples.
3. **heatmap2** computes z-scores on rows, has no clustering, and makes a PNG. A notebook can't show a PDF as a picture.

These three took about four minutes. The first of the 20 genes is *Csn1s2b*, and the last is *Scd1*.

## 4. Read the heatmap

Open the heatmap with Orbit's link. It has a row for each of the 20 genes, and a column for each of the 12 samples. The letters after MCL1 stand for the samples, two mice for each group:

| Cells | Virgin | Pregnant | Lactating |
|---|---|---|---|
| **Basal** | DG, DH | DI, DJ | DK, DL |
| **Luminal** | LA, LB | LC, LD | LE, LF |

The colors come from a z-score: how many standard deviations a sample is from the average of its row, over all 12 samples. The key in the picture says which color is high. Orbit chooses the colors, so yours may differ from the [picture in the guide](/guides/notebook-to-workflow/#s2.8).

> **Question:** Where is *Csn1s2b* highest? And can you tell from the heatmap whether the cells make more of *Csn1s2b* or of *Egf*? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> It is highest in LE and LF, the luminal cells of lactating mice. You can't compare it with *Egf*. Each row has its own scale, so a strong color says "a lot for this gene" and nothing about other genes.
>
> </details>

```orbit
heatmap
```

## 5. Write down what you found

A Galaxy Notebook is a page that belongs to your history. It holds your text beside the results. Galaxy has recorded how each result was made, and the next section uses that.

The next message has the question, the data and the samples in it. It also needs what you found, and only you can write that.

> **Question:** What did you find in the luminal cells? Write two or three sentences. Say how many genes pass the cutoff, how many of them are higher in lactation, and which gene changes most clearly.
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> We wrote: "Of the 1,610 genes that pass, 941 are higher in lactation. Csn1s2b, a gene for a milk protein, changes most clearly." These two sentences are at the end of the message. Replace them with yours before you send it.
>
> ```orbit
> notebook
> ```
>
> </details>

Open the notebook with Orbit's link. It should show your text, the two tables, the heatmap and your sentences, in this order. In the text that Orbit shows you, each result is a line such as `history_dataset_as_table(…)`. This line tells Galaxy to show the result in that place.

## 6. Turn the notebook into a workflow

A workflow is a list of steps that Galaxy can run on other files. Galaxy starts at the results in your notebook and follows them back to the files that they came from. The steps on the way become the workflow.

> **Question:** How many inputs and how many tools will the workflow have? And suppose your notebook showed only the heatmap. Which two tools would be missing then?
>
> <details>
> <summary>Solution</summary>
>
> It has two inputs, which are your two files, and eight tools. The one that you ran yourself is among them, because Galaxy recorded it too.
>
> Compute and Datamash would be missing. They made Genes by direction, and the heatmap doesn't need that table.
>
> </details>

```orbit
workflow
```

Compare Orbit's table with your answer. Filter leads to all three results, and only Compute and Datamash lead to Genes by direction alone.

If Orbit proposes a test run of the workflow, say no. You run it in the next section.

## 7. Ask the same question of basal cells

Now the workflow repeats sections 3 and 4 for you. It needs one new file, the table of the basal cells. The expression values already hold the samples of both kinds of cells.

> **Question:** The workflow has two inputs, Differential expression table and Normalised counts. Your history will hold three files that you imported. Which file belongs in which input this time?
>
> <details>
> <summary>Solution</summary>
>
> Basal differential expression table goes into the input Differential expression table. Normalised counts goes into the input of that name. The old luminal table isn't used, although it has the very name of the first input.
>
> </details>

```orbit
basal
```

**Before you approve the run, read Orbit's table.** For each input, look at the name of the dataset and at the end of its link. The link of the basal table ends with `limma-voom_basalpregnant-basallactate`, and the link of the expression values with `limma-voom_normalised_counts`. No dataset may be there twice. The table that opens after `/approve` shows only IDs, so compare these with the ones in Orbit's links.

> **Likely mistake:** The wrong file is in an input. Galaxy accepts it, all jobs end well, and the report looks normal.
>
> **Recovery:** Say no to the run, and tell Orbit which dataset belongs in which input. If the run is already done, have it done again, with the right files, into another new history.

This took between two and three minutes in our runs. At the end, Orbit should count eight jobs, and none that failed.

## 8. Read the new report

Galaxy has made a report from your notebook, with the results of this run. Read it in Galaxy, before you ask Orbit about it:

1. Open the run with Orbit's link. Galaxy calls a run of a workflow an invocation. Near the top, it says "8 of 8 jobs complete."
2. Click the tab **Inputs**. Basal differential expression table must stand beside Differential expression table, and Normalised counts beside Normalised counts.
3. Click the tab **Report**, and scroll down through it. Above each table is a row of column numbers that starts at 0. The tools count from 1.

> **Question:** Read the whole report from the top, and compare each sentence with the tables. Would you send this report on as it is? Which parts did the new run refresh? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> No. Nothing under "What I found" is about this report. It says that 941 genes are higher in lactation, and the table in the same report says 115. These sentences are your own, about the luminal cells.
>
> The run refreshed the two tables and the heatmap. What you typed was copied word for word. Galaxy can't know that a sentence was about other data, and doesn't warn you.
>
> The title, the question, the direction of the change and the samples are still right. But the report doesn't say which cells it is about.
>
> </details>

```orbit
report
```

Orbit should find the same two false sentences. It may be stricter than you about others. In our runs it said that the tables alone can't show that each sample came from another mouse, or what the P values tested. That is right, but both come from the study and are true. If you disagree about a sentence, look at the tables of the report.

## 9. Compare basal and luminal cells

> **Question:** Do basal cells change like luminal cells? Compare the number of genes, their direction and the 20 names in the second table of the report. In luminal cells, 1,610 genes pass, and 941 of them are higher in lactation. The luminal names, from A to Z, are *Acacb*, *Atp2b2*, *Ceacam10*, *Cidea*, *Csn1s2b*, *Ddah1*, *Egf*, *Elovl5*, *Elovl6*, *Ggt1*, *Pmvk*, *Ppl*, *Rbp1*, *Scd1*, *Slc25a1*, *Slc30a2*, *Slc34a2*, *Slc39a4*, *Slc39a8* and *St6gal1*.
>
> <details>
> <summary>Solution</summary>
>
> | Compared | Luminal cells | Basal cells |
> |---|---|---|
> | Genes that pass | 1,610 | 274 |
> | Higher in lactation | 941 (58%) | 115 (42%) |
> | First gene | *Csn1s2b* | *Igfbp6* |
>
> The results differ. In luminal cells, most of the genes that pass are higher in lactation. In basal cells, most are lower. Only *Csn1s2b* is in both lists of 20.
>
> </details>

> **Question:** What belongs under "What I found" in the report of the basal cells? Write it. Say how many genes pass, how many of them are higher in lactation, and which gene changes most clearly. Add one sentence that compares this with the luminal cells.
>
> <details>
> <summary>Solution, and the message to send</summary>
>
> We wrote: "Of the 274 basal genes that pass, 115 are higher in lactation. Igfbp6 changes most clearly. With the same cutoff, 1,610 genes pass in luminal cells, and 941 of them are higher in lactation." The sentence about luminal cells names them, so nobody can take its numbers for basal ones.
>
> Did you write that basal cells change less, or that fewer genes change? The numbers can't show that. Write "fewer genes pass the cutoff". The next section says why.
>
> Replace our sentences in the message with yours before you send it.
>
> ```orbit
> correct
> ```
>
> </details>

There are two reports to correct, and Orbit does both. The first is the report of this run. Galaxy keeps the original and makes an edited copy, so use Orbit's link to find yours again. The second is the text in the workflow, from which Galaxy makes the report of every later run.

## What you can and can't conclude

> **Question:** The gene *Hmgcr* passes the cutoff in luminal cells, and not in basal cells. Does that show that it responds differently in the two? What does it mean if a gene is in neither list? And does the smaller number of genes show that basal cells change less? Write your answers down before you go on.
>
> <details>
> <summary>Solution</summary>
>
> No. Being on one list only doesn't show a difference:
>
> | Cells | logFC of *Hmgcr* | Adjusted P value | Passes 0.01? |
> |---|---|---|---|
> | Luminal | -1.7 | 0.00005 | Yes |
> | Basal | -1.2 | 0.012 | No |
>
> It goes the same way in both, and would pass a cutoff of 0.05 in both.
>
> A gene in neither list may still change. The P values test for a change of more than 1.5 times, so a gene that measures less can't pass, even if its change is real.
>
> The number of genes that pass doesn't show how much the cells change either. It also depends on how exactly the changes are measured.
>
> </details>

```orbit
limits
```

Orbit writes its section into `notebook.md`, a file in your folder. That is Orbit's own notebook, not the Galaxy Notebook from section 5. Read it as you would read a colleague's draft, and correct it. It should agree with these points:

- **Genes change in both kinds of cells.** With the same cutoff, 1,610 genes pass in luminal cells and 274 in basal cells.
- **The number of genes alone doesn't show that basal cells change less.**
- **A gene in one list only may respond in the same way in both.** To find genes that respond differently, you need a test that compares the two changes directly.
- **A gene in neither list may still change.**

The guide has [the full list of limits](/guides/notebook-to-workflow/#what-you-can-and-cant-conclude). One of them matters for the task below: a few luminal cells may be in the basal samples, so *Csn1s2b* may be high there because of them.

## Use your own data

You can do the same with your own files: do the analysis once, show the results you care about in a notebook, and let Orbit extract the workflow. If you want to use this workflow for other tables, go through [Use your own data](/guides/notebook-to-workflow/#use-your-own-data) in the guide first. A wrong column often gives no message, only wrong results.

Then keep the order of this page: test the direction with a gene you know, write the findings yourself, check each input by its link, and compare every sentence of a new report with its tables. What Orbit reads goes to the company that runs its language model. Don't use it for data that mustn't leave your institution, such as data from patients.

> **Your turn:** Of the basal genes that pass the cutoff, a colleague asks for the 20 that rise most from pregnancy to lactation. She wants the largest changes, not the smallest P values. Work it out first: which step of the workflow has to change, and which setting? Should the order be ascending or descending? And which sentences in the report won't be true any more? Write it down. Then send the message and compare. When Orbit proposes the run, check the two inputs as in section 7.
>
> ```orbit
> largest
> ```
>
> <details>
> <summary>Check your answer</summary>
>
> - **The step:** only Sort, which now has column 4 in place of 7. The order stays ascending, because genes that are higher in lactation have a negative logFC.
> - **The genes:** the first three are *Csn1s2b*, *Tnni2* and *2610028H24Rik*, and the last is *Tppp3*. If *Muc4* is first, you have the genes that fall most, because the order is descending.
> - **The counts:** Genes by direction still has 159 and 115.
> - **The sentences:** "Which genes change most clearly" and "the 20 genes with the smallest P values" were right in both reports so far. Now they aren't. The new text has to say that these are the genes that rise most among those that pass the cutoff. The same goes for the text in the workflow.
>
> This took about four minutes in our run. Open the new report and read it from the top. Is every sentence true, and is anything missing? In our run, Orbit also took out that the test was for a change of more than 1.5 times, because it couldn't confirm this from the tables. It is true, so we would put it back. And *Csn1s2b* may be first partly because of luminal cells in the samples. Orbit didn't mention that.
>
> </details>
