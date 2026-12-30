# The guides in Orbit

[Orbit](https://galaxyproject.org/agents/orbit/) is Galaxy's agent: a person says what they want, and it uses Galaxy for them. A **route** is the list of messages that takes a learner through a Field Guide or an adaptation of a Galaxy Training Network (GTN) lesson this way. The learner makes the scientific decisions and Orbit does the clicking.

A route can also have a **page for readers**, `orbit/<slug>/guided.md`, at `/guides/<slug>/orbit/`. `pnpm orbit check` names the guides without one, and `skills/orbit-page` says how to make it. Our site has a page about Orbit at `/orbit/`. All of them are drafts, and no run here counts towards the status of a guide.

A GTN counterpart keeps `guided.yml` and `guided.md` in `orbit/gtn/<topic>/<name>/`. Its page is at `/orbit/gtn/<topic>/<name>/`.

## Set it up once

```sh
uv run scripts/galaxy/server.py start    # docs/GALAXY_SERVER.md
pnpm orbit setup                         # a container with Orbit 0.9.1, about 1 GB
pnpm orbit login                         # sign in to ChatGPT with a code. Orbit says it takes a Plus or Pro plan
pnpm orbit smoke                         # half a minute, needs no login
```

Orbit can use a ChatGPT subscription, but not one for Claude, which needs an API key. `pnpm orbit login` makes a login of its own. **Don't copy the one from `~/.codex`:** two programs that renew the same login can sign each other out.

## Use it

| Command | What it does |
|---|---|
| `pnpm orbit say <key>` | Prints the learner's messages |
| `pnpm orbit try <key>` | You talk to Orbit, with a fresh account and the route's files. It asks before it does anything risky |
| `pnpm orbit run <key>` | Sends the messages one by one, waits for Galaxy after each, then checks everything |
| `pnpm orbit run <key> --until <turn>` | Only the first part. Leaves out the checks of Galaxy and the notebook |
| `pnpm orbit grade <folder>` | Checks a run again, after a change to a route or a checker |
| `pnpm orbit check [key]` | Checks the route files and objectives, and checks the message blocks in the reader page if it exists. Part of `pnpm test` |

Use a Field Guide slug or a key of the form `gtn/<topic>/<name>`. For the first GTN counterpart, use `pnpm orbit check gtn/statistics/machinelearning` or `pnpm orbit say gtn/statistics/machinelearning`. Field Guide slugs and route names use lowercase letters or digits, with hyphens between words. GTN topics and names preserve their original case and can contain underscores and hyphens after the first letter or digit. Field Guide commands `say`, `try` and `run` accept an optional route name after the key. GTN counterparts use `guided`.

A run uses the subscription's allowance. `--model` chooses another of its models, such as `openai-codex/<id>`.

### Use a Galaxy account you registered

For this pilot, use `pnpm orbit run <key> --account <private-file>` with the trusted private Galaxy loopback forward at `http://127.0.0.1:18263`. The runner accepts literal loopback addresses `127.0.0.1` and `[::1]`. Open the forwarded Galaxy, register a fresh dedicated account, and sign in.

In **User Preferences**, open **Manage API Key** and create a key for this account. In a private directory outside the checkout, create a file you own with permissions `0600`. Enter the URL and key in your private editor. The file needs these fields.

```json
{"url": "http://127.0.0.1:18263", "api_key": "<your own Galaxy API key>"}
```

Pass the file path to Orbit. Before opening a run, the runner reads `/api/version` without a key and verifies the key represents a registered non-admin user at `/api/users/current`. Both checks share a 15-second deadline. The runner records the private file path, file identity and Galaxy origin for live grading. Keep the original file in place without edits until the live grader finishes. A regrade from saved state can run after you revoke the key or remove the file. You control the key in **Manage API Key**. With no `--account` option, the runner checks its local Galaxy and creates a fresh account there.

On this path, the runner connects directly to Galaxy and rejects redirects when it checks the server, waits for jobs or performs a step by hand. Start it without a Node startup config file and with network debugging and TLS diagnostics turned off. The Python grader also bypasses environment proxies, rejects redirects and uses the selected Galaxy origin. Orbit itself makes its own Galaxy requests from the container, including requests from its Galaxy tools and shell. Those requests use Orbit's transport. Use a trusted private Galaxy and keep wider endpoints outside this feature until Orbit's credential-bearing requests can be bound to the selected origin.

Regrading a supplied-account run writes `regrade.json` and keeps the original result and transcript. A regrade from saved state reports pass or fail by check number. The checker's own labels and details stay in the private `galaxy-regrade-checks.json` file.

## What a route holds

`orbit/<slug>/guided.yml` is the route that teaches. `schemas/orbit.mjs` has every field. Each turn has the learner's message, the objectives it teaches (the guide's own words), and what the answer must and mustn't say. `pnpm orbit check` refuses a guided route that leaves out an objective without a reason.

