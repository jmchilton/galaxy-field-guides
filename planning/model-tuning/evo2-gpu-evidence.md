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

## First reader invocation and CUDA checks

The reader submitted one bounded invocation after importing the plain FASTA. Galaxy recorded exit 1 for both `evo2_convert` and `evo2_prepare`. Their tool stderr reports CUDA initialization failure in PyTorch, with error 999 reported by the container. Conversion passed the starting-file download and digest gate before reaching that failure, according to the reader's job log inspection. The four conversion and preparation outputs were each zero bytes. Training and the separate checkpoint probe were paused, so there was no trained archive to measure or trace.

- A standalone one-element PyTorch allocation in the exact cached image failed during CUDA initialization (exit 1). Its Docker flags were `--pull=never --gpus all --ipc=host`, which also appeared in the retained Galaxy job scripts. Galaxy used a numeric container user and specified no explicit CUDA or NVIDIA environment overrides in those scripts.
- The host and standalone container exposed `/dev/nvidia0`, `/dev/nvidiactl`, `/dev/nvidia-uvm`, and `/dev/nvidia-uvm-tools`. UVM node major 234 matched the loaded driver. The installed CDI specification listed the nodes and NVIDIA driver libraries for 565.57.01. The kernel journal for this boot showed zero NVIDIA Xid entries at the check.
- Host `cuInit(0)` returned `CUDA_SUCCESS`. A separate host CUDA driver probe created a context, allocated and wrote four device bytes, and synchronized successfully. A loader check mapped `libcuda.so.565.57.01` from `/usr/lib/x86_64-linux-gnu` in both the host and the same-flags container. [NVIDIA CUDA initialization guidance](https://docs.nvidia.com/nim/large-language-models/troubleshooting/cuda-driver)
- Docker 27.3.1 used systemd cgroup v2 with the NVIDIA runtime as the default and NVIDIA runtime mode set to `cdi`. The approved native Docker CDI test with the Galaxy job's numeric user exited 125 before starting a container. Docker reported `could not select device driver "cdi" with capabilities: []`.
- A second CDI test used the NVIDIA runtime with `NVIDIA_VISIBLE_DEVICES=nvidia.com/gpu=all`, the same cached digest and Galaxy's numeric user. PyTorch still failed at CUDA initialization (exit 1). The test left the service, Docker daemon and driver settings in place. [NVIDIA Container Toolkit CDI guidance](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/1.20.3/cdi-support.html)

- A direct `libcuda` probe in the same NVIDIA-runtime CDI container used Galaxy's numeric user and mapped `/usr/lib/x86_64-linux-gnu/libcuda.so.565.57.01`. It failed at the first CUDA call, `cuInit(0)`, with `999 CUDA_ERROR_UNKNOWN`. The host passed initialization and allocation with that driver version. The container failure occurred before PyTorch could participate.

- The final explicit-device test attached `/dev/nvidia0`, `/dev/nvidiactl`, `/dev/nvidia-uvm`, and `/dev/nvidia-uvm-tools` through Docker in the same NVIDIA-runtime CDI container. The result remained `999 CUDA_ERROR_UNKNOWN` at `cuInit(0)` (exit 1).

No tested container configuration passed CUDA compute in this boot. The workflow was left with the recorded failed conversion and preparation and paused downstream jobs. Checkpoint size, digest and lineage beyond those failed jobs remain unavailable.

## Private-service release

The dedicated Galaxy process was stopped gracefully. The project loopback listener on port 8263 and the local SSH forward on port 18263 both closed. NVIDIA reported zero active GPU compute processes. The `/data` runtime, Galaxy database and failed job files were preserved. The orchestrator received the release and owns the Brev stop and stopped-state verification.

## AWS replacement cold-start plan

AWS lists the G6e.2xlarge with a single nominal 48 GB L40S, 8 vCPUs, 64 GiB RAM and 450 GB of local instance storage. Verify the actual driver, GPU, mounts, Docker data root and free space on the assigned instance. Use persistent storage for the Galaxy database, job evidence and any retained checkpoint. AWS clears EC2 instance-store data on stop. The earlier run measured a 2.7 GB model download, a roughly 2.1 GB converted archive and a roughly 15.5 GB trained archive. Allow room for unpacked copies and for the container image download and extraction on Docker's own filesystem. [AWS G6e specifications](https://aws.amazon.com/ec2/instance-types/g6e/) · [EC2 instance store lifetime](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-store-lifetime.html)

The first GPU check is a one-element PyTorch CUDA allocation and synchronization under the intended Galaxy numeric user, using the same BioNeMo digest as above. The cold-start scripts gate Galaxy configuration on a passing probe from the same boot and user. The prepared setup uses the same Galaxy commit, CPython 3.12.16, Planemo 0.75.48, and exact lab tool and workflow commits. It preinstalls the matching client bundle before Galaxy startup so no client build is required.

The local client archive is 9,725,707 bytes and has SHA-256 `f983acb0e932b1f241897a56c654cc27a2bbf260afc13c4d9c54bca5a849b0ab`. Its build marker, CSS, and both login JavaScript bundles matched the assets from the exact local Galaxy checkout byte for byte. The client and source archives passed the local bundle checksum check.

## AWS replacement observations

- SSH reached the separately authorized `galaxy-evo2-aws-reader`. The host reported an L40S with 46,068 MiB, NVIDIA driver 595.112.13, NVIDIA Container Toolkit 1.20.3, and Docker 29.10.2 with the NVIDIA runtime selected.
- Persistent root and `/data` shared a 117G filesystem, with 63G free before the pull. The separate `/opt/dlami/nvme` instance store reported 391G free. Its ext4 mount was writable and traversable by the intended Galaxy user, with options `rw,noatime,nodiratime` and mount mode 1777. It is suitable for an owned job working directory or replaceable image layers.
- The public manifest for the pinned image listed 95 compressed layers totaling 17,537,159,761 bytes. The root filesystem fell to 15.83 GiB free during the cold pull. The scoped pull received SIGINT. The exact image nevertheless became registered with Docker-reported size 54,673,677,975 bytes. The initial gate returned exit 1 after registration and did not record a completed tensor synchronization.
- Docker reported the overlayfs backend through `io.containerd.snapshotter.v1`. The image store used `/var/lib/containerd` on root and occupied about 54.7 GB. Docker's own data root was about 217 KB. The approved relocation quiesced Docker and containerd on the replacement and began copying the image store to a dedicated NVMe directory. The original store remained intact during copying. [Docker containerd image store documentation](https://docs.docker.com/engine/storage/containerd/)

The first relocation copy was stopped before cutover because its measured rate would make copying the extracted store much slower than pulling anew. Docker and containerd restarted with the unchanged original configuration and root-backed image store. The original pinned image and the incomplete NVMe copy remained in place.

On the restored original store, the replacement passed the exact digest's one-element PyTorch CUDA allocation, value check and synchronization as the intended numeric Galaxy user. The container reported NVIDIA L40S and PyTorch CUDA 12.9. The gate was recorded on that boot. No reader Galaxy configuration or workflow ran before this successful compute check.

The clean replacement image store was bind-mounted at `/var/lib/containerd` from an owned subdirectory on the NVMe filesystem. The exact digest repulled there and passed the same synchronized CUDA tensor test. Docker registered the exact pinned tag on NVMe. The original store held only the same BioNeMo digest reference for this image. That exact original reference was released after the NVMe gate, with other cache entries left in place. Root still had 12G free immediately after the release. The attached persistent disk had a 119.9G root partition and only small boot partitions, with no separate unused persistent volume in the block inventory.

The replacement reader Galaxy is on remote loopback port 8263, forwarded through local loopback port 18264. Its version API, login page, stylesheet and both JavaScript bundles returned HTTP 200. The service reported Galaxy `26.2.rc1`, and all four pinned tool versions resolved. Effective configuration enables local registration without email activation. The matching assets were installed from the hash-verified client archive. SQLite and logs are under persistent `/data/evo2-reader-galaxy`. The job working directory and object store are separate mode-0700 directories on the ephemeral NVMe mount. The starting and trained archives must be verified and preserved on the authorized persistent workspace before stop.

## Replacement remote browser fallback

The replacement had no installed Chrome or Chromium executable or owned NVMe browser cache before the fallback. The approved Playwright Jammy image `mcr.microsoft.com/playwright@sha256:5998689d6e9096a1dcf8340e960a35fe4369b933bc0746d0e1ec83348e084673` was staged on its NVMe Docker store. The owned mode-0700 browser directory uses `@playwright/test` 1.66.1. One host-networked headless smoke reached the private Galaxy version endpoint with HTTP 200. Chromium launch took 138 ms, and launch plus the check took 191 ms. The check made no login or workflow request.

The standalone reader scripts, plain FASTA and pinned workflow were staged in the owned NVMe work directory. The remote input checksums matched the local FASTA and exact pinned workflow. The nested private directory was empty at handoff.

## Successful replacement reader run and preserved archives

The reader submitted one browser invocation, `e24f166a4314c96d`, using the pinned plain yeast FASTA, two training steps and micro-batch size one. All four pinned jobs succeeded. The reader confirmed the separate probe staged and unpacked the trained checkpoint, then authorized archive reads. Read-only Galaxy records independently confirmed both checkpoint input and output associations before transfer.

| Role | Producing job and consuming job | Exact bytes | SHA-256 |
| --- | --- | ---: | --- |
| Starting checkpoint | `evo2_convert` `3a59406aeffb898d` to `evo2_train` `7b453e5aea1dc793` | 2,217,451,520 | `21deb0c0d6ae4b6b302fa4e4cc82f6e5b658d3dddfe6f06d127ef5a5712d1e80` |
| Trained checkpoint | `evo2_train` `7b453e5aea1dc793` to the separate `evo2_probe` job `ee62460d94e890db` | 15,517,624,320 | `2449509e96a0498c4dffabd4c383531e5ab725490359bbe1162b47f697a7f1d3` |

Both archives were streamed into temporary names on the authorized persistent workspace. Their copied sizes and SHA-256 digests matched the source, then both archives and the runtime and lineage manifest were finalized with mode 0600. The two archive files and manifest were verified to be present with no partial files.

The replacement's dedicated Galaxy process stopped gracefully. Project loopback port 8263 and the local SSH forward on port 18264 both closed. NVIDIA reported zero active GPU compute processes. The orchestrator received the release for the named Brev stop.


## Science review of the original probe

The review confirmed that the probe used the exact trained archive as a Galaxy input, unpacked it and completed a step. Its saved command used `--disable-checkpointing`. The pinned BioNeMo 2.7.1 trainer uses this switch for the checkpoint callback and for the `AutoResume` model-state restoration path. The completed step and validation value establish that the job ran. Evidence of restored weights must come from a corrected probe that confirms the load from the exact archived weights. The two byte-verified archives remain available for the follow-up. [Pinned trainer source](https://docs.nvidia.com/bionemo-framework/2.7.1/main/references/API_reference/bionemo/evo2/run/train/)

## Cold-restart checklist

The orchestrator reported that the named stop was accepted and the replacement was `STOPPING`. Use this checklist after a separately authorized start of `galaxy-evo2-aws-reader`. The orchestrator verifies the instance state and current rate and arms the stop deadline.

1. **Verify the new boot and storage.** Check the host L40S, driver, NVIDIA Container Toolkit and Docker backend. Use `lsblk -o SIZE,MOUNTPOINTS`, `findmnt -T /opt/dlami/nvme` and `df -h / /data /opt/dlami/nvme`. Confirm that `/opt/dlami/nvme` is a separate writable mount. The previous boot used ext4 with `rw,noatime,nodiratime`. If the expected mount is missing, confirm the instance-store device and approved mount procedure before creating any directories there. EC2 stop clears the previous NVMe data.
2. **Reestablish the owned NVMe layout.** Create fresh mode-0700 directories for the containerd image store, Galaxy job working files and dataset object store. The image store belongs to the daemon, and the job and dataset directories belong to the Galaxy service user. With no active containers, quiesce only the replacement Docker and containerd services. Bind the fresh NVMe image directory at `/var/lib/containerd` on the tested snapshotter backend, restart the services and use `findmnt -T /var/lib/containerd` to confirm it is backed by NVMe before pulling. Preserve the original root store and any unrelated references. Keep SQLite, runtime configuration and small logs on persistent `/data`. The cold BioNeMo pull represents 16.33 GiB in compressed layers and occupied about 55 GB once registered, before job scratch and datasets.
3. **Run the image gate before Galaxy.** Pull the exact digest below if it is absent from the NVMe-backed store. Verify the local repository digest, and register `nvcr.io/nvidia/clara/bionemo-framework:2.7.1` against that same image ID for the wrapper XML. Check for an existing tag collision before setting the tag. With the intended Galaxy numeric user, run this gate and record the result for this boot.

   ```bash
   image=nvcr.io/nvidia/clara/bionemo-framework@sha256:7d15abfbd648915c367ec14a1eef93d4aa40f3e346bacfe63c05f9269dabd678
   docker image inspect "$image" --format '{{json .RepoDigests}}'
   docker run --rm --pull=never --gpus all --ipc=host \
     --user "$(id -u):$(id -g)" --entrypoint /usr/bin/python "$image" -c \
     'import torch; x = torch.ones((1,), device="cuda"); torch.cuda.synchronize(); assert x.item() == 1; print(torch.cuda.get_device_name(), torch.version.cuda)'
   ```

4. **Check the persistent runtime and start a fresh reader state.** Check that the prior `/data/evo2-reader-galaxy` SQLite database and logs are on persistent disk. With the old service offline, open SQLite read-only and run `PRAGMA quick_check` before treating that database as evidence. Verify the reusable Galaxy checkout at `fe84c387a65aa249dfb8adf522ada0bf52cb0323` (26.2.rc1), Python 3.12.16, Planemo 0.75.48 and the client archive checksum above. Use a fresh database and object store for the new reader. The old database can still list dataset IDs whose files were on the cleared NVMe mount. Create a fresh account and history and verify the selected inputs, workflow and four tool versions there. For a checkpoint reuse route, import the preserved archive from the authorized workspace, verify it against the manifest, and record the new dataset's lineage to that archive. Verify the service on remote loopback port 8263 and its separate local loopback forward, previously port 18264.
5. **Use the remote browser fallback if the local reader slot is unavailable.** Restage the official Playwright Jammy digest recorded above on NVMe. In an owned mode-0700 NVMe work directory, install exactly `@playwright/test` 1.66.1 with browser download disabled. Keep the npm cache, temporary files, staged reader scripts and verified input files there. Launch headless Chromium with the tested `--network=host --ipc=host --init` flags, the Galaxy numeric user and the work directory mounted at `/workspace`; set `PLAYWRIGHT_BROWSERS_PATH=/ms-playwright`. Smoke only `http://127.0.0.1:8263/api/version` first. After the reader slot is released, use **Register here** for a fresh account. Keep its credentials in the private directory outside Git.
6. **Save evidence before release.** Verify the bounded settings, indexed splits and the separate probe’s checkpoint input. Require positive evidence that it restored the trained model state. Preserve job lineage, metrics, small logs and the starting and trained archives in the authorized persistent workspace. Verify byte counts and SHA-256 before finalizing files. Close the dedicated Galaxy and tunnel and confirm zero active GPU compute before releasing the instance to the orchestrator for the named stop.

### Replay and Orbit allowance

The successful four-job invocation took about 8 minutes 14 seconds from job creation to the first all-green poll. That excludes opening the reader, upload, workflow import and archive transfer. The two archives totaled 17,735,075,840 bytes. The following are planning allowances for a cold boot with the persistent runtime and matching client available.

| Future window | Allowance | Compute estimate |
| --- | --- | ---: |
| One bounded browser replay | Up to 90 minutes, including 15–25 minutes for cold storage, image, CUDA and service checks, 15–30 for reader and workflow checks, and 10–15 for archive verification, transfer and release. The remaining time is contingency. | $4.04 |
| First isolated Evo2 Orbit run | Up to 120 minutes in a separate window. Allow 30–60 minutes for the guided route and its Galaxy work, plus cold boot, preservation and release. Prepare Orbit login, route and state checks before starting Brev. Use the private loopback forward and a fresh supplied account. Preflight workflow import, the bounded two-step proposal and the checkpoint lineage checks. | $5.38 |

Estimates use the recorded $2.690496/hour replacement compute rate. Recheck the rate and storage and transfer charges before scheduling. Orbit also uses its subscription allowance. The Evo2 Orbit route and its wall time remain unverified. Schedule one heavy run at a time and reserve the final 15 minutes of either window for preservation and shutdown. [Brev ledger](BREV.md) · [Orbit runbook](../../docs/ORBIT.md)

## Positive standalone weight restoration

At 20:18:20 UTC the replacement ran the corrected probe, tool source `22721ed551d116d893a68125e515e5a6adccf923`, in one fresh directory against the preserved trained archive. The exact BioNeMo digest passed synchronized CUDA allocation under the Galaxy numeric user. The staged archive independently matched its original 15,517,624,320 bytes and SHA-256. The run used mock data, a single training step, at most one validation batch, a read-only input mount and a container with networking disabled.

The installed source comparison covered 14 methods. Eleven normalized methods matched the pinned reference. The other three changed fresh-run log wording, sharded checkpoint metadata lookup on the same selected load path and metadata on the intercepted save path. An independent science reviewer checked those paths and the model application fallback before the run. The probe accepted only selective model-state application from the staged checkpoint and observed completion at step 1.

The outer command exited 0 after 90 seconds. The [fresh receipt](evo2-standalone-restore-receipt.json) records successful model-state restoration, no optimizer restore and one completed step. No new checkpoint archive was exported. No older Transformer Engine missing-state fallback warning appeared. The distributed reader did emit a sharded-state key warning. The proof is for the standalone restore from this exact archive. The corrected end-to-end Galaxy invocation and separate attestation of starting weights in training are pending.

## Corrected AWS reader and restore gate

The next authorized boot recovered from an initial unhealthy status. The intended Galaxy numeric user passed the one-element synchronized CUDA tensor test on the L40S after the exact BioNeMo digest was registered on the owned NVMe-backed store. The standalone gate used the previously preserved trained archive after an independent digest check and the corrected tool files at `22721ed551d116d893a68125e515e5a6adccf923`. Its single mock-data step and validation batch completed in about 90 seconds. The outer process exited zero and the fresh receipt bound the previous archive SHA-256 `2449509e96a0498c4dffabd4c383531e5ab725490359bbe1162b47f697a7f1d3` to successful model-state application, no optimizer-state restore and one training step. The probe exported no checkpoint. Installed source review confirmed the selective model-state load and the Transformer Engine compatibility fallback, which tolerates missing metadata entries ending in `_extra_state`.

The corrected private Galaxy used source `fe84c387a65aa249dfb8adf522ada0bf52cb0323` (26.2.rc1), Python 3.12.16 and Planemo 0.75.48. It started with a new persistent SQLite database at `/data/evo2-restore-reader-galaxy/galaxy.sqlite` and owned NVMe job and object directories. The corrected companion at `09a9ae4bb1654f028034f11b4b506929486ab316` had SHA-256 `1741fb1cce719cf5db2a29a4686ddac013eb6e40b16f3f31e66546cef848964a`. Convert and prepare resolved at `2.7.1+galaxy0`, train at `2.7.1+galaxy1`, and probe at `2.7.1+galaxy2`. The remote loopback login, version and client assets returned HTTP 200 through the direct private forward before reader handoff. Registration was enabled without email activation.

The reader submitted one corrected browser invocation `fabf207648dc753e` in history `e6c20acd3c5bd085`, with the pinned plain yeast FASTA, two training steps and micro-batch size one. All four jobs finished successfully in about 8 minutes 9 seconds from job creation to the last update. The training log recorded the starting-checkpoint selective restore start and finish. The separate corrected probe reported one step, one validation batch, a positive model-state restore and no optimizer-state restore. The produced receipt HDA `3d92a74591130798` had SHA-256 `6ef64d85c8fcbd18ffd871e670e1c93c447d7cbc6d9829047855910fb4125fd2`. Its archive digest matched the independently hashed trained object on the VM. Independent split counts were bound to the prepare output HDA used by both train and probe.

| Role | HDA | Producing job | Consuming job | Exact bytes | SHA-256 |
| --- | --- | --- | --- | ---: | --- |
| Starting checkpoint | `e6c20acd3c5bd085` | `e6c20acd3c5bd085` | `42372b3b7413fabe` | 2,217,451,520 | `b038bbf6120afcc6afd93bb1651ef051459c6fb4424a804e2e93edd414baac89` |
| Trained checkpoint | `7abc67cbfb1c11a9` | `42372b3b7413fabe` | `9451244443be8cc7` | 15,517,624,320 | `5667c16cce596a1ad2156a922eb34a3c08a99ea4c9da82ce32a8f872db37d2fd` |

The two archive files and sanitized manifest were finalized in the dedicated `evo2-corrected-artifacts` scratch directory after fresh source and destination hashes matched. The earlier pair is in its separate directory. The destination had 22,273,298,432 bytes free after preservation.

## Corrected read-only relay acceptance

After the reader released access, direct local Galaxy port 18265 closed. The separately authorized relay binds VM loopback port 8264 and uses its own local loopback forward on port 18266. The actual operator-admitted `{state,splits}` response returned HTTP 200 and was 10,053 bytes. The final corrected grader passed all 16 checks on that exact served state with independent trained-archive and indexed-data attestations. Missing and wrong tokens returned 401. Arbitrary query, raw archive, job stderr and cross-history requests returned 404. The generic principal and version handshake succeeded. Synthetic tests verified all other methods are blocked and no redirect or proxy request reaches upstream. The relay acceptance check made no Orbit conversation or browser launch.

Orbit's runner required three fixed idle and recent-job polls. The relay gained authenticated snapshot-local handlers for those exact queries. Both active lists returned empty and the recent-job poll returned the completed probe `9451244443be8cc7` with its recorded update time of 20:41:31.011078 UTC. The relay restarted on the same forward and scoped token. Galaxy remained running on its original process IDs. The served corrected state still passed all 16 checks. The relay tests verified denied query variants and zero upstream requests for these poll handlers.
