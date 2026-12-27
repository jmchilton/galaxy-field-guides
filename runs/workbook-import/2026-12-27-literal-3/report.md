# Reader report: workbook-import

## Last step reached
4.4, all six questions, and the final task ("Libraries by site": nested list, Bise, Okinawa = 5 pairs, Sesoko, Okinawa = 2 pairs; matches the answer). Nothing stopped me and no recovery was needed. I did not tick the step checkboxes.

## Time (about 23 minutes; the page says 1 hour)
- Section 1: about 1.5 min
- Section 2: about 5.5 min (import in 2.7 took about 2 min)
- Section 3: about 9 min (FastQC about 4 min)
- Section 4: about 3.5 min
- Final task: about 3 min

## How I departed from a human reader
- No spreadsheet program: headers renamed (2.1) and the site sheet made (final task) with openpyxl scripts.
- The browser tool saved downloads with dashes instead of underscores in the names.
- I read the whole page text before starting, including "What you can and can't conclude". That section states the answers about 6-LMG, so my answers to the questions at 3.5, 4.3 and 4.4 were not blind, although each was written before its solution was opened.

## Departures
1. "Where it works": "Has both tools at these versions" but no tool version appears anywhere on the page.
2. s3.5: "Two things are probably behind these values." is outside the closed solution.
3. s4.3 (retracted): the eye seemed not to reopen. It was my browser tool using an old reference, not the page or Galaxy.

## Read twice
- s2.6: "If the two numbers in a row differ, two links are swapped." I first read "two numbers in a row" as consecutive rows. It seems to mean the _1/_2 in the link and the indicator in the same row. Suggest "If the number in a link and the indicator beside it differ".
- Section 2 intro and s2.7 question: "Galaxy uses the first one to make groups", with headers called Outer and Inner. I could not tell whether names or column order decide. Only the optional solution "While you wait" says column order, and the final task depends on it. Say it in the main text.

## Smaller observations (not failures)
- s2.3 has no expected result.
- s3.2: the two FastQC items were not yet in the history about 40 s after Run Tool; they were there at about 2 min. A "may take a minute to appear" would help.
- s3.1: the new item is called "collection 1 (flattened)", not after Libraries by phage. The page's "ends in (flattened)" holds.
- s4.4: the archive link replaced the guide in my tab; Back returned to it.
- The expected results otherwise matched what I saw, including labels, icons and counts.

## What I believe the result shows
The ten RYC files agree (one hump, 39 to 40% GC, RYC genome 39.0%). 7-LMG has one hump near 63 to 66% (averages 61% and 65%, CKB-S1 61.4%; reverse reads run high). 6-LMG has a tall hump near 46% and a low one near 63%, so it is not one genome; the archive record says it holds CKB-S2 and CKB-S1 (88.4 : 11.6). One hump does not prove a library pure.

## For the author
The run works as written. Worth fixing: state the column-order rule in the main text, reword the 2.6 sentence, give the tool versions, and keep the text that follows the 3.5 solution (and ideally the conclusions) from giving away or presupposing answers.
