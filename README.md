# Galaxy Field Guides

Hands-on [Galaxy](https://galaxyproject.org/) tutorials for bench scientists. AI agents research, run, write and review them. A named person approves each one before it is published.

The [Galaxy Training Network](https://training.galaxyproject.org/) has hundreds of tutorials written by people. These guides cover gaps and link back to it.

**Status:** early. The site and tools work. No guide has been published, because none has a human maintainer yet.

## Run it

`node scripts/preflight.mjs` says what your machine lacks.

```sh
pnpm install && pnpm setup:browser
pnpm dev        # the site with drafts
pnpm test       # all checks that need no Galaxy server
pnpm build      # the public site, in dist/
```

## Find your way

- [`AGENTS.md`](AGENTS.md): how guides are made, every command, and where things are. Written for agents and useful for people.
- [`docs/CONTENT.md`](docs/CONTENT.md): how a guide is written
- [`planning/DESIGN_GOALS.md`](planning/DESIGN_GOALS.md): what the project is for
- [`docs/DECISIONS.md`](docs/DECISIONS.md): choices made along the way

## License

Text and pictures are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Code is MIT. See [`LICENSE`](LICENSE).
