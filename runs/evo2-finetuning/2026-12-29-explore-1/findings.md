# First isolated GPU reader exploration

The browser used the isolated forwarded Galaxy port 18263. The GPU owner confirmed Galaxy 26.2.rc1 at `fe84c387a65aa249dfb8adf522ada0bf52cb0323`, Python 3.12.16, and cached BioNeMo 2.7.1 image digest `sha256:7d15abfbd648915c367ec14a1eef93d4aa40f3e346bacfe63c05f9269dabd678`. The reader self-registered with an ordinary new account. No account data are in these records.

## What the browser established

The direct registration URL returned to Login. **Register here.** on the Login page opened the registration form normally. The exact Format 2 companion uploaded through the native import wizard. Galaxy displayed **Prepare FASTA and fine-tune Evo2 1B (imported from uploaded file)**, **Version: 1**. The source workflow release is `0.1`. The installed tool list and the imported workflow export both reported the four expected tool IDs and versions.

The initial URL upload reached `ok` as `fasta.gz` and kept the pinned NCBI provenance. Choosing `fasta` explicitly in the browser on the second upload produced an `ok` plain FASTA, also linked to the pinned NCBI URL. Galaxy stored 12,310,392 bytes. The plain dataset matched the independent SHA-256 `fe42735d3e6242f8c40b457a232940e34ef15eb4502717e54a34ed118face4c1`, with 17 records and 12,157,105 bases. The direct browser recovery kept the source provenance and left the original compressed dataset in the history.

The run form showed the plain item as history item 2. The displayed settings and the browser's native request both matched the bounded pilot: **Training steps** `2` and **Micro batch size** `1`. The request targeted the fresh reader history and the exact ID of the verified plain FASTA. Galaxy recorded those same parameters in invocation `9896599a2a84223c`.

## Where the workflow stopped

| Job | Job ID | State | Exit code | Evidence |
| --- | --- | --- | --- | --- |
| Convert | `f59721af88ad6074` | `error` | 1 | Both outputs are error items with zero bytes. |
| Prepare | `7227f7d608f6a45f` | `error` | 1 | Both outputs are error items with zero bytes. |
| Train | `78eb42cf3befd181` | `paused` | Unavailable | Its inputs point to the failed conversion and preparation outputs. |
| Checkpoint reuse probe | `609ee12df2215af3` | `paused` | Unavailable | Its inputs point to the failed preparation and paused training outputs. |

Galaxy's invocation API eventually reported `completed` for the invocation after scheduling its steps. The job and dataset states show the actual failure. Conversion and preparation ran far enough to initialize their containers and reached the same CUDA error. The four failed outputs were empty. The frozen execution produced no indexed split, validation metric, or trained archive. [Captured Galaxy state](state.json)

The exact error lines below appeared in both job results:

```text
ERROR: The NVIDIA Driver is present, but CUDA failed to initialize.  GPU functionality will not be available.
   [[ Unknown error (error 999) ]]
RuntimeError: CUDA unknown error - this may be due to an incorrectly set up environment, e.g. changing env variable CUDA_VISIBLE_DEVICES after program start. Setting the available devices to be zero.
```

The conversion traceback passed through Transformer Engine to `torch._C._cuda_init()` while loading the NeMo2 conversion module. The prepare wrapper reported the following final exception:

```text
subprocess.CalledProcessError: Command '('preprocess_evo2', '--config', 'preprocess.yml')' returned non-zero exit status 1.
```

This invocation leaves the assignment of indexed records and tokens, validation loss, and successful checkpoint reopening unverified. Preserve both attempts separately if a verified correction enables another run.

## Standalone GPU diagnostic

After the failed workflow, the GPU owner reported that an independently authorized standalone CUDA tensor allocation in the same cached BioNeMo image and with the same Galaxy Docker flags also failed with CUDA error 999 and exit code 1. Both environments had UVM device nodes. This reproduces the initialization failure outside workflow execution. No checkpoint was available for a size or checksum measurement.

The GPU owner also reported that direct CUDA allocation and synchronization passed on the host. PyTorch initialization in the container still returned error 999 with the original GPU flags and with explicit NVIDIA runtime CDI. Docker rejected native CDI at startup. These checks narrow the failure to container GPU execution. The cause inside that layer remains open.

The GPU owner then called `cuInit(0)` directly through `libcuda` inside the explicit NVIDIA-runtime CDI container. It returned `999 CUDA_ERROR_UNKNOWN` before PyTorch or Galaxy was involved, with the same host-version library used in the successful direct host check.
