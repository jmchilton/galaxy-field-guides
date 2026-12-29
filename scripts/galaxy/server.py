#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyyaml>=6"]
# ///
"""Run the local Galaxy that guides are tested on. See docs/GALAXY_SERVER.md.

    uv run scripts/galaxy/server.py start
    GFG_SERVER=phone uv run scripts/galaxy/server.py start    # a second server, with Galaxy's unreleased phone layout
"""

import argparse
import getpass
import gzip
import hashlib
import json
import os
import re
import secrets
import shutil
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ElementTree
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

import yaml

REPO = Path(__file__).resolve().parents[2]
SERVER = os.environ.get("GFG_SERVER", "release")
if SERVER not in ("release", "phone"):
    sys.exit(f"error: GFG_SERVER is release or phone, not {SERVER}")
PHONE = SERVER == "phone"
SHARED = Path(os.environ.get("GFG_RUNTIME", Path.home() / "projects/galaxy-field-guides-runtime"))
# The phone server has a newer database and another client, so it shares nothing with the first one but PostgreSQL's program
RUNTIME = SHARED / "phone" if PHONE else SHARED
OUR_CLONE = Path.home() / "projects/repositories/galaxy"
GALAXY_CLONE = Path(os.environ.get("GFG_GALAXY_CLONE", OUR_CLONE if OUR_CLONE.exists() else SHARED / "galaxy-clone"))
MAMBA = os.environ.get("GFG_MAMBA") or next(filter(None, map(shutil.which, ["mamba", "micromamba", "conda"])), str(Path.home() / "miniforge3/bin/mamba"))
PORT = int(os.environ.get("GFG_PORT", "8263" if PHONE else "8262"))
URL = f"http://127.0.0.1:{PORT}"

PHONE_PATCH = {"branch": "galaxyproject/galaxy#25498", "commit": "1ba3d60718f3cd6bd085dc16e286b47184fa29c1"}  # on dev, 27.0
RELEASE = PHONE_PATCH["commit"] if PHONE else "fe84c387a65aa249dfb8adf522ada0bf52cb0323"  # upstream/release_26.2
FIX_BRANCHES = ["workbook_wide_sheets_26_2", "workbook_numeric_cells_26_2"]  # the first contains workbook_blank_rows_26_2
NODE = "22.20.0"  # client/.node_version

ROOTS = {"release": RUNTIME / "galaxy", "fixes": RUNTIME / "galaxy-fixes"}
CONFIG = RUNTIME / "config"
DATA = RUNTIME / "data"
LOGS = RUNTIME / "logs"
ACCOUNTS = RUNTIME / "accounts"
GENOMES = RUNTIME / "genomes"  # one folder for each indexed genome
PG = SHARED / "postgres/bin"
PGDATA = RUNTIME / "pgdata"
GITHUB_TOOLS = CONFIG / "github_tools.xml"  # tools read from a Git checkout instead of the Tool Shed
GENOME_TABLES = CONFIG / "genome_tables.xml"  # where Galaxy finds the indexed genomes
SECRETS = RUNTIME / "secrets.json"
STATE = RUNTIME / "server.json"  # what is running now
PANEL_SECTION = "Field guides"


def die(message):
    sys.exit(f"error: {message}")


def run(*cmd, **kwargs):
    kwargs.setdefault("check", True)
    return subprocess.run([str(c) for c in cmd], **kwargs)


def output(*cmd, **kwargs):
    return run(*cmd, capture_output=True, text=True, **kwargs).stdout.strip()


