# BRCA1 cold-start procedure

Offline handoff for the next authorized window on the existing project replacement `galaxy-evo2-aws-reader`. The Brev orchestrator verifies the instance and rate, starts and stops it, and arms an independent deadline. The first scope is one private 84-row retrospective BRCA1 pilot. The paired prediction jobs and report have not run on Galaxy. [BRCA1 readiness](brca1-readiness.md) · [GPU history and restart evidence](evo2-gpu-evidence.md) · [Brev ledger](BREV.md)

## Frozen sources and inputs

| Item | Pin |
| --- | --- |
| Galaxy, Python, Planemo | `fe84c387a65aa249dfb8adf522ada0bf52cb0323` (26.2.rc1), CPython 3.12.16, Planemo 0.75.48 |
| Tools | `76acbf6ac18c1af7d8742ffbb3ea29eafccf389c` under scratch `brca1-corrected-pair-tools`. Exact IDs `evo2_brca1_smoke_predict` and `evo2_brca1_smoke_report`, both `2.7.1+galaxy1`. |
| Workflow | `1761c48d85616feee8898c9eabcd93f311d613dd` under scratch `brca1-corrected-pair-workflow`. Release `0.2`, `workflows/machine-learning/evo2-brca1-smoke/evo2-brca1-smoke.gxwf.yml`, SHA-256 `8e952213018a68c342f41c75aebe606ed3c87167866aee5e532fcf5c5a037ef2`. |
| Shared predictor and report image | `nvcr.io/nvidia/clara/bionemo-framework:2.7.1@sha256:7d15abfbd648915c367ec14a1eef93d4aa40f3e346bacfe63c05f9269dabd678` |
| Internal pilot package | `brca1-pilot-corrected.7mWCvE` in owner-private project scratch, including t4g's checked runbook, cohort preflight, export verifier and guarded operator. Verify the current guard revision with t4g before use. |

The predictor and report XML hashes at the exact tools commit are `c599c7e745ca76000b672110a6bef673327ae6aa59769e2c1e25d8b932e11bda` and `5e8e0ce9239e7f4157b5be9ed6314bf95305d43a2d6004df5eaa33b944300fec`, respectively. Both archive inputs come from corrected invocation `fabf207648dc753e` and its verified manifest in private scratch `evo2-corrected-artifacts`.

| Input | Type | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| Findlay workbook `41586_2018_461_MOESM3_ESM.xlsx` | `xlsx` | 2,268,761 | `0100fc651b6ec6015f02a5813660afdcf9cf3969790992104e99e74f7348d0fd` |
| GRCh37.p13 chr17 `GRCh37.p13_chr17.fna.gz` | `fasta.gz` | 23,195,609 | `d50b4616790d7352c5025bcf9070a4de4f76bab41c6d2dcd504382c67c5534fb` |
| Starting checkpoint TAR | `tar` | 2,217,451,520 | `b038bbf6120afcc6afd93bb1651ef051459c6fb4424a804e2e93edd414baac89` |
| Tuned checkpoint TAR | `tar` | 15,517,624,320 | `5667c16cce596a1ad2156a922eb34a3c08a99ea4c9da82ce32a8f872db37d2fd` |

