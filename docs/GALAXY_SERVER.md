# The local Galaxy server

Guides are tested on a real Galaxy that runs on this machine. One script does everything:

```sh
uv run scripts/galaxy/server.py start                          # set up if needed, then start
uv run scripts/galaxy/server.py status                         # health, version, tools; exits 1 if something is wrong
uv run scripts/galaxy/server.py install-tools workbook-import  # the tools in that guide's depends.yml
uv run scripts/galaxy/server.py new-account literal            # a fresh account; prints a file name
uv run scripts/galaxy/server.py stop
```

On a new machine, run `node scripts/preflight.mjs` first. It names what is missing, such as Docker or mamba. The first `start` downloads Galaxy itself if there is no clone.

The server answers at `http://127.0.0.1:8262` and only on this machine. Starting takes about half a minute. The first setup takes about five minutes, most of it for building the web client.

## What runs

- Galaxy `release_26.2` at `fe84c387a65`, which calls itself 26.2.rc1. It is unmodified, because that is what readers get.
- Tools run in Docker, in the same BioContainers images the public servers use. Up to three jobs run at once, with 4 GB of memory each.
- Its own PostgreSQL, reached through a socket in a private folder. It opens no port.

Everything Galaxy writes is outside this repository, in `~/projects/galaxy-field-guides-runtime/`:

| Path | What it holds |
|---|---|
| `galaxy/`, `galaxy-fixes/` | Git worktrees of the Galaxy clone in `~/projects/repositories/galaxy`, or of `galaxy-clone/` here if there is none |
| `data/` | Datasets and job files |
| `pgdata/`, `postgres/` | The database and its program |
| `config/`, `secrets.json` | Configuration and the admin key. Never copy these into Git |
| `accounts/` | One private file per account, with its password and API key |
| `logs/` | One Galaxy log per start |
| `readers/` | One folder per literal run, made by `pnpm reader` |
| `tools/pwcli/` | The browser command that literal readers use |

**There is one server, and agents share it.** Look at `status` before you start or stop it. Don't stop it, change to `--fixes` or start a replay while a literal reader or another agent is using it. Histories don't mix, because every run has its own account.

Set `GFG_RUNTIME`, `GFG_GALAXY_CLONE`, `GFG_MAMBA` or `GFG_PORT` to use other places.

## Accounts

Use a fresh account for every run, so that nothing from an earlier run is on the screen. `new-account` prints the name of a file:

```json
{"username": "literal-1226180000", "email": "…@example.org", "password": "…", "user_id": "…", "api_key": "…", "url": "http://127.0.0.1:8262"}
```

A literal reader gets the username and the password, never the file or the API key. `pnpm reader` takes care of that.

## Replays and checks

```sh
uv run replays/workbook-import/replay.py                       # repeat a guide in a browser, then check the result
uv run replays/workbook-import/replay.py --recovery            # the same, but the first import fails and needs the page's recovery
python3 evals/workbook-import/checks.py --account <file>       # check a history that somebody made
```

`replay.py` makes its own account. For another guide, copy its shape and reuse these:

- `scripts/galaxy/browser.py`: signing in, histories, the tool panel, waiting for green items, screenshots. `Replay` compares every step with `steps.yml`. A label that the page names and the script doesn't use, or the other way round, is an error.
- `scripts/galaxy/state.py`: reads a history as plain data, with collections, datatypes, source addresses and tool versions.

A replay needs the server, and the unit tests don't. `pnpm test` runs `evals/<slug>/test_checks.py`, which tests the checks on saved histories.

## Tools

`install-tools` reads `tools` in the guide's `depends.yml`. Each Tool Shed tool needs its `version` and `revision`. The script installs that revision, then asks Galaxy for the exact version, because Galaxy can answer with a near one. It also lets the tool's HTML reports run their scripts, which public servers allow for tools like MultiQC. Without that the report looks empty.

To find a revision, ask a public server that has the version:

```sh
curl -s "https://usegalaxy.eu/api/tools/toolshed.g2.bx.psu.edu/repos/iuc/multiqc/multiqc/1.35+galaxy8" | jq .tool_shed_repository.changeset_revision
```

**If the Tool Shed can't be reached**, load the tools from the tools-iuc repository on GitHub, at the commit that released the version:

```sh
uv run scripts/galaxy/server.py install-tools workbook-import --from-github ea60000308
```

Tools from other people live in other repositories. Name those with their commit. The option can be repeated:

```sh
uv run scripts/galaxy/server.py install-tools <slug> --from-github ea60000308 --from-github bgruening/galaxytools@<commit>
```

They get the same IDs and the same files as from the Tool Shed. The script finds each folder by its `.shed.yml`, and stops if the owner or the version doesn't match. The folder's name must be the repository's name or a part of it, such as `heatmap2` for `ggplot2_heatmap2`.

The first job of a tool downloads its Docker image, which can take minutes. Run each tool once before you time anything.

## With the unreleased workbook fixes

```sh
uv run scripts/galaxy/server.py stop
uv run scripts/galaxy/server.py start --fixes
```

This runs the same release with the branches `workbook_blank_rows_26_2`, `workbook_wide_sheets_26_2` and `workbook_numeric_cells_26_2` merged. The branches have to be in your Galaxy clone. They change only the backend, so both servers share one client, one database and the same accounts. Only one runs at a time.

Use it to see which advice in a guide can go once a fix is released. List the branches under `galaxy.patches` in `run.yml`. Such a run never counts towards a guide's status.

## If something is wrong

- **It doesn't start:** the script prints the end of the log and its name.
- **A job fails:** Galaxy keeps the job's folder in `data/jobs_directory/`. Look there and in the newest log.
- **A dataset stays grey:** three other jobs are running, or Docker is downloading an image. `docker ps` shows which.
- **An import fails with a 504 error:** Zenodo was slow. Import again.
- **Galaxy stops answering for a minute or two:** wait. It happened twice on 2026-12-26 (56 and 92 seconds) while other work kept the machine busy, and it went on by itself each time. The cause isn't known. One stall came a minute after another program had written 1.2 GB to the same disk. Look at `uptime` before you time anything or record a run.
- **Jobs fail or the history stops changing for minutes:** look for `WORKER TIMEOUT` in the newest file in `logs/`. It means that Galaxy's web process froze and was replaced, which takes about a minute. It happened four times on 2026-12-26, at 20:28, 20:40, 21:59 and 22:11. The cause isn't known. Each time the machine was moving thousands of memory pages a second to and from disk (`sar -W`). The words "Perhaps out of memory?" in the log are only a guess by the web server: the kernel stopped nothing for lack of memory, and the database went on working. We caught one pause of 3.5 seconds live, and in it one thread of Galaxy was reading 1,146 pages back from disk while the main thread waited. A longer freeze may be the same thing, but we haven't seen one live. Check `free -m` and `uptime` before a long run: ours went through with 5 GB available and a load below 22. A run that this stops is a failed run with a departure of class `environment`.
- **The disk fills up:** `status` warns below 5 GB. Delete histories you made, not other people's files. Docker images are shared with other projects on this machine.
