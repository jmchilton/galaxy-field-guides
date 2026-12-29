# ESM-2 avGFP smoke adapter

The adapter accepts only the verified MaveDB `urn:mavedb:00000080-a-2` reference and score export used in the [readiness note](esm2-readiness.md). It checks both file digests, the 237-residue assay translation and the frozen position split digest. The resulting 1,084 measured substitutions have the same 651 train, 218 validation and 215 held-out rows as the BLOSUM62 comparison. The smoke uses the first one or two training positions in ascending order. The two-site run uses sites 2 and 4 and covers 11 measured rows. [MaveDB score set](https://mavedb.org/score-sets/urn%3Amavedb%3A00000080-a-2)

The tagged BioNeMo 2.7.1 CSV loader tokenizes the literal `<mask>` and adds special tokens. The adapter checks the full returned input against the masked reference, with BOS at index 0, the single mask at the one-based assay position, EOS after the last residue and PAD thereafter. It takes `token_logits[position][batch_row]` from `[1024, batch, 128]` and uses only the first 33 entries in tokenizer ID order. The masked marginal is `logit(alternate) - logit(reference)` because the two log probabilities share a denominator. Input tokens determine the site regardless of row or shard order. Scores are keyed by the measured MaveDB accession. [Tagged CSV loader](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-esm2/src/bionemo/esm2/model/finetune/dataset.py) · [Tagged notebook and saved output](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-esm2/examples/inference.ipynb)

## Offline check

Use the exact `metadata.json` and `scores.csv` in private scratch. Four tests passed with those files and fabricated logits. The tests check the CSV mask, BOS offset, vocabulary padding, reversed rows and shards, and rejection of duplicates, missing rows, extra masks, invalid BOS, nonfinite vocabulary logits and swapped axes. The held-out BLOSUM62 Spearman ρ of 0.236611192646 is the previously measured baseline.

```bash
python3 -B planning/model-tuning/test_esm2_avgfp.py \
  "$ASSAY_DIR/metadata.json" "$ASSAY_DIR/scores.csv"
```

## First authorized 1–2-site run

Once the GPU window opens, use the pinned BioNeMo 2.7.1 container and the unpacked NeMo 2 checkpoint from the already verified 650M archive. Set `ASSAY_DIR` to the verified local assay input directory, `ESM2_SMOKE` to a new writable scratch directory and `ESM2_CHECKPOINT` to the unpacked checkpoint directory. Set `ESM2_SMOKE_SITES` to `1` or `2`. Run the following in the container from the worktree root. [Tagged inference CLI](https://github.com/NVIDIA-BioNeMo/bionemo-recipes/blob/b4ea6f6b056fab00d0180c75f3701d3b8297d3ff/sub-packages/bionemo-esm2/src/bionemo/esm2/scripts/infer_esm2.py)

```bash
export PYTHONPATH="$PWD/planning/model-tuning${PYTHONPATH:+:$PYTHONPATH}"
python3 -B - <<'PY'
import os
from pathlib import Path

from esm2_avgfp import SmokeAdapter

assay = Path(os.environ['ASSAY_DIR'])
scratch = Path(os.environ['ESM2_SMOKE'])
adapter = SmokeAdapter(assay / 'metadata.json', assay / 'scores.csv', int(os.environ['ESM2_SMOKE_SITES']))
adapter.write_inputs(scratch / 'sequences.csv')
PY

infer_esm2 --checkpoint-path "$ESM2_CHECKPOINT" \
  --data-path "$ESM2_SMOKE/sequences.csv" --results-path "$ESM2_SMOKE/predictions" \
  --num-gpus 1 --micro-batch-size 1 --precision bf16-mixed --prediction-interval batch \
  --include-input-ids --include-logits

python3 -B - <<'PY'
import os
from pathlib import Path

import torch
from bionemo.esm2.data.tokenizer import get_tokenizer
from esm2_avgfp import VOCAB, SmokeAdapter

assay = Path(os.environ['ASSAY_DIR'])
scratch = Path(os.environ['ESM2_SMOKE'])
adapter = SmokeAdapter(assay / 'metadata.json', assay / 'scores.csv', int(os.environ['ESM2_SMOKE_SITES']))
tokenizer = get_tokenizer()
assert tokenizer.vocab_size == len(VOCAB)
assert tokenizer.convert_ids_to_tokens(list(range(tokenizer.vocab_size))) == list(VOCAB)
shards = sorted((scratch / 'predictions').glob('predictions__rank_*__batch_*.pt'))
results = adapter.scores(torch.load(path, map_location='cpu', weights_only=True) for path in shards)
print('Verified masked positions:', adapter.positions)
print('Verified measured accessions scored:', len(results))
PY
```

Record the local checkpoint and container identifiers, returned tensor shapes and dtypes, matched site count, and observed elapsed time and peak memory. The smoke checks the adapter on a few training-partition sites. A checkpoint load, real logits and resource measurements remain unverified.
