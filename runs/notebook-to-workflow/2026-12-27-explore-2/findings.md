# The page, tried by hand

Galaxy `release_26.2` at `fe84c387a65`, local server, window 1400 by 1000, fresh accounts. A script followed the revised page section by section in one browser, and we looked at a picture after each step. At the end `checks.py` passed 78 of 78, with the final task. These are the points that the first exploratory run had left open, or had only read in Galaxy's source.

| Question | What Galaxy does |
|---|---|
| Two files uploaded together with **Upload from Computer** | They go in one request. The extraction form shows one input card with both files, and **Create Workflow** stays disabled |
| The same two files, with **Start** after each | Two input cards, and the workflow can be created |
| **Upload** while its panel is open | The click closes the panel. A second click opens it again |
| A second upload with **Paste Links/URLs** | The box for links is empty. The last upload isn't listed |
| **Exit** straight after the extraction | Goes to the list of workflows, with no question |
| Run form | **Send results to a new history** is behind the cog the first time. After that, the form opens with it visible, and a click on the cog would hide it. The first input is Normalised counts, the second Differential expression table |
| **Exit** in the workflow editor right after **Save** | If "Unsaved" is still at the top, Galaxy asks whether to save. The page now says to wait |
| **on column** of Sort, in the workflow editor | A text box with `7` in it, not a list of columns |
| **Preview** in a run's report | Shows the three results and the typed text. The buttons above stay |
| Several versions of a tool | **Filter** has two on our server. The icon with three cubes lists "Selected 1.1.1" and "Switch to 1.1.0" |
| Both inputs left as Galaxy filled them | The names below the heatmap start with logFC, AveExpr, t. The page's way back gives the right heatmap |

## Keyboard only

We did section 3 from the book icon to the extraction form with Tab, Shift+Tab, Enter, arrows and Escape. It works, but not in the way the page described. To save time, the script put the focus on the notebook's name a few times and went on from there with Tab, so we didn't tab through the whole window each time. We didn't try the edited report or the workflow editor this way.

- In **Text** view, everything works. The switch between **Text** and **Editor** takes the arrow keys.
- In **Editor**, the cell of a result shows a box of code below it, and Tab can't leave that box. It stands between the plus sign and the next cell, so the second result can't get its dataset.
- **Way round:** after choosing the dataset, press Shift+Tab until **Collapse Editor**, then Enter. The page says this now.
- To choose a dataset, type the start of its name, then press Enter.

## Not seen

- The tool search on usegalaxy.org, which needs an account.
- How long a reader needs.

The server sometimes answered nothing for 30 to 50 seconds while the machine was short of memory. Nothing was lost.
