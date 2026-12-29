#!/usr/bin/env python3
"""Count indexed split sequences and tokens without loading a model or copying an archive."""

import argparse
import json
import re
import struct
import sys
import tarfile
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts/galaxy"))
from state import Galaxy  # noqa: E402

INDEX_HEADER = struct.Struct("<9sQBQQ")
MAX_INDEXED_DATA_BYTES = 64_000_000
SPLITS = ("train", "val", "test")


def read_index(raw):
    """Read the version-1 Megatron index header and the per-sequence token lengths."""
    magic, version, dtype, sequences, documents = INDEX_HEADER.unpack_from(raw)
    if (magic, version, dtype) != (b"MMIDIDX\x00\x00", 1, 1):
        raise ValueError("Expected a version-1 Megatron index with one-byte tokens")
    if len(raw) != INDEX_HEADER.size + sequences * 12 + documents * 8:
        raise ValueError("Index size differs from its sequence and document counts")
    lengths = [entry[0] for entry in struct.iter_unpack("<i", raw[INDEX_HEADER.size : INDEX_HEADER.size + 4 * sequences])]
    end = struct.unpack_from("<q", raw, len(raw) - 8)[0] if documents else None
    if not lengths or min(lengths) < 1 or end != sequences:
        raise ValueError("Split is empty or the final document boundary is inconsistent")
    return {"sequences": sequences, "documents": documents - 1, "tokens": sum(lengths), "sequence_lengths": lengths}


def split_counts(stream):
    indexes, binary_sizes = {}, {}
    filenames = {f"processed/evo2_byte-level_{split}.{extension}": (split, extension)
                 for split in SPLITS for extension in ("idx", "bin")}
    with tarfile.open(fileobj=stream, mode="r|*") as archive:
        for member in archive:
            if member.name not in filenames:
                continue
            split, extension = filenames[member.name]
            target = indexes if extension == "idx" else binary_sizes
            if not member.isfile() or split in target:
                raise ValueError(f"Expected one regular archive member for {member.name}")
            if extension == "idx":
                if member.size > 1_000_000:
                    raise ValueError("Unexpectedly large index for this small exercise")
                with archive.extractfile(member) as handle:
                    indexes[split] = read_index(handle.read())
            else:
                binary_sizes[split] = member.size
    if set(indexes) != set(SPLITS) or set(binary_sizes) != set(SPLITS):
        raise ValueError("The archive is missing train, validation, or test data")
    for split, index in indexes.items():
        if index["tokens"] != binary_sizes[split]:
            raise ValueError(f"Indexed {split} token count does not match its binary byte count")
        index["binary_bytes"] = binary_sizes[split]
    return {split: indexes[split] for split in SPLITS}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--archive", type=Path, help="a small, already available indexed-data archive")
    source.add_argument("--account", type=Path, help="private fresh Galaxy account file")
    parser.add_argument("--dataset", help="Galaxy ID of the indexed training data, with --account")
    args = parser.parse_args()
    if args.archive:
        if args.archive.stat().st_size > MAX_INDEXED_DATA_BYTES:
            parser.error("expected the small indexed-data archive")
        with args.archive.open("rb") as stream:
            stats = split_counts(stream)
    else:
        if not args.dataset or not re.fullmatch(r"[0-9a-f]+", args.dataset):
            parser.error("provide the Galaxy indexed-data ID with --account")
        account = json.loads(args.account.read_text())
        galaxy = Galaxy.from_account(args.account)
        dataset = galaxy.get(f"datasets/{args.dataset}")
        if (dataset["state"], dataset["extension"]) != ("ok", "tar") or not dataset["name"].startswith("Evo2 indexed data"):
            parser.error("expected the successful Evo2 indexed-data output")
        if not 0 < dataset["file_size"] <= MAX_INDEXED_DATA_BYTES:
            parser.error("expected the small indexed-data archive")
        address = f"{galaxy.url}/api/datasets/{args.dataset}/display?to_ext=tar"
        request = urllib.request.Request(address, headers={"x-api-key": account["api_key"]})
        with urllib.request.urlopen(request, timeout=90) as stream:
            stats = split_counts(stream)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
