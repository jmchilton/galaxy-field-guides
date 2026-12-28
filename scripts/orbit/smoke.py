"""Makes a small sample sheet the way Orbit has to: through Galaxy's API, because its own tools can't. Part of `pnpm orbit smoke`."""

import json
import os
import time
import urllib.request


def galaxy(path, payload=None):
    headers = {"x-api-key": os.environ["GALAXY_API_KEY"], "Content-Type": "application/json"}
    data = json.dumps(payload).encode() if payload else None
    with urllib.request.urlopen(urllib.request.Request(f"{os.environ['GALAXY_URL']}/api/{path}", data, headers), timeout=60) as answer:
        return json.loads(answer.read())


print("key", os.environ["GALAXY_API_KEY"])  # Orbit has to hide it
history = next(h["id"] for h in galaxy("histories") if h["name"] == "Orbit smoke test")
column = {"optional": False, "default_value": None, "description": None, "validators": [], "restrictions": None, "suggestions": None}
made = galaxy("tools/fetch", {"history_id": history, "targets": [{
    "destination": {"type": "hdca"}, "collection_type": "sample_sheet", "name": "Sheet", "rows": {"a": ["wt", 1], "b": ["mut", 2]},
    "column_definitions": [{"name": "Condition", "type": "string", **column}, {"name": "Replicate", "type": "int", **column}],
    "elements": [{"src": "pasted", "paste_content": f"gene\t{name}\n", "name": name, "ext": "tabular"} for name in "ab"],
}]})  # fmt: skip
job = made["jobs"][0]["id"]
for _ in range(60):
    if (state := galaxy(f"jobs/{job}")["state"]) in ("ok", "error"):
        break
    time.sleep(1)
sheet = galaxy(f"dataset_collections/{made['output_collections'][0]['id']}")
print(sheet["collection_type"], state, json.dumps({e["element_identifier"]: e["columns"] for e in sheet["elements"]}))
