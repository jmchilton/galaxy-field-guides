# Notes on the process and its documentation

Kept by the agent that makes this guide from the repository's documentation. Each entry says where, what was missing or unclear, and what I did. **Fixed** means the documentation was changed. The first stage had no running Galaxy.

## Before the first run

1. **Where does a workflow go before there is a guide?** `AGENTS.md` says to build a companion workflow before exploring, and `docs/CONTENT.md` says that a workflow lives in the guide's `files/`. That folder comes from `pnpm new`, which the table of steps doesn't mention. Only `skills/exploratory-run` does. I ran it first. `pnpm validate` then checks the workflow's tools against `depends.yml`, which is useful at this point.
2. **Testing a workflow that must fail.** The outline asked for a Planemo test with a misspelled condition. Planemo can't expect a failed workflow run, only a failed tool. **Fixed** in `docs/EVALS.md`. The mistakes are in a script of their own, `wrong_inputs.py`.
3. **Testing a sample sheet.** Nothing showed how to write one as a test's input, and Planemo leaves out the column names. The outline's design, with **Include column headers** on, would have failed in every test and worked in the run form. **Fixed** in `docs/EVALS.md`, and the workflow writes its own header.
4. **`planemo workflow_lint` hung.** It asks the Tool Shed about each tool, and the Tool Shed didn't answer from this machine (no reply in 20 seconds on 2026-12-27). **Fixed** in `docs/EVALS.md` as a warning. I replaced that one check in a wrapper and ran the others. Whether the Tool Shed knows these tool IDs is therefore not checked by lint. I had asked the public servers for the same IDs and revisions instead.
5. **Which commit to give `--from-github`.** Still not explained, as the notes of `notebook-to-workflow` say. What works: `gh api "repos/<owner>/<repository>/commits?path=tools/<folder>"` lists the commits of a tool. Then try the script's own `find_repository` on a clone. All nine Tool Shed tools of this guide were found in the wanted versions. One doubt is left. `text_processing` had several commits on the day of version 9.12, and I can't see which one the Tool Shed's revision holds.
6. **How much disk will the tools need?** `docs/GALAXY_SERVER.md` warns below 5 GB and didn't say how to find out in advance. **Fixed.**
7. **Which Galaxy does a public server run, exactly?** `/api/version` says 26.2 rc1 for usegalaxy.org. The guide wants to use a change merged on 8 December, and nothing says how to tell whether a server has it. `/static/client_build_hash.txt` holds a commit, but usegalaxy.org's isn't in the public repository. Open.
8. **"Give the test a wrong input and see it fail", without a server.** The assertions can be tried on made-up text with Planemo's own code. They accept the values of the IWC test, and refuse a wrong sign, two swapped samples and a missing header. This found nothing wrong, but it takes a second and needs no Galaxy.
9. **`servers.status`.** usegalaxy.org has all tools, one of them in an older version. `docs/CONTENT.md` doesn't say whether that is `expected` or `unavailable`. I wrote `unknown` with a note.

## Read in Galaxy's source, to look at in the trial

- `SampleSheetCollectionCreator.vue` takes the formats that the workflow accepts and doesn't pass them on. So **Type** in the builder probably offers every format, and stays on automatic.
- The source cards in the builder react to a mouse click only, like the cards in finding 5 of `docs/galaxy-findings.md`.
- "Required" on a text column stops nothing: an empty text passes in the grid and on the server.
