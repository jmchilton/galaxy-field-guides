# Routes that no replay takes, at 1280x800

Scripts did this in the account of `2026-12-27-replay-3`, on the page of f2fcba7. The grouped collection was copied to a new history through Galaxy's API and not imported again.

## Step 3.4, the likely mistake and its recovery

- FastQC on `Libraries by phage` gives two green items, each "a nested list with 3 … dataset collections".
- After the click on **Dataset collection**, the MultiQC form still shows "No datasets with txt elements available". So the orange box under the new bar stays, as the page says. The one under Image content is there too.
- There was no flattened collection, so the script started at step 3.1. The tool panel was already open.
- **Flatten collection** had chosen the FastQC RawData item by itself, because it is the newest nested list. A reader has to do what step 3.1 says and check for `Libraries by phage`. The first try of the script didn't. It flattened the FastQC results, and FastQC then offered no flattened collection.
- After steps 3.1 to 3.3, the list in step 3.4 offered only results of the flattened collection. The report has 14 rows.

## The tool panel in step 3.1

- **Upload** opens its own panel in the place of the tool panel. So a reader who comes from "Use your own data" needs the click on **Tools**.
- A reader who comes from the recovery of step 3.4 finds the tool panel open.

## The final task with a wrong sheet

- From the MultiQC report, **More** and **Rule-based Data Import** open a new, empty import page.
- With Isolation site to the right of Library, the import gives "a nested list with 7 fastqsanger.gz dataset collections". The answer on the page says seven groups.
- After that import, opening the page again only shows "Data imported and should be available in your history." A click on the Galaxy logo clears it, and steps 2.2 to 2.4 work again.
- The corrected sheet gives two groups, Bise with five pairs and Sesoko with two. The wrong collection keeps the same name and stays in the history.
- The script stopped with an error here, because it took the older green item for the new one. The new import finished without it, and the checks read its result later.

## Step 2.6 at 1280x800

- The table is 397 pixels wide, and 517 at 1400x1000. At its last column, the links end 51 pixels to the left of what is visible: `screenshots/table-last-column.webp`.
- After scrolling back by 120 pixels, the end of each link and its indicator are both visible: `screenshots/table-scrolled-back.webp`.
- With the right arrow key, the table jumps to the same place at the far right. The link and the indicator were never both visible.
- One zoom step out, to 90%, is enough. The last 170 pixels of each link are then visible beside the indicator. This holds after scrolling with the mouse and after the right arrow key, and the reader doesn't have to scroll again. 80% and 75% work too. So does 100% with the history panel closed.
- A script can't press Ctrl and minus, so it made the page as large as a browser does at that zoom: 1422x889 for 90%. No reader has tried it yet.
- The page first said to zoom out. The sixth accessibility review found that this doesn't help readers who need a large zoom, so it now says to close the history.
- Replay-3 passed anyway, because it read the text of the table and not what was on the screen. From replay-4 on, the replay checks that both are visible.

## Waiting, seen in other runs

- Until the files of an import are there, its item says "a nested list with 0 dataset collections". It is gray, with a clock and an orange bar. The pictures of the third and fourth literal runs show this.
- After **Run Tool** in step 3.2, the page of the run comes first and the two FastQC items come later. The reader of the third literal run didn't have them after about 40 seconds and saw them at about two minutes. On an idle server they came within a few seconds.

## Out of sight after the click

From the pictures of the third and fourth literal runs (1400x1000) and of replays 6 (1280x800) and 7 (1400x1000), taken after each click:

| Step | Out of sight | Window |
|---|---|---|
| 2.2 | **Rule-based Data Import** in the panel that opens from **More** | 1280x800 |
| 2.4 | **Next**, below the five cards | 1280x800 |
| 2.6 | **Back**, below the table | 1280x800 |
| 2.7 | **Name** and **Import**, below the table | 1280x800 |
| 3.3 | **FastQC / Falco** in the open list, which ends at "fastp" | 1400x1000 |

The page now says where to scroll in these five steps.

## Other things at 1280x800

- MultiQC's menu and its column of icons show when the tool panel is closed.
- The report was opened a second time after choosing `LMG`. It still showed four lines.
- "Specify Rules" at the top of the import page is cut to "Specify Ru", and "External Workbook" is broken over three lines. Both can be recognized.
