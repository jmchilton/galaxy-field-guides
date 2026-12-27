# Process notes for `workbook-import`

Reviewers and literal readers don't open this file.

## Wishes for the next edit

Collected on 2026-12-27 from the last reviews and the fifth literal run. None is a must.

### In numbered steps

These change the steps fingerprint, so they wait until something else in the steps has to change.

1. 2.6: "Compare the links with the indicators while the panel is closed. An arrow at the top right brings the panel back, but the table then jumps back to its first columns." The page says "them" and "its", and it isn't clear what they are.
2. 2.8: "The collection holds RYC, CKB-S1 and CKB-S2." This is the order on the screen.
3. 3.2: say only once that other servers can be slower.
4. 3.2, likely mistake: "Galaxy runs FastQC once for each file, and at least one of these runs failed, often because the server was too busy." The page says "jobs" and never explains it.

### Outside the numbered steps

From the reviews of ea7aa78: teaching 13, Galaxy 10 and science 12. None of these changes a numbered step. Wishes 5 and 6 change the page fingerprint, and wish 7 changes only `provenance.yml`.

5. "Use your own data", other columns: give the reason before the examples, and say that the name Checksum is only safe without the word MD5. Galaxy still takes "MD5 checksum" and "Checksum (MD5)" for its own. The page's "all of these" also seems to include Checksum. The wording of both reviews together: "Your other columns can stay, because Galaxy ignores headers that it doesn't know. But it takes a column for its own if the header begins or ends with name, info, tag, type, extension, genome, build, url, uri, MD5, SHA1 or SHA256. So rename headers such as Strain name, Genotype, Genome size and even Urine. For the checksums that sequencing centers often add, Checksum, without the word MD5, is a safe name."
6. "Use your own data", samples with only one file: move the sentence from the checks after the upload to the notes for `URI 1` and `URI 2` in the table of headers, because it is work on the sheet and holds only for paired links. "Every sample needs both. Put samples with one file in a sheet of their own."
7. `provenance.yml`: add a claim for "Two genomes with a similar GC content make one hump together, so two strains of one species may not show". The calculation in science review 12 can be its evidence.

## Waiting for the server

Two small imports: one MD5 column beside paired links, and a sheet in which one sample has no reverse link. So far, both cases rest on Galaxy's code. Their run folder goes into `provenance.yml` with the next edit of the page.
