---
title: Compare ESM-2 and BLOSUM62 ranks with Orbit
tease: Work through a fabricated mask and ranking example, then ask Orbit to help interpret the saved avGFP fluorescence comparison.
draft: true
---

Use the [reader guide](/guides/esm2-avgfp-scoring/) to do the exercise yourself, or use these messages to check your reasoning with Orbit. This draft uses only fabricated values and a saved aggregate from standalone inference. Leave Galaxy disconnected and skip Galaxy sign-in, uploads and workflow submission. The Orbit conversation itself has yet to be run.

## Get the saved report

Download the [checked aggregate](/guides/esm2-avgfp-scoring/files/esm2-heldout-result.json). Before the first message, put only this JSON in the working folder Orbit can read and keep its name `esm2-heldout-result.json`. If the session accepts pasted text only, paste the JSON as data with the message under [Check the frozen cohort](#check-the-frozen-cohort). The report contains the real correlations, so leave them until the last turn. You can open the same report and check the answers yourself if you cannot give Orbit the file.

## Locate the mask

With `BOS` at index zero, write down the mask index for residue 3. Subtract the fabricated reference logit from the fabricated alternate logit before sending the message.

```orbit
mask
```

## Compare the toy ranks

Rank the four scores `1, −1, 1, 3` and four fluorescence values `2, 1, 3, 4` separately. Keep both lists in A–D order. Decide what happens to the two score ranks that would otherwise occupy places 2 and 3.

```orbit
ranks
```

## Check the frozen cohort

Find the planned counts and the checked counts in the aggregate. Decide which number counts sites and which counts measured substitutions. Ask Orbit to show where it found the numbers and the checksum.

```orbit
coverage
```

## Interpret the comparison

Write down both correlations and their difference from the aggregate. Compare your numbers and interpretation with Orbit's reply.

```orbit
compare
```

<details>
<summary>Check your answer</summary>

The saved result covers 48 sites and 215 measured substitutions. With ties averaged, ESM-2 was about −0.00347 and BLOSUM62 was about +0.23661. ESM-2 had 16 tied rows, BLOSUM62 had 215 tied rows and the measurements had zero. The difference was −0.24009. The coverage checks support this comparison on the frozen avGFP set. The ESM-2 ranks had almost no observed association with fluorescence here.

</details>
