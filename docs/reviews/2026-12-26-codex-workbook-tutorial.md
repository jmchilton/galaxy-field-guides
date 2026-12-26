<!-- Kept as Codex wrote it. The section "What we did" is ours. -->

> Reviewer: gpt-6.3-astra in Codex CLI 0.180.0, high effort, 2026-12-26, on commit cf80e08. It had the page, its pictures, the records and the evidence, and could read GitHub and the web. Its shell could not start.

## What we did

We checked each finding against Galaxy's code, the saved states or the raw reads. All 15 were right about the page. Codex's replacement texts would have made the page longer, so we wrote shorter ones and cut something for each addition. The page has 4,385 words, five fewer than before.

| Finding | Now |
|---|---|
| 1 Values aren't reads | The page gives shares of the curve: about 11%, under 1% and nearly 2%. The tip says that the column Count holds no numbers of reads. We also counted the reads of the forward file of 6-LMG ourselves. At these three points the shares differ by 0.2 at most (11.4 and 11.5% at 46, 1.9 and 1.7% at 63), so the page still says that the line shows "roughly what share of the reads" |
| 2 Recovery from 404 | Compare the link with the one in the lab sheet and correct it. If both are the same, the file is gone. For 504, wait. The page no longer says that 504 proves the sheet right |
| 3 GC content of reads | Single reads vary, and averages should be close. One small genome "usually" makes one hump, and a second hump is a reason to look closer |
| 4 Swapped links | Step 2.6 compares the end of each link with the indicator, and has a new picture of both columns. The replay does the same. `--break swapped-reads` now stops at step 2.6. Before, it went through to the end |
| 5 Reverse reads | Said for 7-LMG only, with "seem to", and only for judging an average on this page |
| 6, 15 Ratio | Shorter. It keeps the shares, the effect of genome length, about 13 to 87, and that the record doesn't say how it measured. The origin of the reference genome is gone, and one sentence says why the match with CKB-S1 is useful |
| 7 "Matched only" | "Hold DNA found only in CKB-S2 among the three". The rule of 25 bases is in `provenance.yml` |
| 8 Own pairs | Check both names of each pair in the preview. A list of pairs goes on at step 3.1, a plain list at step 3.2 |
| 9 Headers | Begins or ends with a known word. We tried both in Galaxy, and also a known word in the middle, which it ignores. The second sheet is for "more, such as tags and checksums", not the full list |
| 10 Tail of B-VC | Cut from the page. `provenance.yml` now gives the mean quality of 17 for all 206 reads |
| 11 Final task | It names the collection `Libraries by site`, and the answer lists the libraries |
| 12 Links and private data | The Galaxy server must reach the link too, and private data need a check first |
| 13 Times and server | Step 2.7 says once that the times are from our own server. The top of the page already shows what was tested, made from the records. **Open:** a run on usegalaxy.org needs an account there |
| 14 Replay's summary | The script writes what a replay did another way or left out. **Open:** a literal run of this version. The times in the exploratory run keep the step numbers of their day, because the page doesn't show them |

Looking for the same kinds of mistake, we found three more:

- **An empty header hides every column to its right.** Galaxy stops there without a message. We tried it: with an empty fourth header, the 14 rows became 7. The page now warns about it.
- **A second recovery could repeat its cause.** For a red FastQC item, the page said to run it again at once, although the usual cause is a busy server. It now says to wait first.
- **The new check in our replay checked nothing at first.** It passed a sheet with swapped links, because it had found no rows to compare. The deliberate mistake showed it. The replay now fails unless it compares 14 rows.

Two of the mistakes that Codex found are now in `evals/workbook-import/faults.yml`, to test other reviewers with.

# Independent review — `workbook-import`

**Verdict: revise before release.** The main finding about 6-LMG is supported. The most serious error is in the explanation of the GC graph. I also found two ways readers could repeat a failed import or obtain incorrectly paired data.

I reviewed commit `cf80e08`, including the seven supplied pictures. I checked the saved Galaxy results against the page and read the relevant Galaxy, FastQC and MultiQC source code.

## Findings, most important first

### 1. FastQC's graph values are not read counts

**Error · High confidence · Words only**

Step 4.3 says “347 reads at 46% down to 25 at 57%, and up again to 58 at 63%.”

The saved values are 347.2, 24.7 and 57.9. More importantly, the entire distribution adds up to approximately **3,057 for a file containing 8,758 reads**.

