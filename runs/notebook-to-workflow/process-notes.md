# Notes on the process and its documentation

Kept by the first agent that made a guide from this repository's documentation alone. Each entry says where, what I expected, and what I did instead. **Fixed** means the documentation or the script was changed.

## Setting up

1. **Tools from GitHub, `docs/GALAXY_SERVER.md`.** The Tool Shed didn't answer (`install-tools` ended in a 500 after a minute), and the page says to use `--from-github` then. It also said that a tool can't be loaded if its folder has another name than its Tool Shed repository. Two of this guide's three Tool Shed tools are like that: `heatmap2` for `ggplot2_heatmap2`, and `datamash` for `datamash_ops`. **Fixed:** the script now accepts a folder whose name is part of the repository's name, and still checks `.shed.yml`.
2. **Which commit to give `--from-github`.** The page says "the commit that released the version", and not how to find one. The commit in its example, `ea60000308`, has all three tools in the versions that usegalaxy.org and usegalaxy.eu run. The script refuses a wrong version, so trying is safe.

## Working on this machine

3. **Where temporary files go.** `docs/LAYOUT.md` names `.cache/` for downloads and says nothing about an agent's scratch files. I first used the scratch folder that my own session gave me, and didn't know that other agents share it. I overwrote four of their files. I now use `.cache/<guide>/`. **Fixed** in `docs/LAYOUT.md`.
4. **`scripts/galaxy/browser.py` on notebook pages.** Its `center` finds two elements there, because Galaxy gives two the ID `center`. I used the first one in my own script. The replay for this guide will need that in the shared script.

## Steps 1 to 3

5. **Does a workflow that the reader makes need a Planemo test?** `AGENTS.md` says to build and test a companion workflow first. `docs/CONTENT.md` doesn't say whether that covers a workflow which only exists once the reader has extracted it. I tested the reader's workflow through the state checks, and left `workflows` out of `depends.yml`.
6. **Server settings.** The outline trusted the History Graph from Galaxy's source and tests. It is empty on servers with `enable_tool_requests: false`, which is all three public ones. Suggestion for `skills/research-and-outline`: look at `/api/configuration` of the servers you name, not only at their version and tools.
7. **What the run on our server can't show.** `docs/GALAXY_SERVER.md` didn't say that Celery is off there, or what differs because of that. **Fixed.**
8. **`servers.status` in `depends.yml`.** I guessed `not-working`. The validator's message named the right words, and `docs/CONTENT.md` has them. Nothing to fix.
9. **`checks: []` in `run.yml`.** Before the first `pnpm grade`, validation asks for an array called `checks`. An empty one is enough, and `grade` fills it in. The skill could say so.
