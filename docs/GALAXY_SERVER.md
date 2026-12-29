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
- No Celery. Tool forms then use the older way to submit jobs, and the History Graph stays empty for tools run by hand. The public servers we looked at also use the older way (`enable_tool_requests` is false in `/api/configuration`).
- Its own PostgreSQL, reached through a socket in a private folder. It opens no port.

Everything Galaxy writes is outside this repository, in `~/projects/galaxy-field-guides-runtime/`:

| Path | What it holds |
|---|---|
| `galaxy/`, `galaxy-fixes/` | Git worktrees of the Galaxy clone in `~/projects/repositories/galaxy`, or of `galaxy-clone/` here if there is none |
| `data/` | Datasets and job files |
| `pgdata/`, `postgres/` | The database and its program |
| `genomes/` | Genomes and their indexes |
| `config/`, `secrets.json` | Configuration and the admin key. Never copy these into Git |
| `accounts/` | One private file per account, with its password and API key |
| `logs/` | One Galaxy log per start |
| `readers/` | One folder per literal run, made by `pnpm reader` |
| `tools/pwcli/` | The browser command that literal readers use |

**There is one server, and agents share it.** Look at `status` before you start or stop it. Don't stop it, change to `--fixes` or start a replay while a literal reader or another agent is using it. Histories don't mix, because every run has its own account.

Set `GFG_RUNTIME`, `GFG_GALAXY_CLONE`, `GFG_MAMBA` or `GFG_PORT` to use other places.

## The phone server

