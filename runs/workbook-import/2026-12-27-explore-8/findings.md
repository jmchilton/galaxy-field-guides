# Mistakes that a reader's own sheet can have

A script uploaded each sheet in the browser at 1400x1000, with links from the lab sheet.

## Groups

One sheet with single links was imported: treated and control in merged cells for two samples each, then Treated, then treated with a space at the end. Galaxy gave no message, and the collection turned green.

| Group in the finished collection | Samples |
|---|---|
| treated | B-VC |
| None | D101-VC and S-VC, the second sample of each merged cell |
| control | D3rd-VC |
| Treated | VC-L |
| treated, with the space | 7-LMG |

On the screen, the last group can't be told from the first: `screenshots/groups.webp`. In the table before the import, the group cells of D101-VC and S-VC are empty. Two sheets with paired links gave the same table: one with merged cells, one with the group only in the first row of its samples. These weren't imported.

## Headers and links, as far as the table

| Sheet | Seen |
|---|---|
| A title, "Run 12", above the headers | "Failed to find any URI or URL like column in the supplied workbook." |
| An empty header between `URI 1` and `URI 2` | No message. One row with the first link, and nothing from the columns to the right |
| `URI 2` to the left of `URI 1` | No message. The link under `URI 2` has the paired indicator 1 |
| One reverse link missing | No message. Its row has no link |
| Cells that show a text and hide a link | No message. The text stands in the place of the link |

An empty row above the headers, or an empty column before them, ends in the same message as the title. This was only tried in Galaxy's code (`parse` in `lib/galaxy/tools/fetch/workbooks.py`).

## Imports with one file

The file was the forward reads of 7-LMG, which end in `.fastq.gz`.

| Sheet | Seen |
|---|---|
| `File type` is `fq.gz`, and the same with `FASTQ.GZ` | "Unknown error encountered: TypeError: Cannot read properties of undefined (reading 'jobs')" |
| A text in the place of the link | The same message |
| `fastq.gz` | Green, with the type `fastq.gz` |
| `fastqsanger` | Green. Galaxy unpacked the file |
| `bam`, which is wrong | Green, with the type `bam`. No message |
| No `File type` column | Green, with the type `fastqsanger.gz` |
