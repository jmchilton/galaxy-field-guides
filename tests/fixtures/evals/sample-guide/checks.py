#!/usr/bin/env python3
"""A checker for the made-up guide. `pnpm grade` tells Python where scripts/galaxy is."""

import argparse
import json
from pathlib import Path

from state import Checks

parser = argparse.ArgumentParser()
parser.add_argument("--state", type=Path)
parser.add_argument("--stage")
args = parser.parse_args()
state = json.loads(args.state.read_text())
c = Checks()
c.equal("the sorted dataset starts with mango", state["sorted"][0], "mango")
if not args.stage:
    c.equal("all five fruits are there", len(state["sorted"]), 5)
c.report()