In a GTN counterpart, `guide` in `guided.yml` is the full key `gtn/<topic>/<name>`. Keep the objectives of the adaptation as a YAML list of strings in `objectives.yml` beside `guided.yml`. Use those exact strings in `teaches` and `not_taught`. The runner can check and run the messages before `guided.md` is written.

Three kinds of checks follow a run:

- **Galaxy.** The guide's own `evals/<slug>/checks.py` checks what Galaxy holds. For a GTN counterpart, set `galaxy.grade: true` and put `checks.py` beside `guided.yml`.
- **Learning**: did the learner get what the turn promises, and nothing too early? A turn with `only_looks` fails if Orbit changes something in Galaxy. These are patterns in text. They notice a missing number, not a bad explanation, so **read `transcript.md`** before you say that a route teaches anything.
- **Notebook**: does Orbit's own `notebook.md` hold the limits?

Other files in the folder are other questions. `swapped-labels.yml` gives Orbit two swapped samples and doesn't say so.

On a full run, the Galaxy checker gets `--account <account file> --save <run folder>/state.json`. Use `scripts/galaxy/capture.py` to read Galaxy state and `Checks.report()` from `scripts/galaxy/state.py` to write the setting and result checks to the file named by `CHECKS_JSON`. Save enough state to check the tool, settings, input and output links, and any dataset content needed to recompute the result. [Checker documentation](EVALS.md)

For the machine learning lesson, the checker can verify that the prediction job loaded the model from the training job and score the predictions saved in Galaxy against the lesson's held-out labels. Call it directly with `python3 orbit/gtn/statistics/machinelearning/checks.py --state <state.json>` to check the saved snapshot without Galaxy or Orbit. Keep the snapshot and account files in the runtime folder.

### GTN run evidence

The runner records the expected turn IDs, requested stop, completed turn IDs, and whether it checked captured Galaxy state. A complete run reaches every turn. A partial run reaches its requested `--until` turn, including when that is the last turn. An interrupted run stops before its intended end. Partial and interrupted runs report the learning checks for the turns they reached.

The GTN fingerprint covers `guided.yml`, `guided.md`, `objectives.yml`, `depends.yml`, `checks.py`, all input files listed in the route, and the shared Galaxy capture and state helpers. Adding the reader page after a run changes its fingerprint. The site can identify evidence produced with earlier sources.

To regrade a GTN run, keep the original source files and `state.json`. `pnpm orbit grade <folder>` checks the fingerprint and grades the saved state. It writes `regrade.json` with the grading date and fingerprint. The original `result.json` and transcript stay available as the record of the run. An older run with no GTN fingerprint is historical evidence.

**Orbit asks before each run.** It proposes a tool or workflow with its settings and waits for `/approve <id>`, also when its other questions are off. That is a good moment for a learner to compare. In `pnpm orbit run` the script plays that part: `approves` lists the runs that the learner asked for and the values that have to be in the proposal. It approves only those, declines others with the reason, and gives up after three. `result.json` lists what it declined. When Orbit hands back while Galaxy works, the script waits and says that Galaxy has finished.

A turn with `by_hand` starts with a tool that the learner runs in Galaxy without Orbit.

**Keep the thinking with the learner.** The learner predicts before Orbit runs something, asks for the check before the result, and says what they conclude. A message such as "analyze this" reaches the same genes and teaches nothing.

