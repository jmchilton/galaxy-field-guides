# One MD5 column beside paired links, and a missing reverse link

A script uploaded two small sheets in the browser at 1400x1000 and clicked **Import**. The links are from the lab sheet. Both sheets have the headers `List Identifier`, `URI 1`, `URI 2` and `File type`.

## One MD5 column

The sheet has one pair, DRX036147, and a column `MD5` with the correct checksum of the forward file.

| Place | Seen |
|---|---|
| Table before the import | Two rows. Column D is "Hash (MD5)", with the same checksum in both rows |
| Import page | The usual text on waiting for the collection. No error message |
| History | A green item, "a list with 1 pair" |
| Inside the pair | Two green files. `forward` has 1,367,423 bytes. `reverse` is empty (0 bytes) and has the format `data` instead of `fastqsanger.gz` |

So Galaxy compared the reverse file with the checksum of the forward file, dropped it, and didn't say so. `screenshots/empty-reverse.webp` shows the pair. The only signs in the history are the format `data` and the description of the collection, which leaves out `fastqsanger.gz`. The numbers of bytes are from Galaxy's API, and the job had no text in its logs.

The cause, from the source, is in finding 32 of `docs/galaxy-findings.md`.

## A missing reverse link

The sheet has one complete pair and a second sample without its reverse link.

| Place | Seen |
|---|---|
| Table before the import | Four rows. The link of the last one is empty. No message |
| After **Import** | "Unknown error encountered: TypeError: Cannot read properties of undefined (reading 'jobs')" |
| History | Nothing new, not even the complete pair |

## What this means for the page

At ea7aa78, the page tells readers to rename MD5, to give samples with one file a sheet of their own, and that a missing link causes this message. All three hold.

## Not tried

- Two MD5 columns, one for each link.
- A wrong checksum in a sheet with single links.
- FastQC or another tool on the pair with the empty file.
