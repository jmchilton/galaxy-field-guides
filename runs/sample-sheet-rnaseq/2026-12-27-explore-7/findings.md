# Failed downloads, and a window of 1280x800

Galaxy `release_26.2` at `fe84c387a65`, local server, headless Chromium. No workflow ran.

## A download that fails

Seen at 1400x1000, in an account of an earlier exploration, in a new history. `https://httpbin.org/status/504` stood in for a server that is too slow.

**One of the four links of the sheet (steps 3.3 to 3.6).** The other three were the links of the page.

1. A second after **Import**, the first input held CHD1 samples.
2. After 19 seconds, the form had a green tick and the message "Sample sheet collection successfully created!". The input still held CHD1 samples. The line "Columns: …" was gone (`failed-sheet.png`).
3. In the history, CHD1 samples was red, "a sample sheet with 0 datasets". A click on its name showed "Failed to fetch collection element(s): - Failed to fetch url: 504 Server Error: Gateway Timeout for url: …".
4. A new form said "No sample sheet derived dataset collections with tabular elements available". So it leaves out the red sheet.
5. The sheet was made again from step 3.1, with the four links of the page. After 49 seconds the form held the new sheet, with "Columns: Condition: wt, mut · Replicate: 1, 2". The list of the input offered only this one.
6. The trash can on the red sheet opens a menu, "Collection only" and "Collection and elements". The page doesn't ask for it, because the form leaves the red sheet out.

**The annotation (steps 2.3 and 2.4).** The item turned red. A click on its name showed "Failed to fetch url: 504 Server Error: Gateway Timeout for url: …". **Delete** took it away at once. The panel with **Paste Links/URLs** was still open, and a click on **Upload** closed it. A second click opened it again. The same link of the page then gave a green item.

## A window of 1280x800

Seen in the account of `2026-12-27-replay-7`, whose runs were finished. Steps 3.1 to 3.6 up to **Import**, 4.2, the finished run of 4.3, 5.1, 6.1 and 6.2.

| Step | What a reader sees |
|---|---|
| 3.2 | **Pasted Table** and **Next** are below the edge |
| 3.3 | All names and headers can be read. With the **Tools** panel open, all four names read "SRR508…". Pulling the line at the right of the header makes them readable, and so does closing the panel |
| 4.2, 5.1 | Everything that the step names fits on one screen |
| 6.1 | log2(FC) and Gene name are never on the screen together. The rows stay in place while scrolling to the right |
| 6.2 | Columns 1 to 5 and a part of column 6. Column 7 is outside (`all-genes-1280.png`). After scrolling, columns 3 and 7 are on the screen together, with their numbers above them, and the row stays in place |

Not looked at in this size: a run while it is going on.