def write_private(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as fh:
        fh.write(text)


def api(path, method="GET", body=None, key=None, timeout=60):
    headers = {"Content-Type": "application/json"}
    if key:
        headers["x-api-key"] = key
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(f"{URL}/api/{path}", data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.load(response)
    except urllib.error.HTTPError as e:
        die(f"{method} /api/{path} returned {e.code}: {e.read().decode(errors='replace')[:500]}")
    except urllib.error.URLError as e:
        die(f"no answer from {URL} ({e.reason}): is the server running? Try `status`")


def admin_key():
    if not SECRETS.exists():
        die("there is no server yet: run `setup` first")
    return json.loads(SECRETS.read_text())["admin_key"]


# --- setup ---------------------------------------------------------------


def write_config():
    if not SECRETS.exists():
        write_private(SECRETS, json.dumps({"admin_key": secrets.token_hex(24), "id_secret": secrets.token_hex(24)}))
    known = json.loads(SECRETS.read_text())
    template = (Path(__file__).parent / "galaxy.yml").read_text()
    for name, value in {
        "@DATA@": str(DATA),
        "@CONFIG@": str(CONFIG),
        "@PGSOCKET@": str(PGDATA),
        "@ID_SECRET@": known["id_secret"],
        "@ADMIN_KEY@": known["admin_key"],
        "@URL@": URL,
        "@ROOT@": str(ROOTS["release"]),
        "@GITHUB_TOOLS@": str(GITHUB_TOOLS),
        "@GENOME_TABLES@": str(GENOME_TABLES),
        "@GENOMES@": str(GENOMES),
        '"@JOBS@"': "2" if PHONE else "3",  # both servers can be running
    }.items():
        template = template.replace(name, value)
    write_private(CONFIG / "galaxy.yml", template)
    if not GITHUB_TOOLS.exists():
        GITHUB_TOOLS.write_text("<toolbox/>\n")
    write_genome_tables()


def write_genome_tables():
    """Galaxy reads these when it starts. A genome added later appears in the forms, but its results get no build."""
    known = yaml.safe_load((Path(__file__).parent / "genomes.yml").read_text())
    ready = {key: genome for key, genome in known["genomes"].items() if (GENOMES / key).exists()}
    GENOMES.mkdir(parents=True, exist_ok=True)
    tables = ElementTree.Element("tables")
    for table, columns, row in [
        ("rnastar_index2x_versioned", "value, dbkey, name, path, with_gene_model, version",
         lambda key, name: [key, key, name, GENOMES / key / "star", 0, known["index_version"]]),
        ("__dbkeys__", "value, name, len_path", lambda key, name: [key, name, GENOMES / key / "chrom.sizes"]),
    ]:
        file = CONFIG / f"{table}.loc"
        file.write_text("".join("\t".join(map(str, row(key, genome["name"]))) + "\n" for key, genome in ready.items()))
        element = ElementTree.SubElement(tables, "table", name=table, comment_char="#", allow_duplicate_entries="False")
        ElementTree.SubElement(element, "columns").text = columns
        ElementTree.SubElement(element, "file", path=str(file))
    ElementTree.indent(tables)
    ElementTree.ElementTree(tables).write(GENOME_TABLES)


def worktree(variant):
    root = ROOTS[variant]
    if root.exists():
        return
    if not GALAXY_CLONE.exists():
        run("git", "init", "--quiet", GALAXY_CLONE)
    if run("git", "cat-file", "-e", RELEASE, cwd=GALAXY_CLONE, check=False, stderr=subprocess.DEVNULL).returncode:
        print("Downloading Galaxy")
        run("git", "fetch", "--quiet", "--depth=1", "https://github.com/galaxyproject/galaxy", RELEASE, cwd=GALAXY_CLONE)
    run("git", "worktree", "add", "--detach", root, RELEASE, cwd=GALAXY_CLONE, stdout=subprocess.DEVNULL)
    if variant == "fixes":
        # A detached merge: it creates no branch in the clone and pushes nothing.
        run("git", "merge", "--quiet", "--no-edit", *FIX_BRANCHES, cwd=root)
        # The fixes change only the backend, so both variants share one environment and one client build.
        changed = output("git", "diff", "--name-only", RELEASE, "HEAD", "--", "client", "requirements.txt",
                         "lib/galaxy/dependencies", "lib/galaxy/model/migrations", cwd=root)
        unexpected = [f for f in changed.splitlines() if not f.startswith("client/src/api/schema")]
        if unexpected:
            print("warning: the fixes touch files the shared client, environment or database depends on:")
            print("\n".join(f"  {f}" for f in unexpected))
        (root / ".venv").symlink_to(ROOTS["release"] / ".venv")
        shutil.rmtree(root / "static", ignore_errors=True)
        (root / "static").symlink_to(ROOTS["release"] / "static")


def install_packages(root):
    if not (root / ".venv/bin/gunicorn").exists():
        print("Installing Galaxy's Python packages")
        run("uv", "venv", "--python", "3.12", "--allow-existing", root / ".venv")
        run("uv", "pip", "install", "--quiet", "--python", root / ".venv/bin/python", "-r", "requirements.txt",
            "--extra-index-url", "https://wheels.galaxyproject.org/simple", "--index-strategy", "unsafe-best-match", cwd=root)


def build_client(root):
    if not (root / "static/client_build_hash.txt").exists():
        print("Building the client. This takes a few minutes and about 4 GB of memory")
        env = {**os.environ, "npm_config_use_node_version": NODE, "NODE_OPTIONS": "--max-old-space-size=4096",
               "GALAXY_PLUGIN_PATH": str(root / "config/plugins/visualizations")}
        with open(LOGS / "client.log", "w") as log:
            run("pnpm", "install", "--frozen-lockfile", cwd=root / "client", env=env, stdout=log, stderr=log)
            run("nice", "pnpm", "run", "build-production", cwd=root / "client", env=env, stdout=log, stderr=log)
        shutil.rmtree(root / "client/node_modules")  # 1 GB that only the build needs


def cmd_setup(args):
    """Every part is skipped if it is already there, so this can be run again after a failure."""
    for path in (CONFIG, DATA, LOGS, ACCOUNTS):
        path.mkdir(parents=True, exist_ok=True)
    root = ROOTS["release"]
    worktree("release")
    # One waits for the network and the other for the processor
    with ThreadPoolExecutor() as pool:
        for part in [pool.submit(install_packages, root), pool.submit(build_client, root)]:
            part.result()
    welcome = root / "static/welcome.html"
    if not welcome.exists():
        shutil.copy(root / "static/welcome.sample.html", welcome)
    if not (PG / "initdb").exists():
        print("Installing PostgreSQL")
        run(MAMBA, "create", "-y", "-q", "-p", SHARED / "postgres", "-c", "conda-forge", "--override-channels", "postgresql=16")
    if not PGDATA.exists():
        # Reached only through a socket in a private directory, so it needs no password and opens no port.
        run(PG / "initdb", "-D", PGDATA, "-A", "peer", "-U", getpass.getuser(), "-E", "UTF8", "--locale=C", stdout=subprocess.DEVNULL)
        PGDATA.chmod(0o700)
    write_config()
    if not list((root / ".venv/lib").glob("python*/site-packages/psycopg2")):
        # Packages Galaxy needs only for some configurations, such as the PostgreSQL driver.
        extra = output(root / ".venv/bin/python", "-c", "import galaxy.dependencies as d; import sys; print(' '.join(d.optional(sys.argv[1])))", CONFIG / "galaxy.yml", cwd=root,
                       env={**os.environ, "PYTHONPATH": "lib"})
        run("uv", "pip", "install", "--quiet", "--python", root / ".venv/bin/python", *extra.split(),
            "--constraint", "lib/galaxy/dependencies/conditional-constraints.txt",
            "--extra-index-url", "https://wheels.galaxyproject.org/simple", cwd=root)


# --- start and stop --------------------------------------------------------


def running():
    """The server we started, or None. A recycled process ID doesn't count."""
    if not STATE.exists():
        return None
    state = json.loads(STATE.read_text())
    try:
        cmdline = Path(f"/proc/{state['pid']}/cmdline").read_text()
    except OSError:
        return None
    return state if "fast_factory" in cmdline and str(PORT) in cmdline else None


def pg_running():
    return run(PG / "pg_ctl", "-D", PGDATA, "status", check=False, stdout=subprocess.DEVNULL).returncode == 0


def start_postgres():
    if not pg_running():
        run(PG / "pg_ctl", "-D", PGDATA, "-w", "-l", LOGS / "postgres.log",
            "-o", f"-c listen_addresses='' -k {PGDATA} -c shared_buffers=64MB", "start", stdout=subprocess.DEVNULL)
    if "galaxy" not in output(PG / "psql", "-h", PGDATA, "-d", "postgres", "-Atc", "select datname from pg_database").splitlines():
        run(PG / "createdb", "-h", PGDATA, "galaxy")


def answering(patience=5):
    try:
        with urllib.request.urlopen(f"{URL}/api/version", timeout=patience) as response:
            return json.load(response)
    except (OSError, ValueError):
        return None


def cmd_start(args):
    if args.fixes and PHONE:
        die("--fixes belongs to the release server")
    variant = "fixes" if args.fixes else "release"
    state = running()
    if state:
        if state["variant"] != variant:
            die(f"the {state['variant']} server is running: run `stop` first")
        print(f"Already running at {URL}")
        return
    if answering():
        die(f"something else is using {URL}: set GFG_PORT to another port")
    if not SECRETS.exists() or not PGDATA.exists():
        cmd_setup(args)
    write_config()
    worktree(variant)
    root = ROOTS[variant]
    start_postgres()
    LOGS.mkdir(exist_ok=True)
    log = LOGS / f"galaxy-{datetime.now():%Y%m%d-%H%M%S}.log"
    env = {k: v for k, v in os.environ.items() if not k.startswith(("GALAXY_", "PYTHON", "VIRTUAL_ENV"))}
    env.update({"GALAXY_CONFIG_FILE": str(CONFIG / "galaxy.yml"), "GALAXY_VIRTUAL_ENV": str(root / ".venv"),
                "PATH": f"{root / '.venv/bin'}:{os.environ['PATH']}"})
    with open(log, "w") as fh:
        process = subprocess.Popen(
            [str(root / ".venv/bin/python"), "-m", "gunicorn", "galaxy.webapps.galaxy.fast_factory:factory()",
             "--bind", f"127.0.0.1:{PORT}", "--pythonpath", "lib", "--timeout", "300", "--workers", "1",
             "-k", "galaxy.webapps.galaxy.workers.Worker", "--config", "lib/galaxy/web_stack/gunicorn_config.py"],
            cwd=root, env=env, stdout=fh, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, start_new_session=True)
    STATE.write_text(json.dumps({"pid": process.pid, "variant": variant, "log": str(log), "url": URL,
                                 "commit": output("git", "rev-parse", "HEAD", cwd=root)}))
    began = time.time()
    while not answering():
        if process.poll() is not None:
            print(log.read_text()[-3000:])
            die(f"Galaxy stopped while starting. Full log: {log}")
        if time.time() - began > args.wait:
            die(f"Galaxy did not answer within {args.wait} seconds. Log: {log}")
        time.sleep(1)
    print(f"Galaxy ({variant}) is running at {URL} after {time.time() - began:.0f} s. Log: {log}")


def cmd_stop(args):
    state = running()
    if state:
        os.killpg(state["pid"], signal.SIGTERM)
        for _ in range(60):
            if not running():
                break
            time.sleep(0.5)
        else:
            os.killpg(state["pid"], signal.SIGKILL)
        print("Galaxy stopped")
    else:
        print("Galaxy was not running")
    STATE.unlink(missing_ok=True)
    if PGDATA.exists() and pg_running():
        run(PG / "pg_ctl", "-D", PGDATA, "-w", "-m", "fast", "stop", stdout=subprocess.DEVNULL)
        print("PostgreSQL stopped")


# --- health ------------------------------------------------------------------


def describe():
    """Facts about the running server, as run records need them."""
    state = running()
    if not state:
        return None
    version = answering(patience=120)  # a busy machine can hold Galaxy up. A stopped one refuses at once
    if not version:
        return None
    facts = {"url": URL, "variant": "phone" if PHONE else state["variant"], "commit": state["commit"][:11],
             "version": f"{version['version_major']}.{version.get('version_minor') or ''}".rstrip(".")}
    if state["variant"] == "fixes":
        facts["patches"] = [{"branch": b, "commit": output("git", "rev-parse", "--short=11", b, cwd=GALAXY_CLONE)} for b in FIX_BRANCHES]
    if PHONE:
        facts["patches"] = [{**PHONE_PATCH, "commit": PHONE_PATCH["commit"][:11]}]
    return facts


def cmd_status(args):
    facts = describe()
    if not facts:
        die("Galaxy is not running or not answering")
    problems = []
    with urllib.request.urlopen(URL, timeout=30) as page:
        if "dist/" not in page.read().decode():
            problems.append("the page does not load the client")
    repositories = [r for r in api("tool_shed_repositories", key=admin_key()) if not r["deleted"]]
    facts["tool_repositories"] = {r["name"]: r["status"] for r in repositories}
    problems += [f"{r['name']} is {r['status']}" for r in repositories if r["status"] != "Installed"]
    facts["free_disk_gb"] = shutil.disk_usage(RUNTIME).free // 10**9
    if facts["free_disk_gb"] < 5:
        problems.append("less than 5 GB of disk left")
    facts["problems"] = problems
    print(json.dumps(facts, indent=2))
    sys.exit(1 if problems else 0)


# --- tools ---------------------------------------------------------------------


def cmd_install_tools(args):
    path = Path(args.guide) if args.guide.endswith(".yml") else REPO / "content/guides" / args.guide / "depends.yml"
    wanted = yaml.safe_load(path.read_text())["tools"]
    key = admin_key()
    missing = [t for t in wanted if not tool_present(t, key)]
    shed_tools = [(t, *m.groups()) for t in missing if (m := re.fullmatch(r"(toolshed[^/]*)/repos/([^/]+)/([^/]+)/([^/]+)", t["id"]))]
    for tool, *_ in shed_tools:
        if not tool.get("revision"):
            die(f"{tool['id']} needs a `revision` in {path}")
    if shed_tools and args.from_github:
        install_from_github(shed_tools, args.from_github, key)
    for tool, shed, owner, name, _tool_name in [] if args.from_github else shed_tools:
        print(f"Installing {owner}/{name} at {tool['revision']}")
        api("tool_shed_repositories", "POST", {
            "tool_shed_url": f"https://{shed}", "owner": owner, "name": name, "changeset_revision": tool["revision"],
            "install_tool_dependencies": False, "install_repository_dependencies": True,
            "install_resolver_dependencies": False, "new_tool_panel_section_label": PANEL_SECTION,
        }, key=key, timeout=600)
    failed = [f"{t['id']}/{t['version']}" for t in missing if not tool_present(t, key, wait=60)]
    if failed:
        die("not available after installing: " + ", ".join(failed))
    for tool in wanted:
        # Without this, Galaxy strips the scripts from HTML reports. The public servers allow it for these tools too.
        if "/repos/" in tool["id"]:
            tool_id = urllib.parse.quote(f"{tool['id']}/{tool['version']}")
            api(f"sanitize_allow?tool_id={tool_id}", "PUT", key=key)
    print(f"All {len(wanted)} tools in {path} are available ({len(missing)} newly installed)")


def github_checkout(source):
    """An empty checkout of `owner/repository@commit`. A commit alone means tools-iuc."""
    repository, commit = source.split("@") if "@" in source else ("galaxyproject/tools-iuc", source)
    checkout = RUNTIME / f"{repository.split('/')[-1]}-{commit[:11]}"
    if not checkout.exists():
        run("git", "clone", "--quiet", "--filter=blob:none", "--no-checkout", f"https://github.com/{repository}", checkout)
        run("git", "sparse-checkout", "set", "--no-cone", "!/*", cwd=checkout)
        run("git", "checkout", "--quiet", commit, cwd=checkout)
    return checkout


def find_repository(checkouts, owner, name, tool_name):
    """The checkout and folder of a Tool Shed repository. Its .shed.yml says what it is called there.

    The folder can have a shorter name: heatmap2 for ggplot2_heatmap2, or datamash for datamash_ops, which is one of
    several repositories made from one folder.
    """
    for checkout in checkouts:
        folders = [file.rpartition("/")[0] for file in output("git", "ls-tree", "-r", "--name-only", "HEAD", cwd=checkout).splitlines()
                   if file.rpartition("/")[2] == ".shed.yml"]
        last = lambda folder: folder.rpartition("/")[2]  # noqa: E731
        for folder in sorted((f for f in folders if last(f) and last(f) in name), key=lambda f: -len(last(f))):
            shed = yaml.safe_load(output("git", "show", f"HEAD:{folder}/.shed.yml", cwd=checkout))
            template = (shed.get("auto_tool_repositories") or {}).get("name_template", "")
            names = {shed.get("name"), re.sub(r"{{ *tool_id *}}", tool_name, template)}
            if shed.get("owner") == owner and name in names:
                return checkout, folder
    die(f"no folder for {name} of {owner} in {', '.join(c.name for c in checkouts)}: add --from-github owner/repository@commit")


def install_from_github(shed_tools, sources, key):
    """Load tools from GitHub under their Tool Shed IDs, for when the Tool Shed can't be reached.

    The files are the ones the Tool Shed was given, as long as the commit is the one that released the version.
    """
    checkouts = [github_checkout(source) for source in sources]
    toolbox = ElementTree.parse(GITHUB_TOOLS).getroot()
    section = toolbox.find("section")
    if section is None:
        section = ElementTree.SubElement(toolbox, "section", id="field_guides", name=PANEL_SECTION)
    toolbox.set("tool_path", str(RUNTIME / "github-tools"))
    for tool, shed, owner, name, tool_name in shed_tools:
        checkout, folder = find_repository(checkouts, owner, name, tool_name)
        run("git", "sparse-checkout", "add", f"/{folder}/", cwd=checkout)
        # Galaxy finds the repository from this path, so copy the Tool Shed's layout.
        target = RUNTIME / "github-tools" / shed / "repos" / owner / name / tool["revision"] / name
        shutil.copytree(checkout / folder, target, dirs_exist_ok=True)
        files = [f for f in target.glob("*.xml") if re.search(rf'<tool [^>]*\bid="{re.escape(tool_name)}"', f.read_text())]
        if len(files) != 1:
            die(f"found {len(files)} files for {tool_name} in {folder}")
        guid = f"{tool['id']}/{tool['version']}"
        entry = ElementTree.SubElement(section, "tool", file=str(files[0].relative_to(RUNTIME / "github-tools")), guid=guid)
        for tag, text in {"tool_shed": shed, "repository_name": name, "repository_owner": owner,
                          "installed_changeset_revision": tool["revision"], "id": guid, "version": str(tool["version"])}.items():
            ElementTree.SubElement(entry, tag).text = text
        # Galaxy would take our word for the version, so check it against the file.
        found = output(ROOTS["release"] / ".venv/bin/python", "-c",
                       "import sys; from galaxy.tool_util.parser import get_tool_source as g; print(g(sys.argv[1]).parse_version())",
                       files[0], env={**os.environ, "PYTHONPATH": str(ROOTS["release"] / "lib")})
        if found != str(tool["version"]):
            die(f"{files[0]} is version {found}, not {tool['version']}: use the commit that released it")
        print(f"Loading {owner}/{name} {found} from {checkout.name}")
    ElementTree.indent(toolbox)
    ElementTree.ElementTree(toolbox).write(GITHUB_TOOLS)
    api("configuration/toolbox", "PUT", key=key)


def tool_present(tool, key, wait=0):
    """The tool answers with exactly the pinned version. Galaxy may otherwise return a near one.

    scripts/lib/online.mjs asks other servers the same way, and tests/galaxy/test_tool_versions.py compares the two.
    """
    end = time.time() + wait
    while True:
        version = urllib.parse.urlencode({"tool_version": tool["version"]})
        url = f"{URL}/api/tools/{urllib.parse.quote(tool['id'], safe='/+')}?{version}"
        request = urllib.request.Request(url, headers={"x-api-key": key})
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                if json.load(response)["version"] == str(tool["version"]):
                    return True
        except urllib.error.HTTPError:
            pass
        if time.time() >= end:
            return False
        time.sleep(2)


# --- genomes ---------------------------------------------------------------------


def cmd_install_genome(args):
    """Download a genome and index it for RNA STAR, in a folder that gets its name only when everything is there."""
    known = yaml.safe_load((Path(__file__).parent / "genomes.yml").read_text())
    if args.key not in known["genomes"]:
        die(f"genomes.yml has no {args.key}, only {', '.join(known['genomes'])}")
    if (GENOMES / args.key).exists():
        print(f"{args.key} is already indexed")
        return
    genome = known["genomes"][args.key]
    part = GENOMES / f"{args.key}.part"
    shutil.rmtree(part, ignore_errors=True)
    (part / "star").mkdir(parents=True)
    print(f"Downloading {genome['url']}")
    with urllib.request.urlopen(genome["url"], timeout=120) as response:
        packed = response.read()
    if (found := hashlib.md5(packed).hexdigest()) != genome["md5"]:
        die(f"the download has the MD5 {found}, not {genome['md5']}")
    (part / "genome.fa").write_bytes(gzip.decompress(packed))
    print("Indexing it. This takes up to four minutes and about 4 GB of memory")
    settings = [text for name, value in genome["index"].items() for text in (f"--{name}", value)]
    run("docker", "run", "--rm", "--network", "none", "--memory", "5g", "--user", f"{os.getuid()}:{os.getgid()}",
        "-v", f"{part}:/genome", "-w", "/genome", known["star"], "STAR", "--runMode", "genomeGenerate", "--runThreadN", 2,
        "--genomeDir", "star", "--genomeFastaFiles", "genome.fa", *settings, stdout=subprocess.DEVNULL)
    shutil.copy(part / "star/chrNameLength.txt", part / "chrom.sizes")
    part.rename(GENOMES / args.key)
    print(f"{args.key} is indexed. " + ("Restart Galaxy to use it: `stop`, then `start`" if running() else "Galaxy finds it at the next start"))


# --- accounts -----------------------------------------------------------------


def new_account(label):
    """Create an account and save its password and API key outside the repository."""
    name = f"{re.sub('[^a-z0-9]+', '-', label.lower()).strip('-')}-{datetime.now():%m%d%H%M%S}"
    account = {"username": name, "email": f"{name}@example.org", "password": secrets.token_urlsafe(12)}
    user = api("users", "POST", account, key=admin_key())
    account["user_id"] = user["id"]
    account["api_key"] = api(f"users/{user['id']}/api_key", "POST", key=admin_key())
    account["url"] = URL
    path = ACCOUNTS / f"{name}.json"
    write_private(path, json.dumps(account, indent=2))
    return path


def cmd_new_account(args):
    print(new_account(args.label))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("setup", help="build everything the server needs, without starting it").set_defaults(func=cmd_setup)
    start = commands.add_parser("start", help="start the server, setting it up first if needed")
    start.add_argument("--fixes", action="store_true", help="run release_26.2 with the unreleased workbook fixes merged")
    start.add_argument("--wait", type=int, default=300, help="seconds to wait for Galaxy to answer")
    start.set_defaults(func=cmd_start)
    commands.add_parser("stop", help="stop Galaxy and its database").set_defaults(func=cmd_stop)
    commands.add_parser("status", help="check health; exits 1 if something is wrong").set_defaults(func=cmd_status)
    tools = commands.add_parser("install-tools", help="install the pinned tools a guide needs")
    tools.add_argument("guide", help="guide slug, or the path of a depends.yml")
    tools.add_argument("--from-github", metavar="[OWNER/REPOSITORY@]COMMIT", action="append",
                       help="load them from this commit instead of the Tool Shed, by default of tools-iuc. Can be repeated")
    tools.set_defaults(func=cmd_install_tools)
    genome = commands.add_parser("install-genome", help="index a genome from genomes.yml for RNA STAR")
    genome.add_argument("key", help="the genome's name in Galaxy, such as sacCer3")
    genome.set_defaults(func=cmd_install_genome)
    account = commands.add_parser("new-account", help="create a fresh account; prints the file with its password and API key")
    account.add_argument("label", help="short name for the run")
    account.set_defaults(func=cmd_new_account)
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
