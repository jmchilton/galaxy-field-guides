# Evo2 GPU boot and reader Galaxy evidence

## 2026-12-29 UTC boot checks

- The orchestrator reported that the start request succeeded at 17:33:22 UTC, the project instance was running at 17:34:44 UTC, and a hard stop was armed for 19:33:05 UTC.
- An authenticated Brev SSH command reached the exact project instance, `galaxy-evo2-dev`.
- Host `nvidia-smi` reported an NVIDIA L40S with 46,068 MiB and driver 565.57.01. Docker reported version 27.3.1 with the NVIDIA runtime available.
- The cached `nvcr.io/nvidia/clara/bionemo-framework:2.7.1` tag resolved to `sha256:7d15abfbd648915c367ec14a1eef93d4aa40f3e346bacfe63c05f9269dabd678`. A disposable, pull-disabled Docker container started by digest with `--gpus all --ipc=host` and reported the same GPU, memory and driver. The container only ran `nvidia-smi`.
- At boot, `df -BG` reported 51G available out of 124G on root (60% used) and 86G available out of 118G on the separate, writable `/data` mount (23% used).
- On the project host, Planemo reported version 0.75.48. The dedicated runtime is `/data/evo2-reader-galaxy`. The staged source checkouts resolved to [tool PR commit `b0a96cf`](https://github.com/galaxyproject/tools-iwc-lab/tree/b0a96cf1c2396f3d5b715ef7cedcf8d3385e2fc7/tools/bionemo_evo2) and [workflow PR commit `9630536`](https://github.com/galaxyproject/iwc-lab/blob/96305361ffbfeaeec77d63308a4083b11304e2fe/workflows/machine-learning/evo2-finetuning/evo2-finetuning.gxwf.yml).
- Planned binding is `127.0.0.1:8263` on the project host and planned local forwarded port is `127.0.0.1:18263`. No browser or workflow job was launched during the boot checks.

## Galaxy bootstrap

The first launch used cached Galaxy v26.1.2 at `391641a4e121216de4764ffd12b8c666859460ea` with Python 3.10.12. Dependency installation stopped at the checkout's exact `mercurial==7.2.2` requirement. Public PyPI returned HTTP 404 for that release. The retry used cached Galaxy `26.2.rc1` at `fe84c387a65aa249dfb8adf522ada0bf52cb0323`, which already requires Mercurial 7.2.6.

The first `26.2.rc1` attempt inherited Python 3.10.12 and stopped because this Galaxy source requires Python 3.11 or newer. The next launch used Python 3.12.16 installed under the dedicated runtime. No Galaxy dependency pins were changed. The pinned workflow file was parsed locally, and its four tool IDs and versions matched the pinned wrapper XML.

## Reader service ready

- Galaxy reported `26.2.rc1` on the project loopback listener at `127.0.0.1:8263`. The SSH forward had a single local listener, `127.0.0.1:18263`. HTTP checks through the forward returned 200 for the version endpoint, login page, stylesheet and both login JavaScript bundles. The matching client assets came from the existing build at the same Galaxy commit and were copied into the dedicated project runtime.
- The Galaxy configuration requires login for the UI, enables self-registration (`allow_local_account_creation`), disables email activation, and disables path-paste uploads. The anonymous history endpoint returned HTTP 200 with an empty list before handoff.
- The live tool API returned `evo2_convert` and `evo2_prepare` at `2.7.1+galaxy0`, and `evo2_train` and `evo2_probe` at `2.7.1+galaxy1`. The generated Galaxy job configuration includes `--gpus all --ipc=host --pull=never`.
- The pinned Format 2 workflow is staged for the reader to import into a newly registered account. During setup, no browser was opened and no workflow was imported or run. Validation loss and checkpoint reopening in the reader's Galaxy history remain for the separate exploration.
- After startup, root still had 51G available and `/data` had 84G available.
- The service and workflow source were handed over to the orchestrator and the reader exploration worker through the workspace terminal. The orchestrator owns the Brev lifecycle and deadline.

## Fresh-reader registration

The reader reported that direct navigation to `/register/start` did not show the form. A read-only HTTP check reproduced a 302 redirect into the login route. The reader then used **Register here** on the login page and confirmed that a fresh account could register and authenticate. No service configuration change was needed.
