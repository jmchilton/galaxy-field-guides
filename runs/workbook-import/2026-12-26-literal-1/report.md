# Literal read of "From a lab spreadsheet to organized data"

## Last step reached
The end: all 26 steps (1.1 to 5.3), every question, and the final "Your turn" task. The final collection matched "Check your answer" (two groups, Bise with 5 pairs, Sesoko with 2).

## Time per section (wall clock, busy machine)
| Section | Time | Note |
|---|---|---|
| 1 | 2.5 min | |
| 2 | 12 min | first import failed with a 504 after 3.5 min; redone |
| 3 | 6 min | import about 3.5 min (page: about two) |
| 4 | 43 min | about 22 min lost to the machine running out of memory; FastQC rerun |
| 5 | 4 min | |
| Your turn | 3 min | |
| Total | about 70 min | page says 1 h 15 min |

## Read twice
- 2.8 Recovery: "repeat from step 1".
- 4.3: a heading "FastQC or Falco output" is already there before you click Insert, so the expected result looks met too early. The part that appears is "1: FastQC or Falco output".
- 4.4: the folder icon is two folders here, not one.

## Departures
See departures.md. Guide-related: 1.3 (no visible "Name" label), 2.8 Recovery ("step 1"), 4.4 (icon), record name "LMG-6" vs "6-LMG".
Environment or archive: 2.8 (Zenodo 504, covered well by the page), 4.2 (out of memory, Galaxy restart, 3 of 14 FastQC jobs red).

## What I believe the result shows
The five RYC libraries look alike (GC 39 to 40%). 6-LMG has a main peak at 45 to 49% and a low second one at 60 to 68%, so it is not one genome. The second peak sits under the 7-LMG (CKB-S1) peaks, and the archive record says the sample holds CKB-S1 and CKB-S2 at 11.6 : 88.4. GC alone does not identify the DNA or give the ratio. I could not check the page's 82% / 17% read comparison.

## For the author
1. 2.8 Recovery: say "step 2.1", not "step 1".
2. 4.2 has no advice for a red FastQC item. A short "Likely mistake / Recovery" (run it again; in 4.4 pick the green RawData item) would have covered what happened to me. A word on a history that stops refreshing (red refresh icon) would help too.
3. 1.3: the box has no visible "Name" label. Say "replace Unnamed history in the top box".
4. 4.2 and 4.4: before you click the folder icon, an orange box says no datasets are available. One sentence would stop a reader thinking it went wrong.
5. The collection is grouped by phage but named "Phage libraries by isolate", and the last task groups by isolation site. "by phage" would be clearer.
6. 5.x: say that the archive record calls the sample LMG-6.
7. The "Didn't work?" links put the address field-guides.example.org in the issue text.

## Not tested / how I worked
- Spreadsheet edits were made with short openpyxl scripts, not a spreadsheet program. So 2.6, 3.1 and the final task have printed checks but no screenshots, and "saved with the help sheet in front" was not exercised.
- I did not tick the step boxes, use the report links, or try the arrow-icon tip.
- ./browser failed after the first command ("Unknown option: --config"), so I used ./b in this folder, the same session without that flag.
- While Galaxy was down I checked with curl whether its front page answered.
- Some failed clicks early on (Collections card, Run Tool, a dropdown option) were my tooling, not the guide, and are not listed.
- Screenshots of expected results are in browser-files/ (r*.png, final.png).
