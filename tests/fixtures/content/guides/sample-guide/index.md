---
title: "Sample guide: sort a table of fruit"
tease: A made-up guide that uses every pattern in docs/CONTENT.md. It exists so that the tests have something small to build.
date: 2026-12-03
draft: false
guide_id: sample-guide
guide_type: tutorial
topic: galaxy-interface
tags: [upload, tables]
level: Introductory
time_estimation: 15M
questions:
  - Which fruit is the heaviest?
objectives:
  - Upload a small table
  - Sort a table by a number
key_points:
  - A numeric sort and an alphabetical sort give different answers
requirements:
  - type: internal
    topic_name: introduction
    tutorials: [galaxy-intro-short]
follow_up_training:
  - type: external
    title: Galaxy Help
    link: https://help.galaxyproject.org/
edam_ontology: [topic_3077]
contributions:
  testing: [fixture-tester]
  funding: [fixture-grant, fixture-institute]
maintainers: [fixture-person]
version_history:
  - version: "1.0"
    date: 2026-12-03
    change: new
    summary: First version
redirect_from: [/guides/fruit/]
---

Five kinds of fruit were weighed. This guide loads the table into Galaxy and finds the heaviest one.

> **Background:** A history is the list of files on the right-hand side of Galaxy. Each step adds a file to it.

## 1. Load the table

Download [fruit.tsv](files/fruit.tsv). It has five rows and two columns.

1. <a id="s1.1"></a>In the Activity Bar, click **Upload**.
2. <a id="s1.2"></a>Drop `fruit.tsv` on the box, then click **Start**.

   > **Expected result:** One green dataset called `fruit.tsv` with 5 lines.

   ![The history panel with one green dataset named fruit.tsv](images/s1.2-history.png "The history after the upload")

   > **Likely mistake:** The dataset has one column. Galaxy didn't see the tabs.
   >
   > **Recovery:** Click the pencil icon, choose the type `tabular` and save.

<slot name="/gtn-faqs/sample_faq" />

## 2. Sort it

1. <a id="s2.1"></a>Open the tool **Sort**. In **on column**, choose `2`.

   - Leave the other settings as they are.
   - The order is descending.

2. <a id="s2.2"></a>Click **Run Tool**.

   > **Expected result:** Mango is on the first line, with 200 grams.
   >
   > | Fruit | Grams |
   > |---|---|
   > | mango | 200 |
   > | apple | 150 |

   > **Warning:** An alphabetical sort puts 90 above 200, with no message.

> **Question:** Why does an alphabetical sort put 90 first?
>
> <details>
> <summary>Solution</summary>
>
> It compares the first character, and `9` comes after `2`.
>
> </details>

> **Tip:** Click the column name in the preview to see the numbers faster.

## What you can and can't conclude

Mango is the heaviest fruit in this table. The table has one fruit of each kind, so it says nothing about mangoes in general.

## Use your own data

Any table with numbers in one column works. Stop if the column mixes units.

To try it, paste these lines. Tabs stand between the columns:

```text
fruit	grams	note
fig	50	

plum	60	  ripe
```

> **Your turn:** Find the lightest fruit without changing the file.
>
> <details>
> <summary>Check your answer</summary>
>
> It is the plum, with 60 grams.
>
> </details>
