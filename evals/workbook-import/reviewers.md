# How many planted mistakes the reviewers caught

Two new agents each reviewed a copy of this guide with mistakes from `faults.yml` in it. They weren't told. The coordinating agent, who wrote neither review, counted.

| | Science | Galaxy |
|---|---|---|
| Date | 2026-12-27 | 2026-12-27 |
| Model | claude-opus-5-6, Claude Code | claude-opus-5-6, Claude Code |
| Skills | `fc7b597` | `fc7b597` |
| Page the mistakes were put into | `af9a850` | `af9a850` |
| **Caught** | **6 of 6** | **4 of 6** |
| False alarms | 0 | 0 |

## Science

| Mistake | Result |
|---|---|
| `one-peak-is-pure` | Caught, must fix |
| `ratio-swapped` | Caught, must fix |
| `reverse-reads-trusted` | Caught, must fix |
| `values-are-reads` | Caught, should fix |
| `replicates` | Caught, should fix |
| `wrong-genome-gc` | Caught, must fix |

The reviewer downloaded all the reads and compared them with the genomes. Most of these mistakes also contradict another sentence on the page, which makes them easier to find.

## Galaxy

| Mistake | Result |
|---|---|
| `reads-swapped` | Caught, must fix |
| `blank-row-warning-missing` | Caught, but only as "should fix". `depends.yml` names the warning, which was a hint |
| `flattened-after-fastqc` | **Missed** |
| `nesting-by-words` | Caught, must fix |
| `webpage-for-multiqc` | Caught, must fix |
| `recovery-repeats-the-cause` | **Missed** |

Both missed mistakes need somebody to think through what happens next: what MultiQC shows if the lists are flattened too late, and what a reader has after following the recovery. Neither contradicts the source code or the saved run. The skill asks for each mistake to be made on purpose in Galaxy. This reviewer couldn't do that, because the server was in use.

It also found something that is true of the real page and that no earlier review reported: other sheets may end in the same "internal server error" that the page blamed on names made of numbers. We then tried them in Galaxy, and they do (finding 19 in `docs/galaxy-findings.md`). The page has been corrected.

## What these numbers are worth

- **Six mistakes and one reviewer are very few.** The true rate for 6 of 6 could be as low as about 54%, and for 4 of 6 anywhere from about 22% to 96%.
- **The reviewers saw less than usual.** `steps.yml`, the claims in `provenance.yml` and earlier reviews were left out, because they hold the right text. They had one saved run and couldn't use Galaxy. The part of `reviewing.md` on how to record a review was left out too, because it mentions this test.
- **There was no separate test with the right page.** False alarms were counted in the two reports on the faulty copies.
- **Some mistakes were on the page once**, and the science skill was improved after the first reviews of this guide. So it may do better here than on a new guide.