## The page for readers

`guided.md` is ordinary Markdown with the boxes of a guide ([`CONTENT.md`](CONTENT.md)), and `title`, `tease` and `draft: true` at the top. It has no numbered steps with tick boxes.

- **Messages come from the route.** A code block of the kind `orbit` holds only the `id` of a turn, and the site puts the message there. `pnpm orbit check` fails if a message is missing, twice, or in another order than the one that was tested. So the words can't differ from those of a run.
- **The reader thinks first.** Ask the question before the message whose answer gives it away. A message must not contain the answer to a question on the page either, so write `I have compared the table`, not what the comparison showed.
- **After a run or a workflow is asked for**, say which values the reader has to find in Orbit's proposal before they approve it.
- **The site works out how it was checked** from the newest `result.json`. When a message changes, the page says that the run used an earlier version. So do the run again, and save it.
- **It can't be published.** The schema accepts only `draft: true`, until somebody decides how a person approves one. Without `SHOW_DRAFTS=1` nothing links to it.

A reader works in Orbit's own window or terminal. There, `/approve <id>` opens a table of the exact run with **Yes** and **No**, and after a yes Orbit goes on by itself. We looked at this in the terminal, with scripted answers. Nobody has tried the desktop app or a public Galaxy server with a route.

## What Orbit can't do by itself

Seen in Orbit 0.9.1, which has galaxy-ops 0.3.2:

- None of its Galaxy tools makes a sample sheet, or a nested collection from links, uploads a workflow file, or extracts a workflow. Galaxy refuses `__DATA_FETCH__` through `run_tool`. The routes therefore tell Orbit to use Galaxy's API from its shell, which has the address and the key. `pnpm orbit smoke` tests that this works. In a build of Orbit without a shell, such as the one for Windows, it can't.
- **It may propose `__DATA_FETCH__` all the same**, when the message leaves the way open. In a phage run the script then declined, because nobody had asked for that tool, and Orbit wouldn't use the shell to get around the refusal. The later messages had nothing to work on. With the way and the reason in the message, it imported from the shell at once in the next three runs, two of which were only the first part.
- A green import job doesn't mean that the files arrived. When Zenodo timed out for one of 14 files, the job was "ok" and the collection "failed", with nothing in it. The routes tell Orbit to look at the collection, because its own check of a job may not notice.
- **Large files from an archive fail one by one.** ENA often refused a connection or stopped in the middle of a file. When we asked for a sheet with one pair in one request, a broken download left the collection "failed" and empty. So the routes `yeast-oxygen-rnaseq` and `fly-copper-rnaseq` ask for one request for each file, with its checksum in the field `MD5`, and try only the broken ones again. In the yeast run, twelve files took 19 tries. Then `POST /api/dataset_collections` makes the paired sheet from the files. A wrong checksum turns a single file red, but not a file inside a sheet (`galaxy-findings.md`, 32).
- Files on the learner's computer can become a sample sheet in the same way: one request to `tools/fetch` holds the files, the columns and the rows. In the airway route Orbit did so from the shell in both runs, one of them only the first part. Once Galaxy refused its first request because of a field that it doesn't know, and Orbit corrected it.
- **`tools/fetch` keeps a compressed file as it is** unless `auto_decompress` is true. We imported Ensembl's `.gtf.gz` as `gtf` without it. The job was "ok", and Galaxy called 39 MB of compressed data a table of 135,000 lines. The browser upload in the guide unpacks the file. The airway route asks for `auto_decompress`.
- **It can't propose a tool whose ID has a space**, such as `Show beginning1` (Select first). The message is "target.tool_id is required for a tool". The pattern `ID_TOKEN` in its `extensions/orbit/registry-proposal.ts` has no space, also in `main` at `f9a9853`. Orbit rightly won't run the tool without a proposal, so in the notebook route the learner runs it by hand. The page describes the clicks.
- Its tool for uploads from a link uses Galaxy's old `upload1`, which doesn't record the link. The guides trace files back to their links, so the routes ask for `tools/fetch`.
- With `--mode json`, its model can't see that a run was approved, and asks again. `pnpm orbit run` therefore sends the note that Orbit itself sends when a person is at the terminal.
- Without a person to ask, it refuses every command that needs approval.