Use the project-private copies of the workbook and gzip from Arc commit `3819474bee6c24938016614411f1fa025e542bbe`. The intended smoke cohort has 84 assay rows, 79 distinct reference windows and a frozen cohort SHA-256 `80cd075e343987e772a51d10def657f4ee4860f1b3ac679926a7f74b400e44ea`. Its source and checksum preflight reports aggregate results only. [Pinned Arc inputs](https://github.com/ArcInstitute/evo2/tree/3819474bee6c24938016614411f1fa025e542bbe/notebooks/brca1) · [Source audit](brca1-source-audit.md)

## Boot, disk and CUDA gates

1. After the separate start notice, verify the exact instance and fresh boot. Check driver, GPU and Docker with `nvidia-smi`, `docker info`, and the toolkit version. Use `lsblk -o SIZE,MOUNTPOINTS`, `findmnt -T /opt/dlami/nvme` and `df -B1 / /data /opt/dlami/nvme`. Record filesystem identity and mount options. Root and `/data` shared the persistent filesystem on the previous boot. EC2 stop clears local NVMe.
2. Reestablish the owned NVMe-backed containerd store following the corrected AWS restart procedure. Confirm the effective backend and mount of `/var/lib/containerd` before pulling. Use the exact repository digest, verify the registered image and its image ID, then verify that the tagged digest reference resolves to it. Hold on a tag collision or wrong digest. The previous compressed pull was about 16.33 GiB and the registered store occupied about 55 GB. Confirm actual root use during the pull. [Prior cold-restart procedure](evo2-gpu-evidence.md#cold-restart-checklist)
3. Run one synchronized CUDA tensor with the intended numeric Galaxy user. Record a gate tied to the current boot, exact digest and numeric UID:GID before configuring Galaxy. The separate one-GPU worker does not compensate for a failed tensor test.

   ```bash
   image='nvcr.io/nvidia/clara/bionemo-framework:2.7.1@sha256:7d15abfbd648915c367ec14a1eef93d4aa40f3e346bacfe63c05f9269dabd678'
   docker image inspect "$image" --format '{{.Id}} {{json .RepoDigests}}'
   docker run --rm --pull=never --gpus all --ipc=host \
     --user "$(id -u):$(id -g)" --entrypoint /usr/bin/python "$image" -c \
     'import torch; x = torch.ones((1,), device="cuda"); torch.cuda.synchronize(); assert x.item() == 1; print(torch.cuda.get_device_name(), torch.version.cuda)'
   ```

4. Put the replaceable job working directory, object store, client/bootstrap cache and upload staging in separate owned mode-0700 directories on verified NVMe. Put fresh SQLite, private service configuration and small logs on persistent `/data/brca1-reader-galaxy`. Verify mount identity for each write-heavy path and track actual free bytes during accepted uploads and jobs. The four inputs total 17,760,540,210 bytes, or about 16.54 GiB. Budget one staging copy, one Galaxy object-store copy, up to about 14.5 GiB for the larger archive unpack, plus working headroom. t4g's pilot budget is at least 50 GiB across relevant filesystems with at least 20 GiB free on job scratch during prediction. For a single shared NVMe filesystem that will retain both copies, target at least 70 GiB free after registering the image and before staging, which covers two copies, one unpack and a 20 GiB floor. Count shared filesystems once. Use the actual layout to reassess if a component will land on root or persistent disk. Record both current free space and the estimate before releasing the pilot.

## Fresh private service and one worker

Use the verified existing Galaxy client bundle and prior private launcher pattern in a new runtime. Recheck the reused assets and exact Galaxy commit. Install only the exact tool source for this slice. Start with an empty SQLite database and empty object and job stores. Require login, ordinary fresh registration and no email activation, with keys in mode-0600 files. Bind remote `127.0.0.1:8263` only if free. Use a new private local forward, with port `18268` as a candidate to check for collisions on both ends. The previous corrected runtime remains available as evidence. [Private reader setup](evo2-gpu-evidence.md#corrected-aws-reader-and-restore-gate)

Use one shared local runner with one worker and explicit tool destinations. Set the private launcher's `--job_config_file` to the verified configuration. With a custom file, the effective runner stanza sets concurrency. The CPU report reuses the exact digest without forwarding GPU devices. The standard private default destination is for Galaxy staging tools such as uploads.

```yaml
runners:
  local:
    load: galaxy.jobs.runners.local:LocalJobRunner
    workers: 1
execution:
  default: local
  environments:
    local:
      runner: local
    brca1_gpu:
      runner: local
      docker_enabled: true
      docker_sudo: false
      require_container: true
      docker_run_extra_arguments: "--gpus all --ipc=host --pull=never"
    brca1_report:
      runner: local
      docker_enabled: true
      docker_sudo: false
      require_container: true
      docker_run_extra_arguments: "--pull=never"
tools:
  - id: evo2_brca1_smoke_predict
    environment: brca1_gpu
  - id: evo2_brca1_smoke_report
    environment: brca1_report
```

Verify the actual loaded job config, GPU destination and CPU route, one local worker and an otherwise idle GPU before releasing submission. Verify the private service and forwarded version and client assets, fresh registration, the exact two installed versions and availability of `xlsx`, `fasta.gz` and `tar`. Browser staging, if released separately, can reuse the pinned Playwright Jammy image and 1.66.1 package recorded for Evo2. [Pinned Galaxy job configuration example](https://github.com/galaxyproject/galaxy/blob/fe84c387a65aa249dfb8adf522ada0bf52cb0323/lib/galaxy/config/sample/job_conf.sample.yml)

## Admission, one invocation and release

- The authorized operator creates a fresh non-admin account and single private history. Verify the history owner and sharing state. Import the exact companion bytes and verify the stored workflow ID and exact instance/version mapping plus the normalized four-input, three-job graph. Test the installed name against t4g's guard before submission. Previous UI imports can append an import suffix, so a mismatch needs a reviewed import or guard resolution before the paid job.
- Stage the four exact inputs over the approved private path. Use the guard's fetch plan and explicit datatype with no automatic decompression, archive expansion or newline conversion. Verify byte counts, digests and HDA ownership again after upload on the actual stored objects. Preserve matching lineage for both reader archives.
- Write the guard's owner-private admission receipt only after these observations. It uses the literal Galaxy port, fresh non-admin `owner_id`, `history_id`, `workflow_instance`, and the four distinct HDA bindings in `datasets` under `workbook`, `reference`, `starting`, `tuned`. Record verified stored workflow ID/version alongside the instance. Copy the guard's exact `galaxy_commit`, `tools_commit`, `workflow_commit`, `workflow_sha256` and `container_digest` literals, with integer `job_workers` equal to 1 and `exclusive_gpu` equal to true. Use mode 0600 and keep any API key in the operator subprocess environment and outside the receipt. Verify zero previous invocations before t4c releases the guard's one authorized submit.
- The starting and tuned predictor steps are siblings, so observe nonoverlapping GPU intervals under the one worker. Use the pinned precision and record actual GPU, image, precision evidence, job timings, output lineage and scratch headroom. The report must wait for both score bundles. Keep outputs private and run t4g's independent three-export verifier. Record only the measured 84-row result. A failure or mismatch returns to t4c for a new decision before retrying.
- Allow 25–40 minutes once the image, inputs and service are warm, plus measured cold boot, transfer, collection and wind-down time. No BRCA1 inference duration has been measured yet. Leave the final 15 minutes for evidence and release. Preserve the small reports, lineages, job evidence and exact input checksums outside ephemeral storage. Stop the verified owned Planemo monitor and private forward, check closed listeners and zero active GPU compute, and release the VM to the orchestrator for the named stop.
