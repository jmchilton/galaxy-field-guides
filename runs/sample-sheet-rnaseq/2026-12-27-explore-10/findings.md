# From single files to a collection, and Cut

Galaxy `release_26.2` at `fe84c387a65`, local server, the account of exploration 9, headless Chromium at 1280x800. Small made-up tables came in through the API. Everything else was done in the browser.

## The list builder

Four files called culture_1 to culture_4. **Select Items** is the icon with a tick in a box above the items. After the ticks, a button beside it says "All 4 selected", or "4 of 5 selected" if there are more items. It opens the menu with **Auto Build List** and **Advanced Build List**.

| Choice | What happened |
|---|---|
| **Auto Build List** | It goes straight to the builder for a list of pairs. culture_1 and culture_2 are one pair called culture. culture_3 and culture_4 are "UNPAIRED", with a warning. After **Build**, the history has "a list with 1 tabular pair" (`auto-build-list-makes-pairs.png`) |
| **Advanced Build List** | Three cards and three more below them. **List of Paired Datasets** is already chosen, so **Next** alone leads to pairs. After **Flat List** and **Next**, all four files are there under their names. After a name and **Build**, the history has "a list with 4 tabular datasets" |

In both cases Galaxy hides the four files. In the form of the workflow, **Create** and **An Existing Collection** then offered the flat list and not the list with the pair, with no message about it.

From the source and not tried: with `wt_1`, `wt_2`, `ko_1` and `ko_2`, all four files find a partner, so there is no warning either.

## Cut and a first line that begins with #

A table with the lines `#KEY a b`, `G1 1 2` and `G2 3 4`. **Cut** with `c1,c3` gave two lines, `G1 2` and `G2 4`. The job was green and had no message. The tool **Column join** (0.0.3+galaxy1) writes `#KEY` if its number of header lines is 0, as at first. This is from its source on the main branch of tools-iuc. We didn't run it.

The line that **featureCounts** puts at the top also begins with `#`, but the column names are in the next line. So there the names stay, and the setting must stay on. This is from the script of **Cut**, not tried.

## The setting in a new form

**Count tables have header** is on in each new form, also after a run in which it was off.