FastQC weights the contributions to each GC percentage. MultiQC divides these weighted values by their sum. Readers who try to reproduce the calculation by counting reads will get different answers.

I checked [FastQC's weighting code](https://github.com/s-andrews/FastQC/blob/v0.12.1/uk/ac/babraham/FastQC/Modules/GCModel/GCModel.java), [MultiQC's calculation](https://github.com/MultiQC/MultiQC/blob/v1.35/multiqc/modules/fastqc/fastqc.py) and both saved Galaxy distributions.

**Fix:** Replace the numerical example with:

> In the forward file, the curve falls from about 11% at 46% GC to below 1% at 57% GC, then rises to nearly 2% at 63% GC.

In the tip, replace “the number of reads for each percentage” with “the values FastQC uses to draw the curve. These can include fractions.”

### 2. The 404 recovery repeats the mistake

**Error · High confidence · Changes recovery actions**

Step 2.7 says “The number 404 means that the link is wrong.” It then tells the reader to import their copy again.

A reader with a broken link will repeat the failure indefinitely. The exploratory run recovered by importing a **good** sheet.

Also, 504 means that a gateway timed out. It doesn't establish which server caused the delay or prove that the spreadsheet is correct. See [HTTP status definitions](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.5).

**Fix:** Give separate instructions before deleting the failed collection.

> For 504, try the import again later. For 404, compare the failed link with the original lab sheet. Correct it and save the workbook before trying again. If the original link also fails, the file may no longer be available.

Keep the existing numbered instructions for clearing the failed import.

### 3. The explanation of GC content contradicts the graph

**Error · High confidence · Words only**

Step 1.3 says “reads from the same genome have the same GC content.”

Individual reads from the same genome differ substantially in GC content. That variation is exactly what the reader examines in section 4.

Section 4 compounds this with “Reads from one small genome make one hump around the value of that genome.” This is a useful expectation, with exceptions. A genome can contain regions with different base compositions.

**Fix:**

> Reads from different parts of a genome can have different GC contents. If the five libraries cover the same genome in much the same way, their average GC contents should be close.

Open section 4 with:

> Reads from one genome often form one main peak. A second peak is a reason to investigate.

This also makes the later warning about purity consistent with the lesson.

### 4. A correct row count can hide reversed read pairs

**Risk · High confidence · Adds a check to step 2.6**

Step 2.6 asks the reader to “count the rows again.” The warning about swapped links appears much later, under *Use your own data*.

The exploratory run deliberately reversed links. Galaxy accepted them without warning. The supplied picture cuts off the column containing the paired-end indicator and most of the URLs.

I checked the [Galaxy workbook parser at the specified commit](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/lib/galaxy/tools/fetch/workbooks.py). It assigns forward and reverse according to the order of the two recognized URL columns.

**Fix:** Add before Import:

> Scroll right in the table. For each library, check that the link ending in `_1.fastq.gz` has indicator 1 and the link ending in `_2.fastq.gz` has indicator 2. If they are reversed, correct your workbook and upload it again.

Replace the picture with one showing the URL endings and indicators, or add a small crop.

This is the main change to the numbered route worth another literal run.

### 5. The explanation of sequencing errors is too certain

**Risk · High confidence · Words only**

After step 3.5:

> In 7-LMG that lifts the GC content by almost four points. In the RYC libraries the difference is about half a point. So judge a library by its forward reads.

The evidence for 7-LMG is convincing. The guide's independent comparison places 11,982 of 13,252 reverse reads, with 65.2% GC against 61.3% in the corresponding reference sequence.

But the comparison uses ungapped placement, which can exaggerate mismatches near read ends. The supplied calculation doesn't establish the same mechanism independently for every RYC library. Nor should readers generally disregard reverse reads.

**Fix:**

> In 7-LMG, the reverse reads have more errors near their ends. A separate comparison with the published genome suggests that these errors raised their GC content by about four percentage points. Here, use the forward reads to judge the average and both files to check the shape of the curve.

Record the same qualification in `provenance.yml`.

### 6. The 13 to 87 calculation works, but its interpretation needs a condition

**Risk · High confidence · Words and provenance only**

Step 4.4 says “Corrected for that, the reads give 13 to 87. This is a likely explanation.”

I recalculated the result from the supplied unrounded percentages.

| Quantity | CKB-S1 | CKB-S2 |
|---|---:|---:|
| Forward reads assigned exclusively | 16.8% | 81.8% |
| Genome length | 48,157 | 34,713 |
| Estimated share after dividing by length | 12.90% | 87.10% |
| Reported archive ratio | 11.6% | 88.4% |

The arithmetic is right. The comparison assumes that sequence yield is proportional to genome length and that the archive ratio represents numbers of genome copies. A DNA mass ratio would require a different interpretation.

Under the stated length model, 11.6% of genome copies predicts about 15.4% of assigned reads, compared with the observed 17.0%. The estimates are reasonably close, but the calculation doesn't establish agreement.

**Fix:**

> If the archive ratio counts genome copies and both genomes were sequenced equally well, we would expect more reads from each copy of the longer genome. Allowing for genome length gives about 13 copies of CKB-S1 for every 87 of CKB-S2. The archive doesn't explain how it measured its ratio, so we can't compare the two estimates exactly.

Change the provenance claim from “agree” to “are close under these assumptions.”

### 7. “Matched only” sounds stronger than the actual test

**Risk · High confidence · Words only**

Step 4.4 says “82% matched only CKB-S2 and 17% matched only CKB-S1.”

The supplied script requires just one exact stretch of 25 bases found in one of the three reference genomes. It doesn't require an alignment covering most of the read. It also can't exclude an organism outside those three references.

The earlier independent review obtained similar percentages with a stricter test, which supports the conclusion.

**Fix:**

> We compared the forward reads with the three published phage genomes. About 82% contained a matching stretch of DNA specific to CKB-S2 among these genomes, and 17% contained one specific to CKB-S1.

Put the 25-base rule in a short methods note or the supporting record. Use the same qualification for the host matches in the conclusion.

### 8. The instructions for readers' own paired files can produce false pairs

**Risk · High confidence · Changes optional actions only**

Under *Use your own data*, step 3 says “Galaxy pairs the files in the order of the list, so check the preview.”

A novice may see the right number of pairs and continue. A list ordered `A_R1, B_R1, A_R2, B_R2` produces two incorrect pairs.

The [Galaxy upload implementation](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/client/src/composables/upload/collectionElements.ts) takes consecutive files and assigns the first to forward and the next to reverse.

**Fix:**

> In Pairing Preview, check every pair. Both filenames should belong to the same library, with its forward file first and its reverse file second. If a pair is wrong, stop and correct the file order before uploading.

Also replace “From section 3 on, the steps are the same” with:

> For a list of pairs, continue at step 3.1. For a plain list of single files, start at step 3.2. Use your own collection names and expected file counts.

### 9. The workbook reference gives the wrong rule for recognizing headers

**Error · High confidence · Words only**

*Use your own data* says “Galaxy looks for the words it knows anywhere in a header.”

The [actual header parser](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/lib/galaxy/model/dataset_collections/rule_target_columns.py) normalizes the text and checks for an exact match or a match at the beginning or end. A recognized word in the middle isn't sufficient.

The second workbook sheet also doesn't contain the “full list.” Galaxy generates it from a limited set of [extra metadata columns](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/lib/galaxy/model/dataset_collections/rule_target_models.py).

**Fix:**

> Galaxy can recognize a word at the beginning or end of a header. For example, it reads both Sample type and Cell type as the file format.

And:

> For examples of extra columns, download Galaxy's workbook and open its second sheet. Select the sheet containing your data before saving.

In the header table, change “Two table rows for each sample” to “One spreadsheet row per library. Galaxy shows two rows in the preview.”

### 10. The B-VC tail is described more precisely than the evidence allows

**Risk · High confidence · Words and provenance only**

The conclusion says “The tail near 60% is from B-VC and is mostly reads of poor quality.”

Other RYC libraries also have reads at high GC. The stored calculation shows a low **mean** quality for the 206 high-GC B-VC forward reads. A mean doesn't establish how many individual reads fall below a quality threshold.

There is also a mistake in `provenance.yml`. Its wording attributes the mean quality of 17 to the 170 unmatched reads. The script averages **all 206** high-GC reads.

**Fix:**

> B-VC has the largest high-GC tail. Its forward reads with at least 56% GC have a mean quality score of about 17, compared with 34 for reads matching RYC.

Correct the denominator in provenance. Alternatively, cut this example entirely. S-VC already demonstrates why one peak cannot establish purity.

### 11. The final task needs a clearer success test

**Risk · High confidence · Changes the final task only**

“Make that collection, starting from `phage_lab_sheet.xlsx`.”

The exercise tests the most useful transferable skill in the guide, changing the grouping while preserving library names. But the answer checks group sizes and names only partially. A reader could also reuse `Libraries by phage`, which the supplied task checker explicitly excludes.

The exploratory evidence confirms two valid spreadsheet arrangements. The earlier literal run used `Phage libraries by site`.

**Fix:** Add to the task:

> Give the new collection a different name, such as `Phage libraries by site`.

Add to the answer:

> Bise contains B-VC, D101-VC, D3rd-VC, S-VC and VC-L. Sesoko contains 7-LMG and 6-LMG. Each library contains a forward and a reverse file.

Keep the column-order hint inside the answer.

### 12. A private browser window cannot establish that Galaxy can download a file

**Risk · High confidence · Words only**

*Use your own data* says “If the download starts without a password, Galaxy can use it.”

A link may work from the reader's institution, expire before Galaxy fetches it, or require access unavailable to the Galaxy server.

**Fix:**

> Try the link in a private browser window. A download without a login is a useful first check. Galaxy must also be able to reach the link from its server. Use a direct, stable download link.

Add one short sentence:

> Before uploading private data, check that your institution allows you to use that Galaxy server.

### 13. The server recommendation is stronger than the test evidence

**Risk · High confidence · Words and records only**

Step 1.2 says “Sign in to a server with Galaxy 26.2 or later, such as usegalaxy.org.”

The [public version endpoint](https://usegalaxy.org/api/version) returned 26.2.rc1 in my check. But `depends.yml` correctly records the server as `expected`, and every supplied successful run used a local installation.

The minimum version is also presented as established, although neither 26.1 server was tried. The quantities “one to four minutes” and “within a minute” are local observations.

**Fix:**

> These steps were tested on Galaxy 26.2.rc1. The public server usegalaxy.org has that version, but the full exercise has only been tested locally. Waiting times may be longer on public servers.

Before publication, complete an authenticated run on the recommended server. Retain `expected` until then.

### 14. The evidence for the current page needs clearer boundaries

**Risk · High confidence · Records only**

Replay 11 summarizes its result as “Repeated 20 steps and passed 28 checks of Galaxy's state.”

The 28 checks passed. However, the replay substituted scripted spreadsheet editing, skipped opening the archive record and didn't grade the final exercise.

The 70-minute literal run tested a different, 26-step page. Its fingerprint differs from the current one. The older reviews also concern earlier pages.

`provenance.yml` correctly leaves reviews and approval empty. There is no fabricated approval here. The risk is treating the earlier reader run as evidence that the current route is independently usable.

**Fix:** Qualify the replay summary:

> Passed 28 checks of the import and quality results. Spreadsheet editing was scripted. The archive visit and final exercise were not tested in this replay.

Keep the current literal run and independent reviews outstanding. Correct the historical step references in the exploratory timings if those timings are displayed against today's page.

### 15. Cut the speculation about which library produced the reference genome

**Opinion · High confidence about the evidence gap · Words only**

Step 4.4 says “The published CKB-S2 genome probably came from this same library, so the match with CKB-S2 proves little.”

The project label makes this plausible. The accessible paper material doesn't identify the assembly inputs precisely enough to establish it. The match remains informative about the composition of these reads.

The paragraph introduces a difficult question about independent evidence at the moment a novice is trying to reconcile two ratios.

**Fix:** Cut the paragraph. If the distinction matters to the intended audience, keep one sentence:

> The match to CKB-S1 is especially useful because that phage also has a separately labeled library.

## What I checked and found right

### Galaxy and the pictures

- All 20 step IDs, 17 expected-result paragraphs and seven screenshot references agree with `steps.yml`. I compared the labels with the supplied screenshots, replay instructions and relevant Galaxy source.
- The page and `steps.yml` at replay 11's commit are identical to those at `cf80e08`.
- The deliberately incorrect workbook leaves `Reverse reads` unchanged. The predicted seven-row preview follows from the parser.
- The corrected workbook has 14 distinct links. The saved [replay 11 state](https://github.com/jmchilton/galaxy-field-guides/blob/cf80e08/runs/workbook-import/2026-12-26-replay-11/state.json) places all 14 under the correct phage, library and read direction.
- Grouping depends on column order. The words `Outer` and `Inner` do not override it.
- The blank-row warning, active-sheet behavior and numeric-cell problem agree with the pinned Galaxy source and exploratory evidence. The two relevant pull requests, [25538](https://github.com/galaxyproject/galaxy/pull/25538) and [25540](https://github.com/galaxyproject/galaxy/pull/25540), were open when I checked.
- The warning about the misleading import-success message is justified by [Galaxy's implementation](https://github.com/galaxyproject/galaxy/blob/fe84c387a65/client/src/components/Collections/RulesStandalone.vue).
- The flattening explanation, MultiQC input selection and 14 sample names agree with the saved results. The fourth picture shows the correct input and the selected `Raw data` setting.
- The two filtered graph pictures really do retain “14 lines” in their titles. The reader is warned about this.
- The earlier literal run's final collection contains the correct five and two library groups, including all 14 source links.

### Science and arithmetic

I independently recalculated the following from the stored distributions and supplied numerical evidence.

| Check | Result |
|---|---:|
| Total read pairs across seven libraries | 85,850 |
| Total reads | 171,700 |
| Highest point of every RYC curve | 39% or 40% GC |
| Largest individual RYC graph value at or above 56% GC | 0.46% |
| 6-LMG second peak, five-point average, forward | 1.74% |
| Same, reverse | 1.47% |
| Peak relative to preceding dip, forward and reverse | 1.83 and 1.60 |
| S-VC forward reads without a phage match | 1,028 / 11,963 = 8.59% |
| Host matches among those reads | 433 / 1,028 = 42.12% |

The exploratory and replay 11 FastQC distributions agree for all 14 files.

The 82% and 17% figures round correctly from 81.8% and 16.8%. The remaining reads explain why the rounded percentages don't sum to 100.

A simple mixture calculation predicts approximately 48.6% GC for the assigned 6-LMG forward reads, close to the independently reported 48.7%. This supports the interpretation of the two peaks.

The [FastQC BasicStats source](https://github.com/s-andrews/FastQC/blob/v0.12.1/uk/ac/babraham/FastQC/Modules/BasicStats.java) confirms integer division for the displayed GC percentage.

The caution about biological replication is warranted. The [GTN's published accession table](https://training.galaxyproject.org/training-material/topics/galaxy-interface/tutorials/upload-rules/tutorial.html) links all five RYC experiments to the same BioSample and links DRX036164 to SAMD00034152.

### Sources and teaching

- The [paper abstract](https://pubmed.ncbi.nlm.nih.gov/28689690/) supports the Okinawa origin, three phages and host species. The [publisher's available excerpts](https://www.sciencedirect.com/science/article/abs/pii/S1874778717300405) also support the genome accession assignments.
- The indexed [Zenodo record 3263975](https://zenodo.org/records/3263975) lists all 14 filenames and matching MD5 values. The supplied byte counts total 37,531,658 bytes.
- The questions about the missing reverse column, column order and interpreting the four GC curves require reasoning from the results. The final exercise tests regrouping without giving away the necessary column movement.
- All four objectives receive practice somewhere on the page. The final task specifically tests the workbook and grouping objectives. The interpretation questions in sections 3 and 4 test the scientific objective.
- The linked [quality and contamination tutorial](https://training.galaxyproject.org/training-material/topics/sequence-analysis/tutorials/quality-contamination-control/tutorial.html) does cover sequence classification against a reference database.

## What I couldn't check

- **The original BioSample description.** I couldn't retrieve [SAMD00034152](https://ddbj.nig.ac.jp/resource/biosample/SAMD00034152) directly through the available web service. I checked the accession association independently, but the exact quotation, 11.6 to 88.4 ratio, dates and collection sites still depend on the supplied evidence and earlier review.
- **The full paper.** I read the abstract and available publisher excerpts. I couldn't verify how the authors measured the mixture or which reads contributed to each assembly.
- **A fresh calculation from FASTQ and reference sequences.** The local shell failed to start and the escalation request failed. I recalculated from saved Galaxy distributions and numerical records and inspected the independent calculation code. I did not rerun the raw-data matching, quality calculation or file checksums. The indexed Zenodo record didn't expose its license value.
- **A live Galaxy or spreadsheet session.** I didn't click through Galaxy, reproduce the recoveries, test Excel or LibreOffice interactively, or verify the optional local-file upload route end to end. I checked the relevant source and recorded executions.
- **The rendered page and current accessibility behavior.** I reviewed the Markdown and all seven supplied pictures. The earlier accessibility review covered a different version.
- **The current literal run and public-server completion.** Neither is established by the evidence supplied. This is an advisory review, with no repository changes or recorded approval.

**I would not send this page to a bench scientist today, chiefly because it teaches an incorrect interpretation of FastQC's numbers and leaves two consequential import mistakes insufficiently guarded.**