`GFG_SERVER=phone` before a command means a second Galaxy, for the pages in `docs/PHONE.md`. It has the unmerged layout for phones ([galaxyproject/galaxy#25498](https://github.com/galaxyproject/galaxy/pull/25498)) at the commit in `PHONE_PATCH`, so nothing that runs there counts for the status of a guide.

It answers at `http://127.0.0.1:8263`. Its Galaxy, database, accounts and data are in `phone/` inside the folder above, and it shares only the program of PostgreSQL. It runs up to two jobs at once. Both servers fit in 16 GB of memory while neither has much to do. Stop this one when you have finished: `GFG_SERVER=phone uv run scripts/galaxy/server.py stop`.

## Accounts

Use a fresh account for every run, so that nothing from an earlier run is on the screen. `new-account` prints the name of a file:

```json
{"username": "literal-1226180000", "email": "…@example.org", "password": "…", "user_id": "…", "api_key": "…", "url": "http://127.0.0.1:8262"}
```

A literal reader gets the username and the password, never the file or the API key. `pnpm reader` takes care of that.

### Use a coordinator-owned literal reader session

Use this option for a committed guide that needs tools on a separate trusted Galaxy. The optional launcher supports the session contract in Galaxy `26.2.rc1` at commit `fe84c387a65aa249dfb8adf522ada0bf52cb0323`. Verify the running Galaxy checkout and its lack of unreleased fixes on the server you manage. The version endpoint supplies the release version, and the coordinator attests to the source commit.

1. On the machine running the launcher, open a new private browser profile for setup at the trusted Galaxy address. Use a literal loopback host, `127.0.0.1` or `[::1]`, on the selected port. Register a new ordinary account dedicated to this run and sign in. Leave its histories and workflows empty and its API key unset.
2. In that profile's local developer tools, inspect the `galaxysession` cookie value and the `session_csrf_token` in the main page response after sign-in. Use values only from this new session and this exact origin, including scheme and port. Keep that profile private and separate from the reader's browser. Leave the new session active only long enough to run the launcher.
3. Create a private JSON file you own with permissions `0600`, outside the checkout. Use a local editor and keep the values out of shell commands and transcripts. The file has this shape.

   ```json
   {
     "url": "<exact loopback Galaxy URL>",
     "username": "<new account username>",
     "password": "<new account password>",
     "session_cookie": "<galaxysession value>",
     "session_csrf_token": "<token from the same signed-in page>"
   }
   ```

4. From the guide checkout, pass only the file path and the verified Galaxy commit.

   ```sh
   pnpm reader <slug> --account <private-file> --galaxy-commit <full-galaxy-commit>
   ```

The launcher uses the coordinator session for direct, same-origin checks with redirects and proxies disabled. Start it without a Node startup config file and with network debugging and TLS diagnostics turned off. It verifies the ordinary user, the absence of an active API key, the fresh history and workflow state, and the guide's exact tool IDs and versions. One empty `Unnamed history` is accepted. It then signs out that session and checks that the same cookie now returns the anonymous user response. Reader setup requires both checks. If setup cannot confirm logout, use the local setup context to check and end only the session you created before you retry.

Keep the runtime outside the checkout. Give the reader only the generated instructions and reader folder. The reader signs in with the new username and password. After a successful launch, discard the coordinator session file. The supplied-account transcript audit emits call numbers, fixed reason codes, and counts as JSON. Review the raw transcript privately alongside those results. Capture Galaxy state separately as coordinator before recording the run. `pnpm reader stop` closes the reader's browser and page.

## Replays and checks

```sh
uv run replays/workbook-import/replay.py                       # repeat a guide in a browser, then check the result
uv run replays/workbook-import/replay.py --recovery            # the same, but the first import fails and needs the page's recovery
python3 evals/workbook-import/checks.py --account <file>       # check a history that somebody made
```

`replay.py` makes its own account. For another guide, copy its shape and reuse these:

- `scripts/galaxy/browser.py`: signing in, histories, the tool panel, waiting for green items, screenshots. `Replay` compares every step with `steps.yml`. A label that the page names and the script doesn't use, or the other way round, is an error.
- `scripts/galaxy/state.py`: reads a history as plain data, with collections, datatypes, source addresses and tool versions.

Start one replay at a time. `pgrep -af "replays/.*replay.py"` shows whether another agent runs one, and `free -m` whether there is memory for it.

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

To find the commit, list the changes to the tool's folder with `gh api "repos/galaxyproject/tools-iuc/commits?path=tools/<folder>"`. Take the one that set the version you want in the tool's XML file or `macros.xml`. Later commits can change a tool without a new version, so the newest one isn't always what the Tool Shed has. The script stops if the version is wrong.

Tools from other people live in other repositories. Name those with their commit. The option can be repeated:

```sh
uv run scripts/galaxy/server.py install-tools <slug> --from-github ea60000308 --from-github bgruening/galaxytools@<commit>
```

They get the same IDs and the same files as from the Tool Shed. The script finds each folder by its `.shed.yml`, and stops if the owner or the version doesn't match. The folder's name must be the repository's name or a part of it, such as `heatmap2` for `ggplot2_heatmap2`.

The first job of a tool downloads its Docker image, which can take minutes. Run each tool once before you time anything.

**Check the size of the images first**, because the disk is small and Docker's images are shared. The job logs of an earlier run name them. For an IWC workflow, that is the Planemo report in a comment on its pull request. `docker images` shows which ones are here. For the others, `https://quay.io/v2/biocontainers/<name>/manifests/<tag>` lists the layers with their compressed sizes, if you send the header `Accept: application/vnd.docker.distribution.manifest.v2+json`. On disk an image takes about four times as much.

## Genomes

Workflows that map reads need an index of the genome. The guides `fly-copper-rnaseq` and `yeast-oxygen-rnaseq` use RNA STAR:

```sh
uv run scripts/galaxy/server.py install-genome GCF_000001215.4   # fly, four minutes, 1.6 GB on disk
uv run scripts/galaxy/server.py install-genome sacCer3           # yeast, ten seconds
uv run scripts/galaxy/server.py stop && uv run scripts/galaxy/server.py start
```

`scripts/galaxy/genomes.yml` holds the source, the checksum and the settings of each. The indexes are in `genomes/` in the runtime folder, and Galaxy's jobs can read that folder.

**Restart Galaxy after you add one.** Without that the genome is in the form and the mapping works, but Galaxy doesn't note the genome on the results, and later jobs fail with "Unspecified genome build".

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
- **Galaxy freezes for a minute or more, and jobs may fail:** wait first, because it often goes on by itself. The machine has probably moved Galaxy's memory to disk (swap) for other programs. We watched one freeze live, at 22:51 on 2026-12-26. Almost half a gigabyte of the process was in swap. For about 80 seconds one of its threads read some 1,000 pages a second back, while the main thread waited. Then Galaxy answered again. We didn't see which code was running. Python's garbage collector is a likely one, because it goes through all of the memory and lets no other thread run. If a freeze lasts too long, the web server replaces the process, and the newest file in `logs/` says `WORKER TIMEOUT`. That happened four times on that day, at 20:28, 20:40, 21:59 and 22:11, while the machine was swapping heavily (`sar -W`). Those were probably the same thing. "Perhaps out of memory?" in the log is only a guess: the kernel's log has no process killed for lack of memory. A freeze can also come after the machine has become quiet. Before a long run, check `free -m`, and look at `VmSwap` in `/proc/<pid of the web process>/status`. A run that this stops is a failed run with a departure of class `environment`.
- **The disk fills up:** `status` warns below 5 GB. Delete histories you made, not other people's files. Docker images are shared with other projects on this machine.
