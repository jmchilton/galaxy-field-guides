# Notes on the process and its documentation

Kept by the first agent that made a guide from this repository's documentation alone. Each entry says where, what I expected, and what I did instead. **Fixed** means the documentation or the script was changed.

## Setting up

1. **Tools from GitHub, `docs/GALAXY_SERVER.md`.** The Tool Shed didn't answer (`install-tools` ended in a 500 after a minute), and the page says to use `--from-github` then. It also said that a tool can't be loaded if its folder has another name than its Tool Shed repository. Two of this guide's three Tool Shed tools are like that: `heatmap2` for `ggplot2_heatmap2`, and `datamash` for `datamash_ops`. **Fixed:** the script now accepts a folder whose name is part of the repository's name, and still checks `.shed.yml`.
2. **Which commit to give `--from-github`.** The page says "the commit that released the version", and not how to find one. The commit in its example, `ea60000308`, has all three tools in the versions that usegalaxy.org and usegalaxy.eu run. The script refuses a wrong version, so trying is safe.
