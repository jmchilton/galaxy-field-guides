# Sources for Evo2 fine-tuning outline

Checked 2026-12-28 by reading the linked pages. "Checked" below means the
source states the fact, not that this project has reproduced the result.

- [NVIDIA BioNeMo Evo2 fine-tuning tutorial](https://docs.nvidia.com/bionemo-framework/latest/main/examples/bionemo-evo2/fine-tuning-tutorial/): full tutorial read for CLI sequence, example settings, GPU memory, and limits of its short run. Its page uses a nightly container in one cluster example; the chosen `2.7.1` tag passed preprocessing, conversion, a two-step training run, and a second-job checkpoint reuse probe on disposable GPU-backed Galaxy 26.1.
- [GTN machine-learning pathway](https://training.galaxyproject.org/training-material/learning-pathways/machine-learning.html) and [DNA sequence classification fine-tuning tutorial](https://training.galaxyproject.org/topics/statistics/tutorials/genomic-llm-finetuning/tutorial.html): checked for topic overlap. They do not document this BioNeMo Evo2 Galaxy route.
- Searched `galaxyproject.org`, `docs.galaxyproject.org`, and `help.galaxyproject.org` for Evo2 BioNeMo fine-tuning on 2026-12-28; no matching Galaxy-specific guide found in those searches.
- [NCBI BioProject PRJNA128](https://www.ncbi.nlm.nih.gov/bioproject/128/) and [NCBI Genome Data Viewer](https://www.ncbi.nlm.nih.gov/gdv/?org=saccharomyces-cerevisiae-s288c): checked for the S288C R64 assembly identity.
- [NCBI S288C R64 FASTA](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/GCF_000146045.2_R64_genomic.fna.gz) and [directory checksums](https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/146/045/GCF_000146045.2_R64/md5checksums.txt): downloaded and checked MD5, SHA-256, 17 record names, and 12,157,105 uncompressed bases on 2026-12-28.
- [NCBI policies](https://www.ncbi.nlm.nih.gov/home/about/policies/): checked for reuse caveat. Public access does not itself establish that every deposited sequence has no third-party rights.
- [Hugging Face model metadata API](https://huggingface.co/api/models/arcinstitute/savanna_evo2_1b_base?blobs=true): checked for revision, Apache-2.0 license, file size, and SHA-256 of the `.pt` file.
- [Galaxy Field Guides Orbit process](../../../docs/ORBIT.md) and [Orbit page skill](../../../skills/orbit-page/SKILL.md): checked for when an Orbit route can be made and how it must be tested.