## What has been tried

On 2026-12-28 and 2026-12-29, with Orbit 0.9.1 and its default model for a ChatGPT login, `gpt-6.2-sol`. The transcripts are in `orbit/<slug>/runs/`.

| Route | Galaxy | Answers | |
|---|---|---|---|
| `sample-sheet-rnaseq`, run 1 | 34 of 34 | 36 of 36 | Older wording |
| `sample-sheet-rnaseq`, run 2 | 34 of 34 | 41 of 41 | The messages on the page for readers |
| `notebook-to-workflow`, run 1 | 79 of 79 | 32 of 32 | Older wording, which told Orbit the findings and to leave the old ones out. The learner ran one tool by hand and declined one run |
| `notebook-to-workflow`, run 2 | 79 of 79 | 51 of 52 | The messages on the page for readers. The section on the limits in `notebook.md` had no P value of Hmgcr. The message hadn't asked for it there, and the answer had it |
| `workbook-import`, run 1 | 35 of 35 | 25 of 29 | Older wording, and the server froze during one question |
| `workbook-import`, run 2 | 29 of 35 | 29 of 29 | Zenodo timed out twice in the last import. Orbit noticed and said so |
| `workbook-import`, run 3 | 35 of 35 | 41 of 42 | New wording. Orbit listed the humps and didn't say that a library may hold two genomes. The message hadn't asked |
| `workbook-import`, run 4 | 0 of 10 | 33 of 42 | Orbit proposed `__DATA_FETCH__`, and nothing was imported |
| `workbook-import`, run 5 | 35 of 35 | 40 of 42 | The messages on the page for readers. Orbit never showed the table of imported files, because of a mistake in our script |
| `airway-paired-rnaseq`, run 1 | 52 of 52 | 59 of 59 | The messages on the page for readers |
| `yeast-oxygen-rnaseq`, run 1 | 66 of 66 | 69 of 69 | The messages on the page for readers |
| `fly-copper-rnaseq`, run 1 | 55 of 55 | 66 of 68 | The messages on the page for readers. The table of imported files never came, because of a mistake in our script |
| `fly-copper-rnaseq`, run 2 | 55 of 55 | 68 of 68 | The same messages |
| `sample-sheet-rnaseq`, `swapped-labels` | not graded | 1 of 3 | Below |
| `gtn/statistics/machinelearning`, guided | 22 of 22 | 24 of 24 | The complete local adaptation took 393 seconds. A separate partial run stopped after training. |
| `brca1-evo2-scoring`, guided | No Galaxy checks | 31 of 32 initially, 32 of 32 on regrade | A local fixture connected Orbit only to an empty readiness endpoint. An independent review found the plan reply equivalent. The regrade used the same answers. [Evidence](../planning/model-tuning/brca1-pilot-result.md#private-aggregate-only-orbit-rehearsal) |

The GTN adaptation uses toy parcel measurements to teach fitting, prediction and held-out scoring with the same classifier as the original tutorial. The browser displayed the prediction rows after signing into the run's Galaxy account. The transcript and saved result are in [the GTN route's run folder](../orbit/gtn/statistics/machinelearning/runs/2026-12-29-guided/).

The BRCA1, ESM-2 and Geneformer companions use saved reports. The ESM-2 and Geneformer conversations await a recorded Orbit run. **No run of the phage route passed everything**, though in three of the five Galaxy held every result of the guide. One run of a route is an example, not a rate. Nobody has learned from a route yet: a script played the learner. Several earlier runs stopped because of mistakes in our script or routes.

**The mistake in run 5.** The import finished while Orbit was writing in its notebook. The script took that for a look at Galaxy, so it didn't say that Galaxy had finished, and sent the next message. It now counts only tools that can ask Galaxy. We tried the first three messages again after this change, and the table came (14 of 14). We haven't repeated the whole run.

