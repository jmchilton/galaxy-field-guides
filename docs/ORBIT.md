# The guides in Orbit

[Orbit](https://galaxyproject.org/agents/orbit/) is Galaxy's agent: a person says what they want, and it uses Galaxy for them. A **route** is the list of messages that takes a learner through one of our guides this way. The aim is the same science and the same learning objectives as on the page, with the clicking left to Orbit.

This is for finding out what works. It isn't linked from the site, and no run here counts towards the status of a guide.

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
| `pnpm orbit say <slug>` | Prints the learner's messages |
| `pnpm orbit try <slug>` | You talk to Orbit, with a fresh account and the guide's files. It asks before it does anything risky |
| `pnpm orbit run <slug>` | Sends the messages one by one, waits for Galaxy after each, then checks everything |
| `pnpm orbit run <slug> --until <turn>` | Only the first part. Leaves out the checks of Galaxy and the notebook |
| `pnpm orbit grade <folder>` | Checks a run again, after a change to a route or a checker |
| `pnpm orbit check` | Compares the routes with their guides. Part of `pnpm test` |

A run uses the subscription's allowance. `--model` chooses another of its models, such as `openai-codex/<id>`.

## What a route holds

`orbit/<slug>/guided.yml` is the route that teaches. `schemas/orbit.mjs` has every field. Each turn has the learner's message, the objectives it teaches (the guide's own words), and what the answer must and mustn't say. `pnpm orbit check` refuses a guided route that leaves out an objective without a reason.

Three kinds of checks follow a run:

- **Galaxy**: the guide's own `evals/<slug>/checks.py`, on what Galaxy holds. It doesn't care who clicked, so the results have to be the same as on the page.
- **Learning**: did the learner get what the turn promises, and nothing too early? A turn with `only_looks` fails if Orbit changes something in Galaxy. These are patterns in text. They notice a missing number, not a bad explanation, so **read `transcript.md`** before you say that a route teaches anything.
- **Notebook**: does Orbit's own `notebook.md` hold the limits?

Other files in the folder are other questions. `swapped-labels.yml` gives Orbit two swapped samples and doesn't say so.

**Keep the thinking with the learner.** The learner predicts before Orbit runs something, asks for the check before the result, and says what they conclude. A message such as "analyze this" reaches the same genes and teaches nothing.

## What Orbit can't do by itself

Seen in Orbit 0.9.1, which has galaxy-ops 0.3.2:

- None of its Galaxy tools makes a sample sheet or a nested collection from links, uploads a workflow file, or extracts a workflow. Galaxy refuses `__DATA_FETCH__` through `run_tool`. The routes therefore tell Orbit to use Galaxy's API from its shell, which has the address and the key. `pnpm orbit smoke` tests that this works. In a build of Orbit without a shell, such as the one for Windows, it can't.
- A green import job doesn't mean that the files arrived. When Zenodo timed out for one of 14 files, the job was "ok" and the collection "failed", with nothing in it. The routes tell Orbit to look at the collection, because its own check of a job may not notice.
- Without a person to ask, it refuses every command that needs approval.

## What has been tried

| | Result, 2026-12-28 |
|---|---|
| `pnpm orbit smoke`: Orbit in its container, with a script in place of the model | Passes |
| The work of the three guided routes, done with the same calls to Galaxy by a script of ours, without Orbit | Every check of Galaxy passes: 34 for the yeast samples, 35 for the phages, 79 for the notebook |
| A route with a real model | **Not yet.** It needs somebody's ChatGPT login |

So the science can be reached this way, and the guides' own checkers accept it. Whether Orbit gets there from the learner's messages, and whether anybody learns from it, is open.

## How it is kept apart

- `pnpm orbit run` switches off Orbit's questions, so it **only ever runs in the container**. That sees the folder of the run and Orbit's login, and not the rest of the machine. It does share the machine's network, because Galaxy listens only there.
- Orbit's reports of failures and its lessons are switched off, and so is telemetry.
- Everything is in `orbit/` in the runtime folder (`docs/GALAXY_SERVER.md`): the login in `agent/`, and one folder for each run in `runs/`. The `.jsonl` files there can hold the key of the test account. Copy only `result.json`, `transcript.md`, `notebook.md` and `state.json` into Git. The script takes the account out of the first three.
