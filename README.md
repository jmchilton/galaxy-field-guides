# Galaxy Field Guides

Hands-on tutorials for bench scientists working with [Galaxy](https://galaxyproject.org/) and with saved results. AI agents research, run, write and review them. A named person approves each one before it is published.

The [Galaxy Training Network](https://training.galaxyproject.org/) has hundreds of tutorials written by people. These guides cover gaps and link back to it.

**Status:** a preview at <https://jmchilton.github.io/galaxy-field-guides/>. All guides are drafts, because no person has approved one yet. [Report a problem](https://github.com/jmchilton/galaxy-field-guides/issues).

| Guide | What you do | Time | Status |
| --- | --- | --- | --- |
| [From a lab spreadsheet to organized data: checking seven phage libraries](https://jmchilton.github.io/galaxy-field-guides/guides/workbook-import/) | Turn a spreadsheet of links into a named, paired and grouped collection, and find the library that may be a mixture | 1 hour | Draft |
| [One analysis, two cell types: from a Galaxy Notebook to a report you can run again](https://jmchilton.github.io/galaxy-field-guides/guides/notebook-to-workflow/) | Analyze one cell type in a Galaxy Notebook, turn it into a workflow, and run that on a second cell type | 2 hours | Draft |
| [Which genes change when yeast loses CHD1? RNA-seq from a sample sheet](https://jmchilton.github.io/galaxy-field-guides/guides/sample-sheet-rnaseq/) | Describe four samples in a sample sheet, run one RNA-seq workflow, and catch samples that were mixed up | 1 hour | Draft |
| [Does copper change MtnA expression in fly heads?](https://jmchilton.github.io/galaxy-field-guides/guides/fly-copper-rnaseq/) | Distinguish read mates, repeat sequencing and four matched strains using BRC Analytics and Galaxy | 1 hour 30 minutes | Draft |
| [Is ANB1 RNA more abundant in yeast after 90 minutes under argon?](https://jmchilton.github.io/galaxy-field-guides/guides/yeast-oxygen-rnaseq/) | Follow six libraries from FASTQ to gene counts and explain the difference between mapping and assignment | 1 hour 15 minutes | Draft |
| [How does matching airway cells change the estimate for CRISPLD2?](https://jmchilton.github.io/galaxy-field-guides/guides/airway-paired-rnaseq/) | Fit two models to the same eight count tables and compare the uncertainty in a treatment effect | 1 hour | Draft |
| [Fine-tune Evo2 1B in Galaxy](https://jmchilton.github.io/galaxy-field-guides/guides/evo2-finetuning/) | Prepare the yeast reference, run a short GPU job, and check that a second job can reopen the checkpoint | 30 minutes | Draft |
| [Read a paired BRCA1 scoring report from Evo2](https://jmchilton.github.io/galaxy-field-guides/guides/brca1-evo2-scoring/) | Pair alternate and reference scores, calculate AUROC, and interpret a saved checkpoint comparison | 20 minutes | Draft |
| [Check ESM-2 scores against measured avGFP fluorescence](https://jmchilton.github.io/galaxy-field-guides/guides/esm2-avgfp-scoring/) | Calculate a masked-token score and compare a saved ESM-2 ranking with BLOSUM62 | 20 minutes | Draft |
| [Test a cell-type baseline on held-out donors](https://jmchilton.github.io/galaxy-field-guides/guides/geneformer-cell-type-baseline/) | Keep donors separated and use saved predictions to check a baseline for Geneformer | 20 minutes | Draft |

## Run it

`node scripts/preflight.mjs` says what your machine lacks.

```sh
pnpm install && pnpm setup:browser
pnpm dev        # the site with drafts
pnpm test       # all checks that need no Galaxy server
pnpm build      # the site without drafts in its lists, in dist/
```

## Find your way

- [`AGENTS.md`](AGENTS.md): how guides are made, every command, and where things are. Written for agents and useful for people.
- [`docs/CONTENT.md`](docs/CONTENT.md): how a guide is written
- [`planning/DESIGN_GOALS.md`](planning/DESIGN_GOALS.md): what the project is for
- [`docs/DECISIONS.md`](docs/DECISIONS.md): choices made along the way

## License

Text and pictures are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Code is MIT. See [`LICENSE`](LICENSE).
