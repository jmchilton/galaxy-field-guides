---
title: Read a BRCA1 scoring comparison with Orbit
tease: Predict the scoring direction, trace the starting and tuned checkpoint roles, and interpret the saved aggregate from one retrospective BRCA1 comparison.
draft: true
---

What would convince you that a BRCA1 scoring report compares the same assay rows under two different checkpoints? Work out the score direction on fabricated values, then ask Orbit to read the saved comparison. Keep your own answers before copying each message.

For the conversation, put `LIVE-QUALIFIED-AGGREGATE.json` from the [reader guide](/guides/brca1-evo2-scoring/) in Orbit’s local working folder. Use the file as the sole data input. The reader guide also gives you the complete calculation and report activity for working on your own.

## Decide what a fair comparison needs

Write down what must match between the two predictors. Which input is supposed to differ?

```orbit
plan
```

Find the shared assay, assembly, allele sample and inference settings in the comparison you wrote. Keep the two checkpoint roles separate.

## Trace the checkpoint pair

Before you ask Orbit, assign the converted checkpoint and the two-step S288C output to the starting and tuned roles. Think about what would expose a swapped pair.

```orbit
lineage
```

Check the output labels and checkpoint digest prefixes against the recorded workflow. The response should distinguish its contract from a fresh inspection of Galaxy.

## Pick the sign

Two fabricated alleles share a reference mean of `−1.20`. Allele A has alternate mean `−1.50`. Allele B has alternate mean `−1.25`. Write each allele's delta and LOF rank score and decide which should rank first.

```orbit
pairing
```

> **Question:** Which change sorts first when larger ranking scores put loss of function first?
>
> <details>
> <summary>Solution</summary>
>
> Subtract the alternate mean from the reference mean. Allele A has delta `−0.30` and rank score `+0.30`. It sorts ahead of allele B, which has delta `−0.05` and rank score `+0.05`.
>
> </details>

## Confirm the class counts

Choose which original assay label is positive and which two make up the negative group. Predict how two alternate alleles could share a reference window.

```orbit
labels
```

Compare the class counts with the aggregate before asking for AUROC. Several alternate alleles can be scored against the same reference window. Use the class counts to work out how many positive–negative pairs enter one AUROC.

## Read the result

Before you see the values, write the subtraction that produces the reported change.

```orbit
result
```

Use the aggregate if a value or direction differs. A negative tuned-minus-starting value puts starting higher on this fixed sample.

## Describe what passed

Write a sentence you could send to a colleague. Include the cohort, the signed change, and one limit.

```orbit
limits
```

> **Question:** Could the full panel independently confirm this smoke by repeating the comparison on all its rows?
>
> <details>
> <summary>Solution</summary>
>
> The full panel contains the 84 rows used here. A retrospective run on that panel could describe ranking across those measured variants. Independent confirmation needs a separate evaluation that accounts for shared loci and overlapping windows.
>
> </details>

## Evidence for this draft

The six messages were rehearsed against a local empty fixture. Orbit read the saved counts and aggregate and ran no Galaxy workflow. The original run passed 31 of 32 answer checks. Independent review found the plan reply expressed the intended comparison in different words. A wording-only offline regrade of the same conversation passed 32 of 32. It ran zero Galaxy checks.

The operator's BRCA1 API run supplied the measured report. The Orbit rehearsal checked how to read that report. A live reader workflow and reader-ready Galaxy state grading still need separate evidence.