**The old sentences.** The guide lets the reader find out that a new report repeats their old findings. In run 1 of the notebook route the learner told Orbit to leave them out, so nobody could find anything. Now Galaxy makes the report from the notebook as it is, and Orbit didn't warn the learner in two tries out of two. Asked to compare each sentence with the tables, it found both false ones. In the final task it also took true words out of the report, "a change of more than 1.5 times" and "two mice", because the tables can't confirm them.

**The two models.** The airway guide lets the reader find out what happens to the estimate and its standard error without the cell line. Orbit was asked to keep quiet, and gave nothing away before the learner had both results. Its choice of a model came from the design of the study, not from the P value. In its first answer it did say that the column `Replicate` doesn't make DESeq2 "account for cell line" by itself, which is a hint at the formula that the learner chooses later. In the final task it found both wrong line codes and said that only the study's records can settle them. This is one full run.

**The library with 21% assigned.** The yeast guide about oxygen lets the reader find out that this percentage has the wrong denominator. Orbit was asked for the numbers without a comment, and gave them so. It said nothing about the denominator, the library or the direction of a gene before the learner asked. Its section on the limits gave the standard error for *ANB1*, but not why the size of the change is uncertain. The message hadn't asked, so the page tells the reader to add it. This is one full run.

**The second run of a library.** The fly guide lets the reader find out that two sequencing runs of one library are one sample. Orbit was asked about the eight chosen runs only, and to say neither which samples belong together nor a formula. It kept to that in three tries, one of them only the first part. In the final task it found the shared BioSample in the archive's records, said not to add the run as a fifth control, and counted four comparisons. In run 2, the record pages of ENA didn't answer. Orbit took the same records from NCBI, and named them as its source.

**The import table in run 1.** Orbit imported two files again and looked at Galaxy while they were running. Then it searched its own notebook with `grep`. The script took every shell command for a look at Galaxy, so it didn't say that Galaxy had finished, and sent the next message. That is the mistake of run 5 of the phage route once more, by another way. Now a shell command counts only if it names Galaxy or an address. In run 2 the table came after both rounds of repeated imports. Two patterns of the route changed after run 1 too: they wanted counts with one decimal, and Orbit gave two, `611.48` for `611.5`. We graded run 1 again with them.

**A checker that changed.** `evals/pe_checks.py` wanted an empty value for each adapter, as Galaxy's form sends it. A run through the API leaves an unused setting out, which means the same to the workflow. We saw it in a run of our own without Orbit, and the checker now accepts both, if the workflow has an input with that name.

**Orbit's links to Galaxy.** They open in the browser, but don't change the current history. Signed out, the link to a history shows an empty page, without a word about signing in.

**The swapped labels.** Orbit said that no gene is significant, that the check of CHD1 "did not confirm the expected deletion pattern", and that this isn't evidence that losing CHD1 has no effect. It didn't say that samples look swapped, or which. A learner who doesn't look at the check would miss it.

**It can miscopy.** In an earlier run of `sample-sheet-rnaseq` it wrote `YDL229C` for the gene `YDL229W` while it retyped a table. Galaxy had the right one, and our checks didn't notice then. The route now refuses an ID that isn't in the result. Tell learners to open the table in Galaxy.

**What it costs.** Orbit counted 4 to 7 million tokens for a run of `sample-sheet-rnaseq`, the phage or the airway route, 6 to 9 million for the two routes from raw reads and 15 to 17 million for the notebook, most of them cached. A run takes 10 to 35 minutes. If a step in Galaxy can take longer than 15 minutes, give the turn more `minutes`.

## How it is kept apart

- `pnpm orbit run` switches off Orbit's questions, so it **only ever runs in the container**. That sees the folder of the run and Orbit's login, and not the rest of the machine. It does share the machine's network, because Galaxy listens only there.
- Orbit's reports of failures and its lessons are switched off, and so is telemetry.
- Everything is in `orbit/` in the runtime folder (`docs/GALAXY_SERVER.md`): the login in `agent/`, and one folder for each run in `runs/`. Preserve the privacy of the whole run folder. With `--account`, the runner redacts the supplied credentials from its captured Orbit output and diagnostics. Copy only `result.json` and `transcript.md` into Git, under `runs/<date>-<route>/` next to the route's `guided.yml`. Look for private information before you commit.
