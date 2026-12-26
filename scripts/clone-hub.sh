#!/bin/sh
# scripts/clone-hub.sh <new folder>: the parts of galaxy-hub that its site needs to build, for pnpm check:hub.
# About 60 MB, plus 800 MB of npm packages. A full checkout is far larger.
set -eu
git clone --quiet --depth 1 --filter=blob:none --no-checkout https://github.com/galaxyproject/galaxy-hub "$1"
cd "$1"
git sparse-checkout set --no-cone '/astro/' '!/astro/public/' '/*.md' '/.nvmrc' '/content/*.yaml' \
  '/content/projects/' '/content/people/people.yaml' '/content/usegalaxy/designations.csv'
git checkout --quiet
cd astro
npm ci --no-audit --no-fund
