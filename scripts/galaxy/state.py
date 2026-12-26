"""Read what a Galaxy history holds, for the checks in evals/<slug>/checks.py. Needs only Python.

    galaxy = Galaxy.from_account("…/accounts/reader-1.json")
    state = history_state(galaxy, "Phage libraries")

`state` is plain data that can be saved as JSON. It holds no account details. See docs/EVALS.md.
"""

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


class Galaxy:
    def __init__(self, url, api_key):
        self.url, self._key = url.rstrip("/"), api_key

    @classmethod
    def from_account(cls, path):
        account = json.loads(Path(path).read_text())
        return cls(account["url"], account["api_key"])

    def read(self, path, **query):
        address = f"{self.url}/api/{path}" + (f"?{urllib.parse.urlencode(query)}" if query else "")
        with urllib.request.urlopen(urllib.request.Request(address, headers={"x-api-key": self._key}), timeout=60) as r:
            return r.read()

    def get(self, path, **query):
        return json.loads(self.read(path, **query))

    def text(self, dataset_id):
        return self.read(f"datasets/{dataset_id}/display", to_ext="txt").decode()


def history_state(galaxy, name, contents=()):
    """Everything in the newest history called `name` that isn't deleted.

    contents: [(test, parse)]. For each dataset where test(collection name, dataset) is true,
    parse(text) is saved as its "content".
    """
    found = [h for h in galaxy.get("histories") if h["name"] == name and not h["deleted"]]
    if not found:
        raise SystemExit(f"error: this account has no history named {name!r}")
    history = max(found, key=lambda h: h["update_time"])
    items = galaxy.get(f"histories/{history['id']}/contents", v="dev", limit=2000, q="deleted", qv="false")
    version = galaxy.get("version")
    state = {"history": name, "galaxy_version": f"{version['version_major']}.{version['version_minor']}", "collections": [], "datasets": []}
    jobs = {}

    def dataset(summary, collection=None):
        detail = galaxy.get(f"datasets/{summary['id']}")
        job = detail.get("creating_job")
        if job and job not in jobs:
            jobs[job] = galaxy.get(f"jobs/{job}")["tool_id"]
        record = {
            "state": detail["state"],
            "ext": detail["extension"],
            "bytes": detail["file_size"],
            "source": next((s["source_uri"] for s in detail.get("sources") or []), None),
            "tool": jobs.get(job),
        }
        for test, parse in contents:
            if record["state"] == "ok" and test(collection or summary["name"], record):
                record["content"] = parse(galaxy.text(summary["id"]))
        return record

    def leaves(collection, name, path=()):
        for element in collection["elements"]:
            here = [*path, element["element_identifier"]]
            if element["element_type"] == "dataset_collection":
                yield from leaves(element["object"], name, here)
            else:
                yield {"path": here, **dataset(element["object"], name)}

    for item in items:
        if item["history_content_type"] == "dataset_collection":
            detail = galaxy.get(f"dataset_collections/{item['id']}")
            state["collections"].append({
                "number": item["hid"], "name": item["name"], "type": detail["collection_type"],
                "state": detail["populated_state"], "message": detail["populated_state_message"],
                "elements": list(leaves(detail, item["name"])),
            })
        elif item.get("visible"):
            state["datasets"].append({"number": item["hid"], "name": item["name"], **dataset(item)})
    return state


def newest(state, name=None, test=None):
    """The newest collection with this name, or for which test(collection) is true."""
    matches = [c for c in state["collections"] if (name is None or c["name"] == name) and (test is None or test(c))]
    return max(matches, key=lambda c: c["number"], default=None)


def group_sizes(collection):
    """How many names each outer group holds: {"RYC": 5, …}"""
    groups = {}
    for element in collection["elements"]:
        groups.setdefault(element["path"][0], set()).add(element["path"][1])
    return {name: len(members) for name, members in groups.items()}


class Checks:
    """Collects results, so that one failure doesn't hide the next."""

    def __init__(self):
        self.results = []

    def equal(self, name, found, wanted):
        self.true(name, found == wanted, f"found {found!r}, wanted {wanted!r}")

    def true(self, name, passed, detail=""):
        self.results.append({"check": name, "passed": bool(passed), "detail": "" if passed else detail})

    @property
    def failed(self):
        return [r for r in self.results if not r["passed"]]

    def report(self):
        if os.environ.get("CHECKS_JSON"):  # set by `pnpm grade`, which copies the results into run.yml
            Path(os.environ["CHECKS_JSON"]).write_text(json.dumps(self.results))
        for r in self.results:
            print(f"{'ok  ' if r['passed'] else 'FAIL'} {r['check']}{': ' + r['detail'] if r['detail'] else ''}")
        print(f"{len(self.results) - len(self.failed)} of {len(self.results)} checks passed")
