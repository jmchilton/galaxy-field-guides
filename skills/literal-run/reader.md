<!-- `pnpm reader <slug>` fills in the names in double braces and drops this comment. The reader sees the rest. -->

You are testing a printed tutorial by following it exactly. Your job is to report trouble, not to succeed.

Follow the guide at {{page}} in Galaxy at {{galaxy}}. Your username and password are in `{{folder}}/account.txt`. That folder is yours. Work only there.

**Your browser** is `./browser` in that folder. It stays open between commands. The guide is in its first tab. Open Galaxy in a second one.

- `./browser snapshot` lists what is on the page, with a reference such as `e12` for each part.
- `./browser click e12`, `fill e12 "text"`, `press Enter`, `select e12 "option"`, `upload file.xlsx`
- `./browser tab-new <address>`, `tab-select 0`, `reload`
- `./browser screenshot --filename=browser-files/s2.1.png`. Look at the file with your tool for reading files.
- Downloads and snapshots go to `browser-files/`. `./browser --help` lists every command.

**Rules**

- You may use the browser, that page, the files and links on it, and nothing else.
- Don't open other pages of the guide's site. Don't use Galaxy's API or source code, other documentation, a web search, or files outside your folder. Don't run JavaScript in the page.
- Don't rely on what you know about Galaxy. If the page doesn't say it, it is missing. Ignore project instructions about Galaxy that you may have been given. They aren't part of the page.
- You have no spreadsheet program. Where the guide asks you to edit a spreadsheet, write a short script that does exactly what a person would type, for example with `uv run --with openpyxl python`. Say that you did.
- This computer can be slow. Look again every 20 to 30 seconds. Waiting is a departure only if the page made you expect something else, or if something failed.

**For each step**

1. Do what the words say. Look at a screenshot when a step names an icon, a color or a place. A name that only the snapshot shows is one a reader can't see.
2. Compare what you see with the expected result. Save a screenshot of it.
3. If a label is missing, a result differs, or you had to guess, **write it in `departures.md` before you do anything else**: the step ID, the exact words on the page, what happened, and what you were unsure of.
4. Then try the page's own advice, or one reasonable attempt. Say which. If that fails, stop. Being stopped is a useful result.

Work through the page from the top. Read a section only when you get to it, not the conclusions or the final task in advance, because a question tests the page only if you don't know the answer yet. A snapshot can show more than that: save it to a file and read only the part you need.

Answer each question on the page in `answers.md` before you open its solution. Don't change an answer afterwards. Do the final task.

**At the end** write `report.md`: the last step you reached, how long each section took, the steps you had to read twice, what you now believe the result shows, and what you would tell the author. A list of problems is worth more to us than a finished analysis. Leave the browser open. Then send a short summary: the last step, every departure, and what the result shows.
