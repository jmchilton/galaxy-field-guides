# fly-copper-rnaseq: conversation with Orbit

## samples

**Learner**

I want to compare the RNA of the gene MtnA in the heads of fruit flies that ate food with copper and of flies that ate control food. I chose these eight runs of the study PRJNA993605 in the European Nucleotide Archive. Each has two read files.

| Run | Strain | Condition | Replicate |
|---|---|---|---|
| SRR25242300 | 22325 | control | 1 |
| SRR25242301 | 22325 | copper | 1 |
| SRR25242302 | 22318 | control | 2 |
| SRR25242303 | 22318 | copper | 2 |
| SRR25242304 | 22273 | control | 3 |
| SRR25242305 | 22273 | copper | 3 |
| SRR25242306 | 22255 | control | 4 |
| SRR25242307 | 22255 | copper | 4 |

Download the workflow into this folder: https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga

Don't run anything yet, and don't change anything in Galaxy. Tell me about these eight runs only:

1. What do the archive's records say about the sample behind each run? Show me one row for each run: the run, its BioSample accession, and the strain, treatment and tissue in the record of that BioSample. Do two of my runs share a BioSample?
2. What does the archive's file report say about their read files? Show me the name and the size in bytes of each file, and the size of all sixteen together. Keep the links and the MD5 checksums for later.
3. Which settings does the workflow have, and what does each of them do?

I'll choose the design formula and the reference level myself. Explain these two, but don't name a formula, also not one from the workflow. Don't say which samples belong together, and don't tell me what is known about MtnA.

<details><summary>bash</summary>

```text
pwd; ls -la; printenv | cut -d= -f1 | grep -i proxy; curl -LsS --max-time 15 -o /dev/null -w '%{http_code}\n' 'https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR25242300&result=read_run&fields=run_accession,sample_accession,secondary_sample_accession,fastq_ftp,fastq_bytes,fastq_md5'
```

```text
/work
total 28
drwx------ 4 node node 4096 Dec 29 05:38 .
drwxr-xr-x 1 root root 4096 Dec 29 05:38 ..
drwxr-xr-x 7 node node 4096 Dec 29 05:38 .git
-rw-r--r-- 1 node node  463 Dec 29 05:38 .gitignore
drwxr-xr-x 4 node node 4096 Dec 29 05:38 .loom
-rw-r--r-- 1 node node 3132 Dec 29 05:38 activity.jsonl
-rw-r--r-- 1 node node    0 Dec 29 05:38 notebook.md
lrwxrwxrwx 1 node node   77 Dec 29 05:38 session.jsonl -> /sessions/2026-12-29T05-38-21-370Z_01a2c04e-8638-75bf-93a6-909f54f8e6fa.jsonl
200

```

</details>

<details><summary>bash (failed)</summary>

```text
set -e
curl -fLsS --max-time 30 'https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga' -o /work/rnaseq-pe-de.ga
D=$(mktemp -d); echo "$D" >/tmp/mtn-analysis-dir
export D
seq 25242300 25242307 | xargs -P 8 -I{} sh -c 'curl -fLsS --max-time 30 "https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR$1&result=read_run&fields=run_accession,sample_accession,secondary_sample_accession,fastq_ftp,fastq_bytes,fastq_md5" -o "$D/SRR$1.tsv"' _ {}
head -3 "$D/SRR25242300.tsv"
python - <<'PY'
import json
j=json.load(open('/work/rnaseq-pe-de.ga'))
print(list(j)); print(j.get('name'))
for k,v in j['steps'].items():
 print(k,v.get('type'),v.get('label'),v.get('name'),v.get('tool_id'),v.get('annotation'))
PY
```

```text
run_accession	sample_accession	secondary_sample_accession	fastq_ftp	fastq_bytes	fastq_md5
SRR25242300	SAMN36404422	SRS18263517	ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_1.fastq.gz;ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_2.fastq.gz	19663297;19794592	58af08dc70b7a320bedcc351e4b05f5d;6050c0682402df78f4063f83f57c3f34
/bin/bash: line 7: python: command not found


Command exited with code 127
```

</details>

<details><summary>bash</summary>

```text
D=$(cat /tmp/mtn-analysis-dir); export D; awk 'FNR==2{print $2}' "$D"/SRR*.tsv | sort -u | xargs -P 8 -I{} sh -c 'curl -fLsS --max-time 25 "https://www.ebi.ac.uk/ena/browser/api/xml/$1" -o "$D/$1.xml"' _ {}; python3 - <<'PY'
import json,glob,os,xml.etree.ElementTree as E
j=json.load(open('/work/rnaseq-pe-de.ga'))
print(list(j)); print(j.get('name'));print(j.get('annotation'))
for k,v in j['steps'].items():
 print(k,v.get('type'),v.get('label'),v.get('name'),v.get('tool_id'),v.get('annotation'))
for f in sorted(glob.glob(os.environ['D']+'/SAM*.xml')):
 x=E.parse(f); print(os.path.basename(f),[(a.findtext('TAG'),a.findtext('VALUE')) for a in x.findall('.//SAMPLE_ATTRIBUTE')]); print(x.findtext('.//SCIENTIFIC_NAME'))
PY
```

```text
['a_galaxy_workflow', 'annotation', 'comments', 'format-version', 'name', 'readme', 'report', 'steps', 'tags', 'uuid', 'version', 'release', 'license', 'creator']
RNA-Seq Analysis: Paired-End Reads to Differential Expression
This workflow performs a complete paired-end RNA-seq analysis from a sample sheet of raw FASTQ files to differential expression results: read trimming (fastp), alignment (STAR), gene quantification (STAR or featureCounts), coverage tracks, optional FPKM (Cufflinks/StringTie) and QC reports (MultiQC), followed by DESeq2 differential expression with a custom design formula built from the sample sheet columns (reporting the target level of the primary factor against the reference level, or a chosen model coefficient such as an interaction term), result annotation, filtering, volcano plot and heatmaps.
0 data_collection_input Sample sheet of paired-end reads Input dataset collection None A sample sheet collection of paired-end RNA-seq FASTQ files. The Condition column (and optional Replicate and Batch_1..3 columns) can be referenced in the DESeq2 design formula.
1 data_input GTF file of annotation Input dataset None GTF compatible with the reference genome
2 parameter_input Reference genome Input parameter None Select the reference genome.
3 parameter_input Strandedness Input parameter None For stranded RNA, reverse means that the read is complementary to the coding sequence, forward means that the read is in the same orientation as the coding sequence
4 para
… 9100 more characters
```

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json
j=json.load(open('rnaseq-pe-de.ga'))
for k,v in j['steps'].items():
 if int(k)<17:
  s=json.loads(v['tool_state']); print(k,v['label'], {key:val for key,val in s.items() if key not in ('default','default_value','value') or k!='4'})
for k in ('19','20'):
 v=j['steps'][k];print(k, list(v), v.get('input_connections'))
PY
D=$(cat /tmp/mtn-analysis-dir); cat "$D"/SRR*.tsv
```

```text
0 Sample sheet of paired-end reads {'optional': False, 'format': ['fastqsanger', 'fastqsanger.gz'], 'tag': None, 'collection_type': 'sample_sheet:paired', 'fields': None, 'column_definitions': [{'default_value': '', 'description': 'Primary experimental condition (e.g. control, treated)', 'name': 'Condition', 'optional': False, 'type': 'string'}, {'default_value': None, 'description': 'Biological replicate number', 'name': 'Replicate', 'optional': True, 'type': 'int'}, {'default_value': '', 'description': 'Optional blocking factor, e.g. sequencing batch', 'name': 'Batch_1', 'optional': True, 'type': 'string'}, {'default_value': '', 'description': 'Optional blocking factor', 'name': 'Batch_2', 'optional': True, 'type': 'string'}, {'default_value': '', 'description': 'Optional blocking factor', 'name': 'Batch_3', 'optional': True, 'type': 'string'}]}
1 GTF file of annotation {'optional': False, 'tag': None}
2 Reference genome {'multiple': False, 'validators': [], 'restrictOnConnections': True, 'parameter_type': 'text', 'optional': False}
3 Strandedness {'multiple': False, 'validators': [], 'parameter_type': 'text', 'optional': False, 'restrictions': ['stranded - forward', 'stranded - reverse', 'unstranded']}
4 DESeq2 design formula {'multiple': False, 'validators': [{'type': 'regex', 'expression': '^~\\s*[a-zA-Z][a-zA-Z0-9_.]*(\\s*[+*:]\\s*[a-zA-Z][a-zA-Z0-9_.]*)*$', 'message': 'Design formula must start with ~ and combine sample sheet column names with +, * or :', 'negate': Fal
… 7275 more characters
```

</details>

<details><summary>bash</summary>

```text
D=$(cat /tmp/mtn-analysis-dir); python3 - "$D" <<'PY'
import csv,glob,sys,json
r=[next(csv.DictReader(open(p),delimiter='\t')) for p in sorted(glob.glob(sys.argv[1]+'/SRR*.tsv'))]
print(sum(int(n) for row in r for n in row['fastq_bytes'].split(';')))
j=json.load(open('rnaseq-pe-de.ga')); print(j['release'],j['steps']['19']['content_id']);
for l in j['readme'].splitlines():
 if any(x in l.lower() for x in ['featurecounts','stringtie','cufflinks','threshold','fallback','strandedness']): print(l)
PY
```

```text
379468409
0.1 https://dockstore.org/api/ga4gh/trs/v2/tools/#workflow/github.com/iwc-workflows/rnaseq-pe/main/versions/v1.8
- **GTF with regions to exclude from FPKM normalization with Cufflinks** (optional): For instance a GTF that masks chrM. Only relevant when Cufflinks FPKM computation is enabled.
- **Strandedness**: Library strandedness. For stranded libraries, reverse means that the first read of a pair is complementary to the coding sequence, and forward means it has the same orientation. Used for read counting, stranded coverage and FPKM computation.
- **Adjusted p-value threshold**: Genes with an adjusted p-value below this threshold are considered differentially expressed. Default: 0.05.
- **log2 fold change threshold**: Genes with an absolute log2 fold change above this value are selected as significantly differentially expressed. A log2 fold change of 1 corresponds to a 2-fold change. Default: 1.0.
- **Use featureCounts for generating count tables**: Whether to use featureCounts instead of STAR to generate count tables.
- **Compute StringTie FPKM**: Whether to compute FPKM/TPM values with StringTie.
- **Compute Cufflinks FPKM**: Whether to compute FPKM values with Cufflinks (can be slow).
- Optionally, **featureCounts** generates the count tables, and **Cufflinks** and/or **StringTie** compute FPKM values.
- The results table is annotated with gene positions, biotypes and gene symbols from the GTF file, and filtered with the adjusted p-value and log2 fold change th
… 415 more characters
```

</details>

<details><summary>write</summary>

```text
{
 "path": "/work/notebook.md",
 "content": "# ENA archive records and workflow inspection\n\nAnalysis date: 2026-12-29. Scope: eight runs from PRJNA993605, SRR25242300 through SRR25242307. No read files were downloaded, no workflow was run, and nothing was changed in Galaxy.\n\nDownloaded [the pinned workflow source](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga) as `rnaseq-pe-de.ga`. The workflow has 17 top-level inputs; the design formula and reference level are left for the user to choose.\n\n## ENA BioSample records\n\nThe run-specific ENA file reports supplied sample accessions. Strain, treatment and tissue come from the linked ENA BioSample records. All eight BioSample accessions are distinct.\n\n| Run | BioSample | Strain | Treatment | Tissue |\n|---|---|---|---|---|\n| SRR25242300 | [SAMN36404422](https://www.ebi.ac.uk/ena/browser/view/SAMN36404422) | 22325 | Control | Head |\n| SRR25242301 | [SAMN36404421](https://www.ebi.ac.uk/ena/browser/view/SAMN36404421) | 22325 | Copper | Head |\n| SRR25242302 | [SAMN36404420](https://www.ebi.ac.uk/ena/browser/view/SAMN36404420) | 22318 | Control | Head |\n| SRR25242303 | [SAMN36404419](https://www.ebi.ac.uk/ena/browser/view/SAMN36404419) | 22318 | Copper | Head |\n| SRR25242304 | [SAMN36404418](https://www.ebi.ac.uk/ena/browser/view/SAMN36404418) | 22273 | Control | Head |\n| SRR25242305 | [SAMN36404417](https://www.ebi.ac.uk/ena/browser/view/SAMN36404417) | 22273 | Copper | Head |\n| SRR25242306 | [SAMN36404416](https://www.ebi.ac.uk/ena/browser/view/SAMN36404416) | 22255 | Control | Head |\n| SRR25242307 | [SAMN36404415](https://www.ebi.ac.uk/ena/browser/view/SAMN36404415) | 22255 | Copper | Head |\n\n## ENA FASTQ manifest\n\nSource: [ENA file reports](https://www.ebi.ac.uk/ena/portal/api/) queried by run accession with `result=read_run`; paths, byte counts and MD5s are from `fastq_ftp`, `fastq_bytes` and `fastq_md5`. Links use HTTPS for the reported host and path. Checksums are reported by ENA, not independently recomputed from the FASTQs.\n\n| File | Bytes | ENA MD5 |\n|---|---:|---|\n| [SRR25242300_1.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_1.fastq.gz) | 19663297 | `58af08dc70b7a320bedcc351e4b05f5d` |\n| [SRR25242300_2.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_2.fastq.gz) | 19794592 | `6050c0682402df78f4063f83f57c3f34` |\n| [SRR25242301_1.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/001/SRR25242301/SRR25242301_1.fastq.gz) | 25404929 | `4cb1bef8bdbaec8ba9f78dfec3bb3692` |\n| [SRR25242301_2.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/001/SRR25242301/SRR25242301_2.fastq.gz) | 25572400 | `dfee65fc474f4b51f0a01a3ac4757369` |\n| [SRR25242302_1.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/002/SRR25242302/SRR25242302_1.fastq.gz) | 24912288 | `a0530a2d5adb77e3801e736610a9b9a8` |\n| [SRR25242302_2.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/002/SRR25242302/SRR25242302_2.fastq.gz) | 25069232 | `9878ed4bc8049a544684bb8d4295bbb6` |\n| [SRR25242303_1.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/003/SRR25242303/SRR25242303_1.fastq.gz) | 22548816 | `cf6c17814471a599faeaa3119e896d10` |\n| [SRR25242303_2.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/003/SRR25242303/SRR25242303_2.fastq.gz) | 22676911 | `b108faf42408b7177413aa70d696e12e` |\n| [SRR25242304_1.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/004/SRR25242304/SRR25242304_1.fastq.gz) | 19148893 | `a80872f5836ced1996c6cde06939b48a` |\n| [SRR25242304_2.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/004/SRR25242304/SRR25242304_2.fastq.gz) | 19273582 | `19a34fcc3a26996707ef19df1b92d937` |\n| [SRR25242305_1.fastq.gz](https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/005/SRR25242305/SRR25242305_1.fastq.gz) | 25713977 | `0dee492319b189b906eaf6b7fd4f508f` |\n| [SRR25242305_2.fastq.gz](https://ftp.sra.ebi.a
… 809 more characters
```

```text
Successfully wrote to /work/notebook.md
```

</details>

<details><summary>bash</summary>

```text
python3 - "$(cat /tmp/mtn-analysis-dir)" <<'PY'
import csv, json, re, sys, xml.etree.ElementTree as ET
from pathlib import Path
p=Path(sys.argv[1]); nb=Path('notebook.md').read_text(); workflow=json.loads(Path('rnaseq-pe-de.ga').read_text()); assert workflow['a_galaxy_workflow'] and sum(s['type'].endswith('_input') for s in workflow['steps'].values())==17
samples=set(); files=set(); total=0
for i in range(25242300,25242308):
 run=f'SRR{i}'; row,=csv.DictReader((p/f'{run}.tsv').open(),delimiter='\t'); assert row['run_accession']==run
 s=row['sample_accession']; samples.add(s); x=ET.parse(p/f'{s}.xml'); meta={a.findtext('TAG'):a.findtext('VALUE') for a in x.findall('.//SAMPLE_ATTRIBUTE')}; assert f'| {run} | [{s}](https://www.ebi.ac.uk/ena/browser/view/{s}) | '+' | '.join(meta[k] for k in ('strain','treatment','tissue'))+' |' in nb
 for n,(f,b,m) in enumerate(zip(*(row[k].split(';') for k in ('fastq_ftp','fastq_bytes','fastq_md5')),strict=True),1):
  name=f.rsplit('/',1)[-1]; assert name==f'{run}_{n}.fastq.gz' and re.fullmatch('[0-9a-f]{32}',m); assert f'| [{name}](https://{f}) | {b} | `{m}` |' in nb; files.add(f); total+=int(b)
assert len(files)==16 and len(samples)==8 and f'| **Total (16 files)** | **{total}** |' in nb
print('Verified workflow JSON (17 inputs), all 8 BioSample rows, 16 FASTQ links/sizes/MD5s, and total:',total)
PY
```

```text
Verified workflow JSON (17 inputs), all 8 BioSample rows, 16 FASTQ links/sizes/MD5s, and total: 379468409

```

</details>

**Orbit**

I’ll check the archive records for those eight runs and inspect the downloaded workflow without running it or changing anything in Galaxy.

I downloaded the [pinned workflow](https://raw.githubusercontent.com/mvdbeek/iwc/458316ed76bc526e769f5c87323c20cf842fa03e/workflows/transcriptomics/rnaseq-pe-de/rnaseq-pe-de.ga) to `/work/rnaseq-pe-de.ga` and inspected its 17 top-level inputs. I did not run the workflow, download any read files, or change anything in Galaxy.

## 1. ENA BioSample records

**No two of these runs share a BioSample accession.** Strain, treatment, and tissue are shown as recorded by ENA.

| Run | BioSample | Strain | Treatment | Tissue |
|---|---|---:|---|---|
| SRR25242300 | [SAMN36404422](https://www.ebi.ac.uk/ena/browser/view/SAMN36404422) | 22325 | Control | Head |
| SRR25242301 | [SAMN36404421](https://www.ebi.ac.uk/ena/browser/view/SAMN36404421) | 22325 | Copper | Head |
| SRR25242302 | [SAMN36404420](https://www.ebi.ac.uk/ena/browser/view/SAMN36404420) | 22318 | Control | Head |
| SRR25242303 | [SAMN36404419](https://www.ebi.ac.uk/ena/browser/view/SAMN36404419) | 22318 | Copper | Head |
| SRR25242304 | [SAMN36404418](https://www.ebi.ac.uk/ena/browser/view/SAMN36404418) | 22273 | Control | Head |
| SRR25242305 | [SAMN36404417](https://www.ebi.ac.uk/ena/browser/view/SAMN36404417) | 22273 | Copper | Head |
| SRR25242306 | [SAMN36404416](https://www.ebi.ac.uk/ena/browser/view/SAMN36404416) | 22255 | Control | Head |
| SRR25242307 | [SAMN36404415](https://www.ebi.ac.uk/ena/browser/view/SAMN36404415) | 22255 | Copper | Head |

## 2. ENA read-file sizes

The [ENA file reports](https://www.ebi.ac.uk/ena/portal/api/) list two compressed FASTQ files per run. I kept all 16 download links and ENA-reported MD5 checksums in `/work/notebook.md`. The checksums were not recomputed because the reads were not downloaded.

| File | Bytes |
|---|---:|
| `SRR25242300_1.fastq.gz` | 19,663,297 |
| `SRR25242300_2.fastq.gz` | 19,794,592 |
| `SRR25242301_1.fastq.gz` | 25,404,929 |
| `SRR25242301_2.fastq.gz` | 25,572,400 |
| `SRR25242302_1.fastq.gz` | 24,912,288 |
| `SRR25242302_2.fastq.gz` | 25,069,232 |
| `SRR25242303_1.fastq.gz` | 22,548,816 |
| `SRR25242303_2.fastq.gz` | 22,676,911 |
| `SRR25242304_1.fastq.gz` | 19,148,893 |
| `SRR25242304_2.fastq.gz` | 19,273,582 |
| `SRR25242305_1.fastq.gz` | 25,713,977 |
| `SRR25242305_2.fastq.gz` | 25,853,310 |
| `SRR25242306_1.fastq.gz` | 27,163,776 |
| `SRR25242306_2.fastq.gz` | 27,311,672 |
| `SRR25242307_1.fastq.gz` | 24,595,528 |
| `SRR25242307_2.fastq.gz` | 24,765,206 |
| **Total (16 files)** | **379,468,409** |

## 3. Workflow settings

| Input or setting | What it does |
|---|---|
| Sample sheet of paired-end reads | Supplies the paired FASTQs and sample metadata. `Condition` is required; `Replicate` and `Batch_1` through `Batch_3` are optional columns. |
| GTF file of annotation | Defines the genes and features used for quantification and result annotation. It must match the reference genome assembly. |
| Reference genome | Selects the genome assembly used for read alignment. |
| Strandedness | Tells the workflow how to interpret read orientation for counting, coverage, and abundance estimates. Choices are unstranded, stranded-forward (read 1 in the same orientation as the coding sequence), and stranded-reverse (read 1 in the complementary orientation). |
| DESeq2 design formula | Specifies which sample-sheet variables DESeq2 models, including any adjustment variables or interactions. The workflow uses the last variable as the primary factor for its standard comparison. |
| Reference level | Sets the baseline of the primary factor and the denominator of the fold change. If blank, the workflow takes the primary-factor level from the first sample-sheet entry. |
| Target level | Sets the numerator of the standard fold change. It can be left blank when the primary factor has two levels. With more than two levels, it is required for the standard comparison, which excludes other levels. |
| Model coefficient | Optionally reports a specific fitted coefficient, such as an interaction, instead of the standard target-versus-reference comparison. The target level is ignored when a coefficient is supplied. |
| Adjusted p-value threshold | Sets the multiple-testing-adjusted significance cutoff for the filtered results. Default: **0.05**. |
| log2 fold change threshold | Filters results by the magnitude of the change, in either direction. Default: **1.0**, corresponding to a twofold change. |
| Forward adapter | Optionally supplies an adapter sequence for read 1 trimming. If omitted, fastp uses read-pair overlap for adapter trimming. |
| Reverse adapter | Optionally supplies an adapter sequence for read 2 trimming. If omitted, fastp uses read-pair overlap for adapter trimming. |
| Use featureCounts for generating count tables | Uses featureCounts instead of STAR’s gene counts as input to DESeq2. |
| Generate additional QC reports | Enables extra checks such as Falco, gene-body coverage, read distribution, and duplication rates. |
| Compute StringTie FPKM | Produces optional FPKM and TPM abundance estimates with StringTie. These are separate from the raw counts used by DESeq2. |
| Compute Cufflinks FPKM | Produces optional gene- and transcript-level FPKM estimates with Cufflinks, also separate from the DESeq2 counts. |
| GTF with regions to exclude from FPKM normalization with Cufflinks | Optionally lists regions to leave out of Cufflinks’ normalization calculation. It matters only if Cufflinks FPKM is enabled. |

## import

**Learner**

Make a new history called `Fly heads`. Import these files into it from their links. Use Galaxy's API (tools/fetch) from the shell, because your own upload tool records no link and can't check a file.

- The gene annotation https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz, as datatype gtf, with the name `fly.gtf`. Set `auto_decompress` to true for this file, because Galaxy otherwise keeps it compressed, and the tools can't read it like that.
- The sixteen read files from the archive, as datatype fastqsanger.gz. Name each one after its file, such as SRR25242300_1.fastq.gz. They stay compressed.

Downloads from this archive often stop partway. So send a separate request for each read file, because one broken download spoils everything in the same request. Give each file its checksum from the archive in the field `MD5`. Galaxy then compares it and refuses a damaged copy.

An import job can be green although its download failed, so look at each file itself. If one failed, delete it and import it again, up to five times. If it still fails then, stop and tell me.

When all are green, show me a table with one row for each read file: its name, its size in Galaxy, its size in the archive, and how often you imported it. Tell me the size of fly.gtf in Galaxy too.

<details><summary>skills_fetch</summary>

```text
{
 "path": "skills/galaxy-mcp-reference/SKILL.md"
}
```

````text
---
name: galaxy-mcp-reference
description: "Use when driving a Galaxy server through its MCP tools -- connecting to an instance, listing or creating histories, uploading data, finding and running tools, invoking workflows, inspecting datasets and jobs. Read before the first Galaxy MCP call in a session; covers which tool to reach for and the common traps (id vs name, history vs dataset ids, collection shapes)."
metadata:
  surfaces: [loom]
when_to_use: >
  Reach for this before any Galaxy MCP tool call -- creating/listing histories,
  uploading data, finding and running tools, inspecting datasets or invocations --
  and for the common gotchas (id vs name, history vs dataset ids, collection shapes).
user_invocable: true
---

# Galaxy MCP Tools Reference

Tools are named below as the Galaxy MCP server exposes them. Clients prefix them differently --
Claude Code and Codex surface `connect` as `mcp__galaxy__connect`, other clients may use the bare
name or their own scheme. Match the operation, not the spelling; check your client's tool list if a
name doesn't resolve.

Complete reference for Galaxy MCP server functions.

## Connection

```
connect(url, api_key)  # Connect to Galaxy instance
get_server_info()      # Server version and config
get_user()             # Current user details
```

## Histories

```
list_history_ids()                                      # Quick list: {id, name}
get_histories(limit, offset, name)                      # Paginated, filterable
get_history_d
… 2541 more characters
````

</details>

<details><summary>bash</summary>

```text
printf 'Galaxy-related variable names:\n'; env | cut -d= -f1 | grep -Ei 'galaxy|orbit|loom' ; ls -a ~/.orbit /work/.loom 2>/dev/null; curl -fsS --max-time 10 http://127.0.0.1:8262/api/version
```

```text
Galaxy-related variable names:
ORBIT_DANGEROUSLY_BYPASS_PERMISSIONS
LOOM_LOCAL_EXEC
LOOM_DANGEROUSLY_BYPASS_PERMISSIONS
GALAXY_URL
ORBIT_NO_UPDATE_CHECK
ORBIT_LOCAL_EXEC
GALAXY_API_KEY
ORBIT_LESSONS
ORBIT_OBSERVATIONS
/home/node/.orbit:
.
..
config.json
whats-new-seen.json

/work/.loom:
.
..
provenance
state
{"version_major":"26.2","version_minor":"rc1"}
```

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json,urllib.request,os
b=os.environ['GALAXY_URL'].rstrip('/'); h={'x-api-key':os.environ['GALAXY_API_KEY']}; print(b)
for p in ('/api/users/current','/openapi.json'):
 try:
  j=json.load(urllib.request.urlopen(urllib.request.Request(b+p,headers=h),timeout=10))
  if 'paths' not in j: print('auth', bool(j.get('id')));continue
  print([k for k in j['paths'] if 'fetch' in k]); ref=j['paths']['/api/tools/fetch']['post']['requestBody'];print(ref)
  for k,v in j['components']['schemas'].items():
   if 'fetch' in k.lower() or 'hash' in k.lower(): print(k, str(v)[:3000])
 except Exception as e: print(type(e).__name__,e)
PY
```

```text
http://127.0.0.1:8262
auth True
['/api/tools/fetch', '/api/tools/fetch/workbook', '/api/tools/fetch/workbook/parse']
{'required': True, 'content': {'multipart/form-data': {'schema': {'$ref': '#/components/schemas/Body_fetch_form_api_tools_fetch_post'}}}}
Body_fetch_form_api_tools_fetch_post {'properties': {'history_id': {'title': 'History Id'}, 'preferred_object_store_id': {'title': 'Preferred Object Store Id'}, 'landing_uuid': {'title': 'Landing Uuid'}, 'targets': {'title': 'Targets'}, 'files': {'anyOf': [{'items': {'type': 'string', 'contentMediaType': 'application/octet-stream'}, 'type': 'array'}, {'type': 'null'}], 'title': 'Files'}}, 'type': 'object', 'required': ['history_id', 'targets'], 'title': 'Body_fetch_form_api_tools_fetch_post'}
ComputeDatasetHashPayload {'properties': {'hash_function': {'anyOf': [{'$ref': '#/components/schemas/HashFunctionNameEnum'}, {'type': 'null'}], 'description': 'Hash function name to use to compute dataset hashes.', 'default': 'MD5'}, 'extra_files_path': {'anyOf': [{'type': 'string'}, {'type': 'null'}], 'title': 'Extra Files Path', 'description': 'If set, extra files path to compute a hash for.'}}, 'type': 'object', 'title': 'ComputeDatasetHashPayload'}
DatasetHash {'properties': {'model_class': {'type': 'string', 'const': 'DatasetHash', 'title': 'Model class', 'description': 'The name of the database model class.'}, 'id': {'type': 'string', 'minLength': 16, 'pattern': '[0-9a-fA-F]+', 'title': 'ID', 'description': 'Encoded ID of the datas
… 5094 more characters
```

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json,urllib.request,os
b=os.environ['GALAXY_URL']; j=json.load(urllib.request.urlopen(b+'/openapi.json')); schemas=j['components']['schemas']; print(schemas['DataElementsTarget']);
for k,v in schemas.items():
 if 'MD5' in v.get('properties',{}) or 'auto_decompress' in v.get('properties',{}): print(k, {n:i for n,i in v['properties'].items() if n in ('MD5','hashes','auto_decompress','url','src','name','ext','space_to_tab','to_posix_lines')})
PY
```

```text
{'properties': {'auto_decompress': {'type': 'boolean', 'title': 'Auto Decompress', 'description': 'This is a boolean value that indicates whether the dataset should be automatically decompressed if it is\ncompressed. If set to true, Galaxy will attempt to decompress the dataset if it is compressed and it is not\nexplicitly set to a compressed datatype.\n', 'default': False}, 'destination': {'oneOf': [{'$ref': '#/components/schemas/HdaDestination'}, {'$ref': '#/components/schemas/LibraryFolderDestination'}, {'$ref': '#/components/schemas/LibraryDestination'}], 'title': 'Destination', 'discriminator': {'propertyName': 'type', 'mapping': {'hdas': '#/components/schemas/HdaDestination', 'library': '#/components/schemas/LibraryDestination', 'library_folder': '#/components/schemas/LibraryFolderDestination'}}}, 'elements': {'items': {'anyOf': [{'oneOf': [{'$ref': '#/components/schemas/FileDataElement'}, {'$ref': '#/components/schemas/PastedDataElement'}, {'$ref': '#/components/schemas/UrlDataElement'}, {'$ref': '#/components/schemas/PathDataElement'}, {'$ref': '#/components/schemas/ServerDirElement'}, {'$ref': '#/components/schemas/FtpImportElement'}, {'$ref': '#/components/schemas/CompositeDataElement'}], 'discriminator': {'propertyName': 'src', 'mapping': {'composite': '#/components/schemas/CompositeDataElement', 'files': '#/components/schemas/FileDataElement', 'ftp_import': '#/components/schemas/FtpImportElement', 'pasted': '#/components/schemas/PastedDataElement', 'path': '#/comp
… 21576 more characters
```

</details>

<details><summary>write</summary>

```text
{
 "path": "/work/.loom/fly_heads_fetch.py",
 "content": "import json, os, re, sys, uuid\nfrom pathlib import Path\nfrom urllib.request import Request, urlopen\nfrom urllib.error import HTTPError\n\nBASE=os.environ['GALAXY_URL'].rstrip('/')\nSTATE=Path('/work/.loom/fly_heads_fetch.json')\nGTF='https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz'\n\ndef api(path, method='GET', data=None, form=None):\n    headers={'x-api-key':os.environ['GALAXY_API_KEY']}\n    if form:\n        boundary=uuid.uuid4().hex\n        headers['Content-Type']=f'multipart/form-data; boundary={boundary}'\n        body=''.join(f'--{boundary}\\r\\nContent-Disposition: form-data; name=\"{k}\"\\r\\n\\r\\n{v}\\r\\n' for k,v in form.items())+f'--{boundary}--\\r\\n'\n        data=body.encode()\n    elif data is not None:\n        headers['Content-Type']='application/json'\n        data=json.dumps(data).encode()\n    try:\n        with urlopen(Request(BASE+path, data=data, headers=headers, method=method),timeout=15) as response:\n            return json.load(response)\n    except HTTPError as e:\n        raise RuntimeError(f'{method} {path}: HTTP {e.code}: {e.read().decode(errors=\"replace\")[:1000]}') from None\n\ndef save(s):\n    tmp=STATE.with_suffix('.tmp'); tmp.write_text(json.dumps(s,indent=2)); tmp.replace(STATE)\n\ndef submit(s, f):\n    e=dict(src='url',url=f['url'],name=f['name'],ext=f['ext'],auto_decompress=f['ext']=='gtf')\n    if 'md5' in f: e['MD5']=f['md5']\n    t=[dict(destination={'type':'hdas'},elements=[e],auto_decompress=e['auto_decompress'])]\n    a={'dataset':None,'job':None}; f['attempts'].append(a); save(s)\n    j=api('/api/tools/fetch','POST',form={'history_id':s['history'],'targets':json.dumps(t)})\n    out,=j['outputs']; job,=j['jobs']; a.update(dataset=out['id'],job=job['id']); save(s)\n    print(f['name'],len(f['attempts']),a['dataset'],a['job'],flush=True)\n\ndef start():\n    assert not STATE.exists(), 'Already initialized; do not create a second history'\n    files=[dict(name='fly.gtf',url=GTF,ext='gtf',attempts=[])]\n    for n,u,b,m in re.findall(r'^\\| \\[(SRR\\d+_[12]\\.fastq\\.gz)\\]\\((https://[^)]+)\\) \\| (\\d+) \\| `([0-9a-f]{32})` \\|$',Path('/work/notebook.md').read_text(),re.M):\n        files.append(dict(name=n,url=u,ext='fastqsanger.gz',archive=int(b),md5=m,attempts=[]))\n    assert {f['name'] for f in files[1:]}=={f'SRR{i}_{n}.fastq.gz' for i in range(25242300,25242308) for n in (1,2)} and len(files)==17 and sum(f['archive'] for f in files[1:])==379468409\n    h=api('/api/histories','POST',data={'name':'Fly heads'}); assert h['name']=='Fly heads'\n    s={'history':h['id'],'files':files}; save(s); print('history',s['history'],flush=True)\n    for f in files: submit(s,f)\n\ndef check(do_retry):\n    s=json.loads(STATE.read_text()); h=s['history']; entries=api(f'/api/histories/{h}/contents?details=all'); ds={d['id']:d for d in entries}\n    assert api(f'/api/histories/{h}')['name']=='Fly heads'\n    failed=[]\n    for f in s['files']:\n        a=f['attempts'][-1]; did=a['dataset'];\n        if did is None:\n            raise RuntimeError(f'Unresolved submission: {f[\"name\"]}; history matches: '+str([(d['id'],d['state']) for d in entries if d['name']==f['name']]))\n        d=ds[did]; state=d['state']; size=d.get('file_size'); ext=d.get('extension',d.get('file_ext')); assert d['name']==f['name'] and not d['deleted']\n        if state=='ok':\n            if ext!=f['ext'] or not size or ('archive' in f and f['archive']!=size): state='validation_failed'\n            else:\n                src=d.get('sources',[]); hashes=d.get('hashes',[])\n                print('metadata',f['name'],json.dumps({k:d.get(k) for k in ['sources','hashes','peek','misc_info'] if d.get(k)},ensure_ascii=True)[:380])\n        print('file',f['name'],did,a['job'],state,ext,size,f.get('archive','-'),len(f['attempts']),flush=True)\n        if state in ('error','failed','disc
… 732 more characters
```

```text
Successfully wrote to /work/.loom/fly_heads_fetch.py
```

</details>

<details><summary>bash</summary>

```text
python3 -m py_compile /work/.loom/fly_heads_fetch.py && python3 /work/.loom/fly_heads_fetch.py start
```

```text
history 7482ddbd70abde1c
fly.gtf 1 b3df5a88292f1889 47267e047441fb70
SRR25242300_1.fastq.gz 1 f5362eba13a0b978 280a675521cf9db2
SRR25242300_2.fastq.gz 1 89b4991f14ea12e6 eddb5e86d1af9348
SRR25242301_1.fastq.gz 1 2c706ad834615d5f 855411326f9d2122
SRR25242301_2.fastq.gz 1 c9a6af8abc1e49e6 cee2e12fc4ce2008
SRR25242302_1.fastq.gz 1 5b2ec1228287bd02 1c246bf74830b3d8
SRR25242302_2.fastq.gz 1 6bd0a9f7f07e9749 ef34881ef7e119aa
SRR25242303_1.fastq.gz 1 a8a496816dfc47be 35f11687b12cd209
SRR25242303_2.fastq.gz 1 01b81da8012229be f03bc91a14423d79
SRR25242304_1.fastq.gz 1 0d25f443963ce8e7 d66d7906dece66a3
SRR25242304_2.fastq.gz 1 c417ac7148d75574 120cdc2d2c9c485e
SRR25242305_1.fastq.gz 1 06094ce7fb59af39 d95bad1547c9ad69
SRR25242305_2.fastq.gz 1 e3c02a7ba0f355f6 b415843186d0244a
SRR25242306_1.fastq.gz 1 63a0334cc870e99f 1a00784ebf81b85f
SRR25242306_2.fastq.gz 1 031cb44c4e9fbca0 12ef5bde38cd7657
SRR25242307_1.fastq.gz 1 f8a4304efa605967 46d6edee40394d91
SRR25242307_2.fastq.gz 1 9837191abbbe9023 cd8a9adcb104e47d

```

</details>

<details><summary>bash</summary>

```text
python3 /work/.loom/fly_heads_fetch.py retry
```

```text
file fly.gtf b3df5a88292f1889 47267e047441fb70 running gtf 0 - 1
file SRR25242300_1.fastq.gz f5362eba13a0b978 280a675521cf9db2 running fastqsanger.gz 0 19663297 1
file SRR25242300_2.fastq.gz 89b4991f14ea12e6 eddb5e86d1af9348 running fastqsanger.gz 0 19794592 1
file SRR25242301_1.fastq.gz 2c706ad834615d5f 855411326f9d2122 queued fastqsanger.gz 0 25404929 1
file SRR25242301_2.fastq.gz c9a6af8abc1e49e6 cee2e12fc4ce2008 queued fastqsanger.gz 0 25572400 1
file SRR25242302_1.fastq.gz 5b2ec1228287bd02 1c246bf74830b3d8 queued fastqsanger.gz 0 24912288 1
file SRR25242302_2.fastq.gz 6bd0a9f7f07e9749 ef34881ef7e119aa queued fastqsanger.gz 0 25069232 1
file SRR25242303_1.fastq.gz a8a496816dfc47be 35f11687b12cd209 queued fastqsanger.gz 0 22548816 1
file SRR25242303_2.fastq.gz 01b81da8012229be f03bc91a14423d79 queued fastqsanger.gz 0 22676911 1
file SRR25242304_1.fastq.gz 0d25f443963ce8e7 d66d7906dece66a3 queued fastqsanger.gz 0 19148893 1
file SRR25242304_2.fastq.gz c417ac7148d75574 120cdc2d2c9c485e queued fastqsanger.gz 0 19273582 1
file SRR25242305_1.fastq.gz 06094ce7fb59af39 d95bad1547c9ad69 queued fastqsanger.gz 0 25713977 1
file SRR25242305_2.fastq.gz e3c02a7ba0f355f6 b415843186d0244a queued fastqsanger.gz 0 25853310 1
file SRR25242306_1.fastq.gz 63a0334cc870e99f 1a00784ebf81b85f queued fastqsanger.gz 0 27163776 1
file SRR25242306_2.fastq.gz 031cb44c4e9fbca0 12ef5bde38cd7657 queued fastqsanger.gz 0 27311672 1
file SRR25242307_1.fastq.gz f8a4304efa605967 46d6edee40394d91 queued fastqs
… 119 more characters
```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "| **Total (16 files)** | **379468409** | |",
   "newText": "| **Total (16 files)** | **379468409** | |\n\n## Fly heads imports\n\n### Import files into Fly heads {#fly-heads-import}\n\nCreated [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c). From the shell, submitted one `POST /api/tools/fetch` per file, with the ENA `MD5` on each compressed `fastqsanger.gz` fetch. Submitted the [UCSC annotation source](https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz) as `fly.gtf` (`gtf`, `auto_decompress: true`). No analysis workflow was submitted.\n\nVerification: Inspect the dataset itself after each submission, not just the job. Require `ok`, the requested datatype, and a positive stored size; each FASTQ size must equal ENA's reported bytes. Delete and retry only failed datasets, with at most five retries per file. The shell helper and attempt ledger are `.loom/fly_heads_fetch.py` and `.loom/fly_heads_fetch.json`.\n\nInitial submission: all 17 fetches accepted; first dataset check showed three running and 14 queued. Awaiting terminal dataset states.\n\n| Initial dataset | Fetch job |\n|---|---|\n| [fly.gtf](http://127.0.0.1:8262/datasets/b3df5a88292f1889) | [Fetch](http://127.0.0.1:8262/jobs/47267e047441fb70/view) |\n| [SRR25242300_1.fastq.gz](http://127.0.0.1:8262/datasets/f5362eba13a0b978) | [Fetch](http://127.0.0.1:8262/jobs/280a675521cf9db2/view) |\n| [SRR25242300_2.fastq.gz](http://127.0.0.1:8262/datasets/89b4991f14ea12e6) | [Fetch](http://127.0.0.1:8262/jobs/eddb5e86d1af9348/view) |\n| [SRR25242301_1.fastq.gz](http://127.0.0.1:8262/datasets/2c706ad834615d5f) | [Fetch](http://127.0.0.1:8262/jobs/855411326f9d2122/view) |\n| [SRR25242301_2.fastq.gz](http://127.0.0.1:8262/datasets/c9a6af8abc1e49e6) | [Fetch](http://127.0.0.1:8262/jobs/cee2e12fc4ce2008/view) |\n| [SRR25242302_1.fastq.gz](http://127.0.0.1:8262/datasets/5b2ec1228287bd02) | [Fetch](http://127.0.0.1:8262/jobs/1c246bf74830b3d8/view) |\n| [SRR25242302_2.fastq.gz](http://127.0.0.1:8262/datasets/6bd0a9f7f07e9749) | [Fetch](http://127.0.0.1:8262/jobs/ef34881ef7e119aa/view) |\n| [SRR25242303_1.fastq.gz](http://127.0.0.1:8262/datasets/a8a496816dfc47be) | [Fetch](http://127.0.0.1:8262/jobs/35f11687b12cd209/view) |\n| [SRR25242303_2.fastq.gz](http://127.0.0.1:8262/datasets/01b81da8012229be) | [Fetch](http://127.0.0.1:8262/jobs/f03bc91a14423d79/view) |\n| [SRR25242304_1.fastq.gz](http://127.0.0.1:8262/datasets/0d25f443963ce8e7) | [Fetch](http://127.0.0.1:8262/jobs/d66d7906dece66a3/view) |\n| [SRR25242304_2.fastq.gz](http://127.0.0.1:8262/datasets/c417ac7148d75574) | [Fetch](http://127.0.0.1:8262/jobs/120cdc2d2c9c485e/view) |\n| [SRR25242305_1.fastq.gz](http://127.0.0.1:8262/datasets/06094ce7fb59af39) | [Fetch](http://127.0.0.1:8262/jobs/d95bad1547c9ad69/view) |\n| [SRR25242305_2.fastq.gz](http://127.0.0.1:8262/datasets/e3c02a7ba0f355f6) | [Fetch](http://127.0.0.1:8262/jobs/b415843186d0244a/view) |\n| [SRR25242306_1.fastq.gz](http://127.0.0.1:8262/datasets/63a0334cc870e99f) | [Fetch](http://127.0.0.1:8262/jobs/1a00784ebf81b85f/view) |\n| [SRR25242306_2.fastq.gz](http://127.0.0.1:8262/datasets/031cb44c4e9fbca0) | [Fetch](http://127.0.0.1:8262/jobs/12ef5bde38cd7657/view) |\n| [SRR25242307_1.fastq.gz](http://127.0.0.1:8262/datasets/f8a4304efa605967) | [Fetch](http://127.0.0.1:8262/jobs/46d6edee40394d91/view) |\n| [SRR25242307_2.fastq.gz](http://127.0.0.1:8262/datasets/9837191abbbe9023) | [Fetch](http://127.0.0.1:8262/jobs/cd8a9adcb104e47d/view) |"
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "47267e047441fb70",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch fly.gtf",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "47267e047441fb70",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch fly.gtf",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 47267e047441fb70 (Fetch fly.gtf) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "280a675521cf9db2",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242300_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "280a675521cf9db2",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242300_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 280a675521cf9db2 (Fetch SRR25242300_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "eddb5e86d1af9348",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242300_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "eddb5e86d1af9348",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242300_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job eddb5e86d1af9348 (Fetch SRR25242300_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "855411326f9d2122",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242301_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "855411326f9d2122",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242301_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 855411326f9d2122 (Fetch SRR25242301_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "cee2e12fc4ce2008",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242301_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "cee2e12fc4ce2008",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242301_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job cee2e12fc4ce2008 (Fetch SRR25242301_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "1c246bf74830b3d8",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242302_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "1c246bf74830b3d8",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242302_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 1c246bf74830b3d8 (Fetch SRR25242302_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "ef34881ef7e119aa",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242302_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "ef34881ef7e119aa",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242302_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job ef34881ef7e119aa (Fetch SRR25242302_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "35f11687b12cd209",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242303_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "35f11687b12cd209",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242303_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 35f11687b12cd209 (Fetch SRR25242303_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "f03bc91a14423d79",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242303_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "f03bc91a14423d79",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242303_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job f03bc91a14423d79 (Fetch SRR25242303_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "d66d7906dece66a3",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242304_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "d66d7906dece66a3",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242304_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job d66d7906dece66a3 (Fetch SRR25242304_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "120cdc2d2c9c485e",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242304_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "120cdc2d2c9c485e",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242304_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 120cdc2d2c9c485e (Fetch SRR25242304_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "d95bad1547c9ad69",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242305_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "d95bad1547c9ad69",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242305_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job d95bad1547c9ad69 (Fetch SRR25242305_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "b415843186d0244a",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242305_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "b415843186d0244a",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242305_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job b415843186d0244a (Fetch SRR25242305_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "1a00784ebf81b85f",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242306_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "1a00784ebf81b85f",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242306_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 1a00784ebf81b85f (Fetch SRR25242306_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "12ef5bde38cd7657",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242306_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "12ef5bde38cd7657",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242306_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 12ef5bde38cd7657 (Fetch SRR25242306_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "46d6edee40394d91",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242307_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "46d6edee40394d91",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242307_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 46d6edee40394d91 (Fetch SRR25242307_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "cd8a9adcb104e47d",
 "notebookAnchor": "fly-heads-import",
 "label": "Fetch SRR25242307_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "cd8a9adcb104e47d",
  "notebookAnchor": "fly-heads-import",
  "label": "Fetch SRR25242307_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job cd8a9adcb104e47d (Fetch SRR25242307_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>bash</summary>

```text
date -u +%T; grep '^status:' /work/notebook.md | sort | uniq -c; grep -c '^job_id:' /work/notebook.md
```

```text
05:42:30
     17 status: in_progress
17

```

</details>

**Orbit**

I’ll create the `Fly heads` history, submit one fetch per file, and check the datasets themselves against the archive sizes.

Galaxy accepted 17 separate fetch requests into [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c). Each FASTQ request included its ENA MD5 and kept the file compressed. The `fly.gtf` request enabled decompression.

The imports are still queued or running. Once they finish, I’ll check each dataset’s state and stored size, retry only failures within your five-retry limit, and report the verified sizes and attempt counts.

**Learner**

Galaxy has finished. Go on with what I asked you.

<details><summary>bash (failed)</summary>

```text
python3 /work/.loom/fly_heads_fetch.py retry
```

```text
metadata fly.gtf {"sources": [{"id": "e7a9b9228fb3749b", "source_uri": "https://hgdownload.soe.ucsc.edu/hubs/GCF/000/001/215/GCF_000001215.4/genes/GCF_000001215.4_Release_6_plus_ISO1_MT.ncbiRefSeq.gtf.gz", "extra_files_path": null, "transform": []}], "peek": "<table cellspacing=\"0\" cellpadding=\"3\"><tr><th class=\"column-index-header\" title=\"Column 1: Seqname. Galaxy metadata, not part of 
file fly.gtf b3df5a88292f1889 47267e047441fb70 ok gtf 90825251 - 1
metadata SRR25242300_1.fastq.gz {"sources": [{"id": "1373b5c0e05e14c2", "source_uri": "https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_1.fastq.gz", "extra_files_path": null, "transform": []}], "hashes": [{"model_class": "DatasetHash", "id": "45470638eda51925", "hash_function": "MD5", "hash_value": "58af08dc70b7a320bedcc351e4b05f5d", "extra_files_path": null}], "peek": "@SRR25242300.1 N
file SRR25242300_1.fastq.gz f5362eba13a0b978 280a675521cf9db2 ok fastqsanger.gz 19663297 19663297 1
metadata SRR25242300_2.fastq.gz {"sources": [{"id": "2947092176b4053b", "source_uri": "https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR252/000/SRR25242300/SRR25242300_2.fastq.gz", "extra_files_path": null, "transform": []}], "hashes": [{"model_class": "DatasetHash", "id": "7f634d5900c609b4", "hash_function": "MD5", "hash_value": "6050c0682402df78f4063f83f57c3f34", "extra_files_path": null}], "peek": "@SRR25242300.1 N
file SRR25242300_2.fastq.gz 89b4991f14ea12e6 eddb5e86d1af9348 ok fastqsanger.gz 19794592 19794592 1
metadata 
… 8259 more characters
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
for d in ['6bd0a9f7f07e9749','0d25f443963ce8e7']:
 j=api('/api/histories/7482ddbd70abde1c/contents/'+d); print(d,j['deleted'],j['state'])
PY
```

```text
6bd0a9f7f07e9749 True error
0d25f443963ce8e7 False error

```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/.loom/fly_heads_fetch.py",
 "edits": [
  {
   "oldText": "            return json.load(response)",
   "newText": "            body=response.read()\n            return json.loads(body) if body else None"
  },
  {
   "oldText": "assert d['name']==f['name'] and not d['deleted']",
   "newText": "assert d['name']==f['name'] and (not d['deleted'] or state in ('error','failed','discarded','failed_metadata','ok'))"
  },
  {
   "oldText": "            a=f['attempts'][-1]; did=a['dataset']; api(f'/api/histories/{h}/contents/{did}','DELETE'); d=api(f'/api/histories/{h}/contents/{did}'); assert d['deleted']; a['deleted']=True; save(s); submit(s,f)",
   "newText": "            a=f['attempts'][-1]; did=a['dataset']; path=f'/api/histories/{h}/contents/{did}'\n            if not ds[did]['deleted']: api(path,'DELETE')\n            assert api(path)['deleted']; a['deleted']=True; save(s); submit(s,f)"
  }
 ]
}
```

```text
Successfully replaced 3 block(s) in /work/.loom/fly_heads_fetch.py.
```

</details>

<details><summary>bash</summary>

```text
set -o pipefail; python3 /work/.loom/fly_heads_fetch.py retry | grep -v '^metadata '
```

```text
file fly.gtf b3df5a88292f1889 47267e047441fb70 ok gtf 90825251 - 1
file SRR25242300_1.fastq.gz f5362eba13a0b978 280a675521cf9db2 ok fastqsanger.gz 19663297 19663297 1
file SRR25242300_2.fastq.gz 89b4991f14ea12e6 eddb5e86d1af9348 ok fastqsanger.gz 19794592 19794592 1
file SRR25242301_1.fastq.gz 2c706ad834615d5f 855411326f9d2122 ok fastqsanger.gz 25404929 25404929 1
file SRR25242301_2.fastq.gz c9a6af8abc1e49e6 cee2e12fc4ce2008 ok fastqsanger.gz 25572400 25572400 1
file SRR25242302_1.fastq.gz 5b2ec1228287bd02 1c246bf74830b3d8 ok fastqsanger.gz 24912288 24912288 1
file SRR25242302_2.fastq.gz 6bd0a9f7f07e9749 ef34881ef7e119aa error data 0 25069232 1
failure {'state': 'error', 'info': 'Failed to fetch url: HTTPSConnectionPool(host=\'ftp.sra.ebi.ac.uk\', port=443): Max retries exceeded with url: /vol1/fastq/SRR252/002/SRR25242302/SRR25242302_2.fastq.gz (Caused by NewConnectionError("HTTPSConnection(host=\'ftp.sra.ebi.ac.uk\', port=443): Fail', 'size': 0}
file SRR25242303_1.fastq.gz a8a496816dfc47be 35f11687b12cd209 ok fastqsanger.gz 22548816 22548816 1
file SRR25242303_2.fastq.gz 01b81da8012229be f03bc91a14423d79 ok fastqsanger.gz 22676911 22676911 1
file SRR25242304_1.fastq.gz 0d25f443963ce8e7 d66d7906dece66a3 error data 0 19148893 1
failure {'state': 'error', 'info': 'Failed to fetch url: HTTPSConnectionPool(host=\'ftp.sra.ebi.ac.uk\', port=443): Max retries exceeded with url: /vol1/fastq/SRR252/004/SRR25242304/SRR25242304_1.fastq.gz (Caused by NewConnectionError("HTTPSConnection(
… 875 more characters
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "1b4c4c0849ba6681",
 "notebookAnchor": "fly-heads-import",
 "label": "Retry SRR25242302_2",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "1b4c4c0849ba6681",
  "notebookAnchor": "fly-heads-import",
  "label": "Retry SRR25242302_2",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job 1b4c4c0849ba6681 (Retry SRR25242302_2) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>galaxy_job_record</summary>

```text
{
 "jobId": "df07eeb1e333630f",
 "notebookAnchor": "fly-heads-import",
 "label": "Retry SRR25242304_1",
 "toolId": "__DATA_FETCH__"
}
```

```text
{
  "success": true,
  "jobId": "df07eeb1e333630f",
  "notebookAnchor": "fly-heads-import",
  "label": "Retry SRR25242304_1",
  "status": "in_progress",
  "annotated": false,
  "serverVerified": true,
  "message": "Recorded job df07eeb1e333630f (Retry SRR25242304_1) at fly-heads-import. The background poller will advance it and notify on completion."
}
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
import json,re
from fly_heads_fetch import api,STATE
s=json.loads(STATE.read_text()); h=s['history']; entries=api(f'/api/histories/{h}/contents?details=all'); ds={d['id']:d for d in entries}
for f in s['files']:
 a=f['attempts'][-1]; d=ds[a['dataset']]; ok=d['state']=='ok'; size=d['file_size']; ext=d.get('extension',d.get('file_ext'))
 if ok:
  assert not d['deleted'] and d['name']==f['name'] and ext==f['ext'] and size>0
  assert any(src['source_uri']==f['url'] for src in d['sources'])
  if 'archive' in f:
   assert size==f['archive'] and any(x['hash_function']=='MD5' and x['hash_value']==f['md5'] for x in d['hashes']); assert d['peek'].startswith('@'+f['name'].split('_')[0])
  else: assert 'Seqname' in d['peek']
 for prev in f['attempts'][:-1]: assert ds[prev['dataset']]['deleted']
 print(f['name'],a['dataset'],d['state'],size,f.get('archive','-'),len(f['attempts']))
PY
```

```text
fly.gtf b3df5a88292f1889 ok 90825251 - 1
SRR25242300_1.fastq.gz f5362eba13a0b978 ok 19663297 19663297 1
SRR25242300_2.fastq.gz 89b4991f14ea12e6 ok 19794592 19794592 1
SRR25242301_1.fastq.gz 2c706ad834615d5f ok 25404929 25404929 1
SRR25242301_2.fastq.gz c9a6af8abc1e49e6 ok 25572400 25572400 1
SRR25242302_1.fastq.gz 5b2ec1228287bd02 ok 24912288 24912288 1
SRR25242302_2.fastq.gz 3935c41056bd1376 running 0 25069232 2
SRR25242303_1.fastq.gz a8a496816dfc47be ok 22548816 22548816 1
SRR25242303_2.fastq.gz 01b81da8012229be ok 22676911 22676911 1
SRR25242304_1.fastq.gz 2fd7cf1e169dfbb9 running 0 19148893 2
SRR25242304_2.fastq.gz c417ac7148d75574 ok 19273582 19273582 1
SRR25242305_1.fastq.gz 06094ce7fb59af39 ok 25713977 25713977 1
SRR25242305_2.fastq.gz e3c02a7ba0f355f6 ok 25853310 25853310 1
SRR25242306_1.fastq.gz 63a0334cc870e99f ok 27163776 27163776 1
SRR25242306_2.fastq.gz 031cb44c4e9fbca0 ok 27311672 27311672 1
SRR25242307_1.fastq.gz f8a4304efa605967 ok 24595528 24595528 1
SRR25242307_2.fastq.gz 9837191abbbe9023 ok 24765206 24765206 1

```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "Initial submission: all 17 fetches accepted; first dataset check showed three running and 14 queued. Awaiting terminal dataset states.",
   "newText": "Initial submission: all 17 fetches accepted. Dataset-level verification confirmed [fly.gtf](http://127.0.0.1:8262/datasets/b3df5a88292f1889) as `ok`, datatype `gtf`, with a tabular preview and 90,825,251 bytes. Fourteen FASTQs were `ok` with the expected compressed datatype, byte sizes, source links, MD5 metadata and FASTQ previews. The two initial datasets below had fetch connection errors and zero bytes despite their jobs showing `ok`. Both failed datasets were soft-deleted and the replacements submitted separately with the original URLs and MD5s.\n\n| Failed initial dataset | Replacement dataset | Retry job | Last observed dataset state |\n|---|---|---|---|\n| [SRR25242302_2 initial](http://127.0.0.1:8262/datasets/6bd0a9f7f07e9749) | [SRR25242302_2 replacement](http://127.0.0.1:8262/datasets/3935c41056bd1376) | [Retry fetch](http://127.0.0.1:8262/jobs/1b4c4c0849ba6681/view) | Running (attempt 2) |\n| [SRR25242304_1 initial](http://127.0.0.1:8262/datasets/0d25f443963ce8e7) | [SRR25242304_1 replacement](http://127.0.0.1:8262/datasets/2fd7cf1e169dfbb9) | [Retry fetch](http://127.0.0.1:8262/jobs/df07eeb1e333630f/view) | Running (attempt 2) |"
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>bash</summary>

```text
grep -A9 -E '^job_id: (1b4c4c0849ba6681|df07eeb1e333630f)' /work/notebook.md; grep -F '90,825,251 bytes' /work/notebook.md | wc -l
```

```text
job_id: 1b4c4c0849ba6681
galaxy_server_url: http://127.0.0.1:8262
notebook_anchor: fly-heads-import
label: Retry SRR25242302_2
tool_id: __DATA_FETCH__
submitted_at: 2026-12-29T05:44:37.079Z
status: in_progress
summary: ""
server_verified: true
submitted_by: agent
--
job_id: df07eeb1e333630f
galaxy_server_url: http://127.0.0.1:8262
notebook_anchor: fly-heads-import
label: Retry SRR25242304_1
tool_id: __DATA_FETCH__
submitted_at: 2026-12-29T05:44:37.086Z
status: in_progress
summary: ""
server_verified: true
submitted_by: agent
1

```

</details>

**Orbit**

In [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c), 14 of the 16 FASTQs passed dataset-level checks and matched ENA’s byte counts. The decompressed [fly.gtf](http://127.0.0.1:8262/datasets/b3df5a88292f1889) is **90,825,251 bytes**.

Two fetch jobs showed green even though their datasets had connection errors and zero bytes. I deleted the failed copies and resubmitted [SRR25242302_2.fastq.gz](http://127.0.0.1:8262/datasets/3935c41056bd1376) and [SRR25242304_1.fastq.gz](http://127.0.0.1:8262/datasets/2fd7cf1e169dfbb9) separately. Both are on attempt 2 and were still running at the last check. I’ll report the full size and attempt table once all 16 are verified.

## sheet

**Learner**

Make a Galaxy sample sheet from these sixteen read files, with the name `Fly design` and the collection type sample_sheet:paired. Use Galaxy's API (POST /api/dataset_collections) from the shell, because none of your own tools can make a sample sheet.

It has one row for each run in my table, named after the run, such as SRR25242300. The file that ends in _1 is `forward`, and the one that ends in _2 is `reverse`. Give the sheet the five columns of the workflow's first input, defined as they are there. Fill Condition and Replicate with my values. Put the strain into Batch_1, with an S in front, such as S22325. Leave Batch_2 and Batch_3 empty.

Then read the sheet back from Galaxy and show me one row for each run: its name, the name of its forward file, the name of its reverse file, its condition, its replicate and its Batch_1. I want to compare it with my table.

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
j=api('/openapi.json'); p=j['paths']; print(p['/api/dataset_collections']['post']['requestBody']); print([k for k in p if 'dataset_collection' in k]);
for k,v in j['components']['schemas'].items():
 if 'collection' in k.lower() and any(x in str(v) for x in ['column_definitions','element_identifiers','fields']): print(k,str(v)[:6500])
PY
```

```text
{'required': True, 'content': {'application/json': {'schema': {'$ref': '#/components/schemas/CreateNewCollectionPayload'}}}}
['/api/dataset_collections', '/api/dataset_collections/{hdca_id}/sample_sheet_workbook', '/api/dataset_collections/{hdca_id}/sample_sheet_workbook/parse', '/api/dataset_collections/{hdca_id}/copy', '/api/dataset_collections/{hdca_id}/attributes', '/api/dataset_collections/{hdca_id}/suitable_converters', '/api/dataset_collections/{hdca_id}', '/api/dataset_collections/{hdca_id}/contents/{parent_id}', '/api/dataset_collection_element/{dce_id}', '/api/histories/{history_id}/contents/dataset_collections/{hdca_id}/download', '/api/dataset_collections/{hdca_id}/download', '/api/dataset_collections/{hdca_id}/prepare_download']
CollectionElementIdentifier {'properties': {'name': {'anyOf': [{'type': 'string'}, {'type': 'null'}], 'title': 'Name', 'description': 'The name of the element.'}, 'src': {'$ref': '#/components/schemas/CollectionSourceType', 'title': 'Source', 'description': 'The source of the element.'}, 'id': {'anyOf': [{'type': 'string', 'minLength': 16, 'pattern': '[0-9a-fA-F]+', 'example': '0123456789ABCDEF'}, {'type': 'null'}], 'title': 'ID', 'description': 'The encoded ID of the element.'}, 'collection_type': {'anyOf': [{'type': 'string'}, {'type': 'null'}], 'title': 'Collection Type', 'description': 'The type of the collection, can be `list`, `paired`, or define subcollections using `:` as separator like `list:paired` or `list:list`.'}, 'element_id
… 8586 more characters
```

</details>

<details><summary>skills_fetch</summary>

```text
{
 "path": "skills/collection-manipulation/SKILL.md"
}
```

````text
---
name: collection-manipulation
description: Transform Galaxy dataset collections reproducibly using Galaxy's native tools. Use when asked to filter, sort, relabel, restructure, flatten, nest or merge a collection, build a list or paired collection, run a tool over every sample (map over a collection), or work with element identifiers.
metadata:
  surfaces: [loom]
user_invocable: true
---

# Galaxy Collection Manipulation

Transform Galaxy dataset collections reproducibly using Galaxy's native tools.

**CRITICAL PRINCIPLE:** All collection operations MUST use Galaxy's native tools to ensure reproducibility, workflow extractability, and alignment with Galaxy best practices. NEVER manipulate collections directly via API or create collections ad-hoc.

## Common Pitfalls (READ FIRST)

These issues cause silent failures or empty results. **Memorize them.**

> For deep-dive reference on API patterns, Apply Rules DSL, tool catalog, and test examples, see `references/` in the `collection-manipulation` skill directory.

### 1. Data Inputs Require `values` Wrapper

Many tools silently fail without this wrapper:

```python
# WRONG - Tool runs with no input, produces empty collection
inputs = {
    "input": {"src": "hdca", "id": collection_id}
}

# CORRECT - With values wrapper
inputs = {
    "input": {
        "values": [{"src": "hdca", "id": collection_id}]
    }
}
```

### 2. Conditional Parameters Use Pipe Notation

```python
# WRONG - Nested object ignored, defaults used
inputs = 
… 25953 more characters
````

</details>

<details><summary>lessons_search</summary>

```text
{
 "query": "sample sheet metadata reconciliation accession condition replicate row order paired FASTQ sample_sheet:paired Galaxy"
}
```

```text
Lessons are off on this install. /lessons on turns them on. Nothing recorded is searchable until the user does; carry on and verify the result the usual way.
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api,STATE
import json
s=json.loads(STATE.read_text()); h=s['history']; source=api(f'/api/histories/{h}/contents?details=all'); print('existing sheets',[(d['id'],d.get('deleted')) for d in source if d['name']=='Fly design']); ds={d['id']:d for d in source}
for f in s['files']:
 d=ds[f['attempts'][-1]['dataset']]; assert d['state']=='ok' and not d['deleted'] and d['name']==f['name'] and d['extension']==f['ext'] and d['file_size']>0
 assert any(x['source_uri']==f['url'] for x in d['sources']); assert d['peek']
 if 'archive' in f:
  assert d['file_size']==f['archive'] and any(x['hash_function']=='MD5' and x['hash_value']==f['md5'] for x in d['hashes']) and d['peek'].startswith('@'+f['name'].split('_')[0]); print(f['name'],d['id'],d['file_size'],len(f['attempts']))
 else: assert 'Seqname' in d['peek']; print(f['name'],d['id'],d['file_size'])
 assert all(ds[a['dataset']]['deleted'] for a in f['attempts'][:-1])
PY
```

```text
existing sheets []
fly.gtf b3df5a88292f1889 90825251
SRR25242300_1.fastq.gz f5362eba13a0b978 19663297 1
SRR25242300_2.fastq.gz 89b4991f14ea12e6 19794592 1
SRR25242301_1.fastq.gz 2c706ad834615d5f 25404929 1
SRR25242301_2.fastq.gz c9a6af8abc1e49e6 25572400 1
SRR25242302_1.fastq.gz 5b2ec1228287bd02 24912288 1
SRR25242302_2.fastq.gz 3935c41056bd1376 25069232 2
SRR25242303_1.fastq.gz a8a496816dfc47be 22548816 1
SRR25242303_2.fastq.gz 01b81da8012229be 22676911 1
SRR25242304_1.fastq.gz 2fd7cf1e169dfbb9 19148893 2
SRR25242304_2.fastq.gz c417ac7148d75574 19273582 1
SRR25242305_1.fastq.gz 06094ce7fb59af39 25713977 1
SRR25242305_2.fastq.gz e3c02a7ba0f355f6 25853310 1
SRR25242306_1.fastq.gz 63a0334cc870e99f 27163776 1
SRR25242306_2.fastq.gz 031cb44c4e9fbca0 27311672 1
SRR25242307_1.fastq.gz f8a4304efa605967 24595528 1
SRR25242307_2.fastq.gz 9837191abbbe9023 24765206 1

```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api,STATE
import json
from pathlib import Path
s=json.loads(STATE.read_text()); h=s['history']; src=api(f'/api/histories/{h}/contents?details=all'); assert not any(d['name']=='Fly design' and not d['deleted'] for d in src); ds={d['name']:d for d in src if not d['deleted'] and d.get('state')=='ok'}
w=json.loads(Path('/work/rnaseq-pe-de.ga').read_text()); config=json.loads(w['steps']['0']['tool_state']); cols=config['column_definitions']; assert [c['name'] for c in cols]==['Condition','Replicate','Batch_1','Batch_2','Batch_3']
rows={}; elements=[]
for idx,(strain,condition,rep) in enumerate([(22325,'control',1),(22325,'copper',1),(22318,'control',2),(22318,'copper',2),(22273,'control',3),(22273,'copper',3),(22255,'control',4),(22255,'copper',4)]):
 r=f'SRR{25242300+idx}'; rows[r]=[condition,rep,f'S{strain}','','']; mates=[]
 for m,kind in [(1,'forward'),(2,'reverse')]:
  f=f'{r}_{m}.fastq.gz'; d=ds[f]; exp=next(x for x in s['files'] if x['name']==f); assert d['extension']=='fastqsanger.gz' and d['file_size']==exp['archive'] and d['id']==exp['attempts'][-1]['dataset']; mates.append(dict(src='hda',id=d['id'],name=kind))
 elements.append(dict(src='new_collection',collection_type='paired',name=r,element_identifiers=mates))
payload=dict(history_id=h,name='Fly design',collection_type=config['collection_type'],column_definitions=cols,rows=rows,element_identifiers=elements,copy_elements=False,hide_source_items=False)
Path('/work/.loom/fly_design_payload.json').write_text(json.dumps(payload,indent=2)+'\n'); j=api('/api/dataset_collections','POST',data=payload); print({k:v for k,v in j.items() if k!='elements'})
PY
```

```text
{'model_class': 'HistoryDatasetCollectionAssociation', 'id': '34615e1fde291e33', 'name': 'Fly design', 'history_id': '7482ddbd70abde1c', 'hid': 20, 'deleted': False, 'visible': True, 'type_id': None, 'type': 'collection', 'create_time': '2026-12-29T05:45:45.387656', 'update_time': '2026-12-29T05:45:45.387662', 'url': '/api/histories/7482ddbd70abde1c/contents/dataset_collections/34615e1fde291e33', 'tags': [], 'history_content_type': 'dataset_collection', 'collection_type': 'sample_sheet:paired', 'populated_state': 'ok', 'populated_state_message': None, 'element_count': 8, 'elements_datatypes': ['fastqsanger.gz'], 'elements_states': {'ok': 16}, 'elements_deleted': 0, 'job_source_id': None, 'job_source_type': None, 'job_state_summary': {'all_jobs': 0, 'new': 0, 'waiting': 0, 'running': 0, 'error': 0, 'paused': 0, 'skipped': 0, 'deleted_new': 0, 'resubmitted': 0, 'queued': 0, 'ok': 0, 'failed': 0, 'deleted': 0, 'upload': 0}, 'contents_url': '/api/dataset_collections/34615e1fde291e33/contents/c2d2ddc105c065d6', 'collection_id': 'c2d2ddc105c065d6', 'store_times_summary': None, 'populated': True, 'implicit_collection_jobs_id': None, 'column_definitions': [{'name': 'Condition', 'description': 'Primary experimental condition (e.g. control, treated)', 'type': 'string', 'optional': False, 'default_value': ''}, {'name': 'Replicate', 'description': 'Biological replicate number', 'type': 'int', 'optional': True, 'default_value': None}, {'name': 'Batch_1', 'description': 'Optional blocking 
… 333 more characters
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
j=api('/api/dataset_collections/34615e1fde291e33'); print(list(j)); print(str(j.get('elements',[None])[0])[:3500]); print('rows',j.get('rows')); print('attrs',str(api('/api/dataset_collections/34615e1fde291e33/attributes'))[:2000])
PY
```

```text
['model_class', 'id', 'name', 'history_id', 'hid', 'deleted', 'visible', 'type_id', 'type', 'create_time', 'update_time', 'url', 'tags', 'history_content_type', 'collection_type', 'populated_state', 'populated_state_message', 'element_count', 'elements_datatypes', 'elements_states', 'elements_deleted', 'job_source_id', 'job_source_type', 'job_state_summary', 'contents_url', 'collection_id', 'store_times_summary', 'populated', 'elements', 'implicit_collection_jobs_id', 'column_definitions']
{'model_class': 'DatasetCollectionElement', 'id': 'ec41c80e453410a9', 'element_index': 0, 'element_identifier': 'SRR25242300', 'element_type': 'dataset_collection', 'object': {'model_class': 'DatasetCollection', 'id': '0f5480c868d70bdb', 'collection_type': 'paired', 'populated': True, 'element_count': 2, 'contents_url': None, 'elements': [{'model_class': 'DatasetCollectionElement', 'id': '07b83836a8337f62', 'element_index': 0, 'element_identifier': 'forward', 'element_type': 'hda', 'object': {'model_class': 'HistoryDatasetAssociation', 'id': 'f5362eba13a0b978', 'state': 'ok', 'hda_ldda': 'hda', 'history_id': '7482ddbd70abde1c', 'tags': [], 'copied_from_ldda_id': None, 'accessible': None, 'purged': False, 'uuid': '22f5eee4-1a2c-43dd-a01c-60301edb0526', 'hid': 2, 'file_ext': 'fastqsanger.gz', 'peek': '@SRR25242300.1 NB551321:139:HMCLHAFXY:1:11101:5158:1067/1\nCCTCGCATCCTGACTGGCAATAAGTGTGGTCGAGGCCA\n+\n??????????????????????????????????????\n@SRR25242300.2 NB551321:139:HMCLHAFXY:1:11101:10068:
… 2072 more characters
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
from pathlib import Path
import json
p=json.loads(Path('/work/.loom/fly_design_payload.json').read_text()); j=api('/api/dataset_collections/34615e1fde291e33'); assert j['name']==p['name'] and j['history_id']==p['history_id'] and j['collection_type']==p['collection_type'] and j['column_definitions']==p['column_definitions']; assert j['populated_state']=='ok' and j['element_count']==len(j['elements'])==8 and j['elements_states']=={'ok':16} and j['elements_deleted']==0 and j['visible'] and not j['deleted']; assert [e['element_identifier'] for e in j['elements']]==list(p['rows']); seen=set()
for got,want in zip(j['elements'],p['element_identifiers'],strict=True):
 run=got['element_identifier']; assert got['columns']==p['rows'][run] and type(got['columns'][1]) is int and got['columns'][3:]==['','']; pair=got['object']; assert pair['collection_type']=='paired' and pair['element_count']==2 and pair['populated']
 out=[]
 for e,m,n in zip(pair['elements'],want['element_identifiers'],[1,2],strict=True):
  d=e['object']; assert e['element_identifier']==m['name'] and e['element_type']=='hda' and d['id']==m['id'] and d['name']==f'{run}_{n}.fastq.gz' and d['state']=='ok' and d['visible'] and not d['deleted'] and d['file_ext']=='fastqsanger.gz'; seen.add(d['id']); out.append(d['name'])
 print('| '+' | '.join(map(str,[run,*out,*got['columns'][:3]]))+' |')
assert len(seen)==16
PY
```

```text
| SRR25242300 | SRR25242300_1.fastq.gz | SRR25242300_2.fastq.gz | control | 1 | S22325 |
| SRR25242301 | SRR25242301_1.fastq.gz | SRR25242301_2.fastq.gz | copper | 1 | S22325 |
| SRR25242302 | SRR25242302_1.fastq.gz | SRR25242302_2.fastq.gz | control | 2 | S22318 |
| SRR25242303 | SRR25242303_1.fastq.gz | SRR25242303_2.fastq.gz | copper | 2 | S22318 |
| SRR25242304 | SRR25242304_1.fastq.gz | SRR25242304_2.fastq.gz | control | 3 | S22273 |
| SRR25242305 | SRR25242305_1.fastq.gz | SRR25242305_2.fastq.gz | copper | 3 | S22273 |
| SRR25242306 | SRR25242306_1.fastq.gz | SRR25242306_2.fastq.gz | control | 4 | S22255 |
| SRR25242307 | SRR25242307_1.fastq.gz | SRR25242307_2.fastq.gz | copper | 4 | S22255 |

```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "| [SRR25242302_2 initial](http://127.0.0.1:8262/datasets/6bd0a9f7f07e9749) | [SRR25242302_2 replacement](http://127.0.0.1:8262/datasets/3935c41056bd1376) | [Retry fetch](http://127.0.0.1:8262/jobs/1b4c4c0849ba6681/view) | Running (attempt 2) |\n| [SRR25242304_1 initial](http://127.0.0.1:8262/datasets/0d25f443963ce8e7) | [SRR25242304_1 replacement](http://127.0.0.1:8262/datasets/2fd7cf1e169dfbb9) | [Retry fetch](http://127.0.0.1:8262/jobs/df07eeb1e333630f/view) | Running (attempt 2) |",
   "newText": "| [SRR25242302_2 initial](http://127.0.0.1:8262/datasets/6bd0a9f7f07e9749) | [SRR25242302_2 replacement](http://127.0.0.1:8262/datasets/3935c41056bd1376) | [Retry fetch](http://127.0.0.1:8262/jobs/1b4c4c0849ba6681/view) | `ok`, 25,069,232 bytes (attempt 2) |\n| [SRR25242304_1 initial](http://127.0.0.1:8262/datasets/0d25f443963ce8e7) | [SRR25242304_1 replacement](http://127.0.0.1:8262/datasets/2fd7cf1e169dfbb9) | [Retry fetch](http://127.0.0.1:8262/jobs/df07eeb1e333630f/view) | `ok`, 19,148,893 bytes (attempt 2) |\n\nFinal import verification: all 16 current FASTQs are `ok`, with sizes matching the ENA manifest exactly (379,468,409 bytes total), matching source URLs and MD5 metadata, and expected read previews. The two replacements took two imports each; all other files took one. The failed originals remain soft-deleted.\n\n### Fly design sample sheet\n\nCreated [Fly design](http://127.0.0.1:8262/collection/34615e1fde291e33/sheet) in [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c) using `POST /api/dataset_collections` from the shell. The request is retained in `.loom/fly_design_payload.json`. It references the existing verified FASTQs without copying or hiding them and takes all five column definitions directly from the pinned workflow's first input.\n\nRead back using `GET /api/dataset_collections/34615e1fde291e33`: collection type `sample_sheet:paired`, populated `ok`, eight rows, and 16 distinct visible, non-deleted FASTQs in state `ok`. The readback matched all expected dataset IDs, mate roles, file names, column definitions and row values. `Batch_2` and `Batch_3` are empty on every row.\n\n| Run | Forward | Reverse | Condition | Replicate | Batch_1 |\n|---|---|---|---|---:|---|\n| SRR25242300 | SRR25242300_1.fastq.gz | SRR25242300_2.fastq.gz | control | 1 | S22325 |\n| SRR25242301 | SRR25242301_1.fastq.gz | SRR25242301_2.fastq.gz | copper | 1 | S22325 |\n| SRR25242302 | SRR25242302_1.fastq.gz | SRR25242302_2.fastq.gz | control | 2 | S22318 |\n| SRR25242303 | SRR25242303_1.fastq.gz | SRR25242303_2.fastq.gz | copper | 2 | S22318 |\n| SRR25242304 | SRR25242304_1.fastq.gz | SRR25242304_2.fastq.gz | control | 3 | S22273 |\n| SRR25242305 | SRR25242305_1.fastq.gz | SRR25242305_2.fastq.gz | copper | 3 | S22273 |\n| SRR25242306 | SRR25242306_1.fastq.gz | SRR25242306_2.fastq.gz | control | 4 | S22255 |\n| SRR25242307 | SRR25242307_1.fastq.gz | SRR25242307_2.fastq.gz | copper | 4 | S22255 |"
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json,re
from pathlib import Path
p=json.loads(Path('/work/.loom/fly_design_payload.json').read_text()); s=Path('/work/notebook.md').read_text().split('### Fly design sample sheet',1)[1].split('| Initial dataset',1)[0]; assert '34615e1fde291e33' in s and len(re.findall(r'^\| SRR\d+ \|',s,re.M))==8; assert all(f'| {r} | {r}_1.fastq.gz | {r}_2.fastq.gz | {v[0]} | {v[1]} | {v[2]} |' in s for r,v in p['rows'].items()); print('Notebook and payload match for all eight rows.')
PY
```

```text
Notebook and payload match for all eight rows.

```

</details>

**Orbit**

Created [Fly design](http://127.0.0.1:8262/collection/34615e1fde291e33/sheet) in [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c) as a `sample_sheet:paired` collection. I read it back from Galaxy and verified all eight rows, all 16 FASTQs, and all five workflow column definitions. `Batch_2` and `Batch_3` are blank in every row.

| Run | Forward file | Reverse file | Condition | Replicate | Batch_1 |
|---|---|---|---|---:|---|
| SRR25242300 | SRR25242300_1.fastq.gz | SRR25242300_2.fastq.gz | control | 1 | S22325 |
| SRR25242301 | SRR25242301_1.fastq.gz | SRR25242301_2.fastq.gz | copper | 1 | S22325 |
| SRR25242302 | SRR25242302_1.fastq.gz | SRR25242302_2.fastq.gz | control | 2 | S22318 |
| SRR25242303 | SRR25242303_1.fastq.gz | SRR25242303_2.fastq.gz | copper | 2 | S22318 |
| SRR25242304 | SRR25242304_1.fastq.gz | SRR25242304_2.fastq.gz | control | 3 | S22273 |
| SRR25242305 | SRR25242305_1.fastq.gz | SRR25242305_2.fastq.gz | copper | 3 | S22273 |
| SRR25242306 | SRR25242306_1.fastq.gz | SRR25242306_2.fastq.gz | control | 4 | S22255 |
| SRR25242307 | SRR25242307_1.fastq.gz | SRR25242307_2.fastq.gz | copper | 4 | S22255 |

Both retried imports passed. The Galaxy byte counts match the ENA manifest for every FASTQ. [SRR25242302_2.fastq.gz](http://127.0.0.1:8262/datasets/3935c41056bd1376) and [SRR25242304_1.fastq.gz](http://127.0.0.1:8262/datasets/2fd7cf1e169dfbb9) took two attempts each; the other 14 took one. The decompressed [fly.gtf](http://127.0.0.1:8262/datasets/b3df5a88292f1889) is **90,825,251 bytes**.

## run

**Learner**

I have compared the sheet with my table. Import the workflow from rnaseq-pe-de.ga and run it in the same history with these settings. Leave the others empty.

- Sample sheet of paired-end reads: Fly design
- GTF file of annotation: fly.gtf
- Reference genome: GCF_000001215.4
- Strandedness: stranded - reverse
- DESeq2 design formula: ~ Batch_1 + Condition
- Reference level: control
- Adjusted p-value threshold: 0.05
- log2 fold change threshold: 1
- Use featureCounts for generating count tables: true
- Generate additional QC reports: false
- Compute StringTie FPKM: false
- Compute Cufflinks FPKM: false

When all jobs have finished, also those of the workflows inside it, tell me how many there were, how many of them Galaxy skipped, and whether any failed. Don't tell me anything about the libraries or the genes yet. I want to check the libraries first.

<details><summary>bash (failed)</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
p=api('/openapi.json'); print(p['paths']['/api/workflows']['post']['requestBody']); print(p['components']['schemas'].get('WorkflowCreatePayload',{}).get('properties',{}).keys()); print([(x.get('id'),x.get('name')) for x in api('/api/workflows') if x.get('name')=='RNA-Seq Analysis: Paired-End Reads to Differential Expression'])
PY
```

```text
Traceback (most recent call last):
  File "<stdin>", line 2, in <module>
KeyError: 'post'


Command exited with code 1
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
j=api('/openapi.json'); print([(p,list(v)) for p,v in j['paths'].items() if p.startswith('/api/workflows') and ('post' in v or p.endswith('workflows'))]); print([(x.get('id'),x.get('name')) for x in api('/api/workflows') if x.get('name')=='RNA-Seq Analysis: Paired-End Reads to Differential Expression'])
PY
```

```text
[('/api/workflows/{workflow_id}/tags/{tag_name}', ['get', 'post', 'put', 'delete']), ('/api/workflows', ['get']), ('/api/workflows/{workflow_id}/undelete', ['post']), ('/api/workflows/extract', ['post']), ('/api/workflows/{workflow_id}/usage', ['post', 'get']), ('/api/workflows/{workflow_id}/invocations', ['post', 'get'])]
[]

```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
import json
from pathlib import Path
w=json.loads(Path('/work/rnaseq-pe-de.ga').read_text()); r=api('/api/workflows','POST',data={'workflow':w}); print({k:v for k,v in r.items() if k in ('id','name','url','message')})
PY
```

```text
{'id': '4bb1151fad3c04e8', 'name': 'RNA-Seq Analysis: Paired-End Reads to Differential Expression', 'url': '/api/workflows/4bb1151fad3c04e8'}

```

</details>

<details><summary>get_workflow_input_template</summary>

```text
{
 "workflow_id": "4bb1151fad3c04e8",
 "history_id": "7482ddbd70abde1c"
}
```

```text
{"data":{"inputs_template":{"0":{"src":"hdca","id":"<collection_id>"},"1":{"src":"hda","id":"<dataset_id>"},"2":"<value>","3":"<value>","4":"<value>","5":"<value>","6":"<value>","7":"<value>","8":"<value>","9":"<value>","10":"<value>","11":"<value>","12":"<value>","13":"<value>","14":"<value>","15":"<value>","16":{"src":"hda","id":"<dataset_id>"}},"slots":[{"step_index":0,"step_uuid":null,"label":"Sample sheet of paired-end reads","input_type":"data_collection","src":"hdca","accepted_formats":["fastqsanger","fastqsanger.gz"],"collection_type":"sample_sheet:paired","parameter_type":null,"optional":false},{"step_index":1,"step_uuid":null,"label":"GTF file of annotation","input_type":"data","src":"hda","accepted_formats":["data"],"collection_type":null,"parameter_type":null,"optional":false},{"step_index":2,"step_uuid":null,"label":"Reference genome","input_type":"parameter","src":null,"accepted_formats":[],"collection_type":null,"parameter_type":null,"optional":false,"options":[{"label":"Drosophila melanogaster (GCF_000001215.4_Release_6_plus_ISO1_MT)","value":"GCF_000001215.4"},{"label":"Yeast (Saccharomyces cerevisiae): sacCer3","value":"sacCer3"}],"option_count":2},{"step_index":3,"step_uuid":null,"label":"Strandedness","input_type":"parameter","src":null,"accepted_formats":[],"collection_type":null,"parameter_type":null,"optional":false,"options":[{"label":"stranded - forward","value":"stranded - forward"},{"label":"stranded - reverse","value":"stranded - reverse"},{"label"
… 3879 more characters
```

</details>

<details><summary>get_history_contents</summary>

```text
{
 "history_id": "7482ddbd70abde1c",
 "limit": 25,
 "order": "hid-dsc"
}
```

```text
{"data":{"history_id":"7482ddbd70abde1c","contents":[{"model_class":"HistoryDatasetCollectionAssociation","id":"34615e1fde291e33","name":"Fly design","history_id":"7482ddbd70abde1c","hid":20,"deleted":false,"visible":true,"type":"collection","create_time":"2026-12-29T05:45:45.387656","update_time":"2026-12-29T05:45:45.387662","url":"/api/histories/7482ddbd70abde1c/contents/dataset_collections/34615e1fde291e33","tags":[],"history_content_type":"dataset_collection","collection_type":"sample_sheet:paired","populated_state":"ok","populated_state_message":null,"element_count":8,"elements_datatypes":["fastqsanger.gz"],"elements_states":{"ok":16},"elements_deleted":0,"job_source_id":null,"job_source_type":null,"job_state_summary":{"all_jobs":0,"new":0,"waiting":0,"running":0,"error":0,"paused":0,"skipped":0,"resubmitted":0,"queued":0,"ok":0,"failed":0,"deleted":0,"upload":0},"contents_url":"/api/dataset_collections/34615e1fde291e33/contents/c2d2ddc105c065d6","collection_id":"c2d2ddc105c065d6","populated":true,"column_definitions":[{"name":"Condition","description":"Primary experimental condition (e.g. control, treated)","type":"string","optional":false,"default_value":""},{"name":"Replicate","description":"Biological replicate number","type":"int","optional":true,"default_value":null},{"name":"Batch_1","description":"Optional blocking factor, e.g. sequencing batch","type":"string","optional":true,"default_value":""},{"name":"Batch_2","description":"Optional blocking factor","type":"
… 9484 more characters
```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "| Initial dataset | Fetch job |",
   "newText": "### Run the pinned RNA-seq workflow {#fly-heads-rnaseq-run}\n\nImported the pinned local `.ga` as the [paired-end RNA-seq workflow](http://127.0.0.1:8262/published/workflow?id=4bb1151fad3c04e8). Its run template resolved all 17 inputs and offers the requested reference genome and strandedness. Verified [Fly design](http://127.0.0.1:8262/collection/34615e1fde291e33/sheet) and [fly.gtf](http://127.0.0.1:8262/datasets/b3df5a88292f1889) in [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c). Verification after execution: confirm terminal state of the root and every nested invocation, count distinct jobs by terminal state (including skipped jobs), and check output metadata without reporting library or gene findings.\n\n### Initial fetch job links\n\n| Initial dataset | Fetch job |"
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>loom_propose</summary>

```text
{
 "step_anchor": "fly-heads-rnaseq-run",
 "label": "Run pinned paired-end RNA-seq workflow",
 "target": {
  "kind": "workflow",
  "id": "4bb1151fad3c04e8"
 },
 "history_id": "7482ddbd70abde1c",
 "inputs": [
  {
   "slot": "0",
   "src": "hdca",
   "id": "34615e1fde291e33"
  },
  {
   "slot": "1",
   "src": "hda",
   "id": "b3df5a88292f1889"
  }
 ],
 "overrides": [
  {
   "param": "2",
   "value": "GCF_000001215.4",
   "rationale": "Use the requested assembly matching the annotation."
  },
  {
   "param": "3",
   "value": "stranded - reverse",
   "rationale": "Use the requested reverse-strand counting convention."
  },
  {
   "param": "4",
   "value": "~ Batch_1 + Condition",
   "rationale": "Use the requested model, adjusting for Batch_1 and testing Condition."
  },
  {
   "param": "5",
   "value": "control",
   "rationale": "Use the requested baseline."
  },
  {
   "param": "8",
   "value": 0.05,
   "rationale": "Use the requested adjusted p-value cutoff."
  },
  {
   "param": "9",
   "value": 1,
   "rationale": "Use the requested log2 fold-change cutoff."
  },
  {
   "param": "12",
   "value": true,
   "rationale": "Use featureCounts as requested."
  },
  {
   "param": "13",
   "value": false,
   "rationale": "Do not generate additional QC reports, as requested."
  },
  {
   "param": "14",
   "value": false,
   "rationale": "Do not compute StringTie FPKM, as requested."
  },
  {
   "param": "15",
   "value": false,
   "rationale": "Do not compute Cufflinks FPKM, as requested."
  }
 ]
}
```

```text
Proposed prop-ysx0vf. Show the user this table and ask them to type /approve prop-ysx0vf (or say what to change). Do not submit this run until they have approved it.

| | |
|---|---|
| Proposal | prop-ysx0vf |
| Label | Run pinned paired-end RNA-seq workflow |
| Step | fly-heads-rnaseq-run |
| workflow | 4bb1151fad3c04e8 @ 0 (resolved) |
| History | 7482ddbd70abde1c |
| input 0 | hdca 34615e1fde291e33 |
| input 1 | hda b3df5a88292f1889 |
| param 2 | "GCF_000001215.4" -- Use the requested assembly matching the annotation. |
| param 3 | "stranded - reverse" -- Use the requested reverse-strand counting convention. |
| param 4 | "~ Batch_1 + Condition" -- Use the requested model, adjusting for Batch_1 and testing Condition. |
| param 5 | "control" -- Use the requested baseline. |
| param 8 | 0.05 -- Use the requested adjusted p-value cutoff. |
| param 9 | 1 -- Use the requested log2 fold-change cutoff. |
| param 12 | true -- Use featureCounts as requested. |
| param 13 | false -- Do not generate additional QC reports, as requested. |
| param 14 | false -- Do not compute StringTie FPKM, as requested. |
| param 15 | false -- Do not compute Cufflinks FPKM, as requested. |
| Done when | manual (you check the result) |
```

</details>

**Orbit**

I’ll import the pinned workflow and check that Galaxy resolves its nested workflows and inputs before submitting the run.

I imported the [pinned RNA-seq workflow](http://127.0.0.1:8262/published/workflow?id=4bb1151fad3c04e8) and validated the proposed inputs. It hasn’t been submitted yet.

| Setting | Proposed value |
|---|---|
| History | [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c) |
| Sample sheet | [Fly design](http://127.0.0.1:8262/collection/34615e1fde291e33/sheet) |
| Annotation | [fly.gtf](http://127.0.0.1:8262/datasets/b3df5a88292f1889) |
| Reference genome | `GCF_000001215.4` |
| Strandedness | `stranded - reverse` |
| DESeq2 design formula | `~ Batch_1 + Condition` |
| Reference level | `control` |
| Adjusted p-value threshold | `0.05` |
| log2 fold change threshold | `1` |
| Use featureCounts | `true` |
| Generate additional QC reports | `false` |
| Compute StringTie FPKM | `false` |
| Compute Cufflinks FPKM | `false` |
| All other inputs | Left empty |

Type `/approve prop-ysx0vf` to submit. Once the workflow and its nested workflows finish, I’ll report only the total job count, the number skipped, and whether any failed.

**Learner**

/approve prop-ysx0vf --yes

[Orbit approval] The user approved prop-ysx0vf. Submit exactly that run now with the Galaxy tools, then record it with galaxy_job_record (or galaxy_invocation_record for a workflow), passing proposalId: "prop-ysx0vf".

<details><summary>invoke_workflow</summary>

```text
{
 "workflow_id": "4bb1151fad3c04e8",
 "history_id": "7482ddbd70abde1c",
 "inputs_by": "step_index|step_uuid",
 "inputs": {
  "0": {
   "src": "hdca",
   "id": "34615e1fde291e33"
  },
  "1": {
   "src": "hda",
   "id": "b3df5a88292f1889"
  },
  "2": "GCF_000001215.4",
  "3": "stranded - reverse",
  "4": "~ Batch_1 + Condition",
  "5": "control",
  "8": 0.05,
  "9": 1,
  "12": true,
  "13": false,
  "14": false,
  "15": false
 }
}
```

```text
{"data":{"model_class":"WorkflowInvocation","id":"c3e9d2fcd0cc3be9","create_time":"2026-12-29T05:47:57.542127","update_time":"2026-12-29T05:47:57.542133","workflow_id":"706b1831c67d3e90","history_id":"7482ddbd70abde1c","uuid":"66453c08-034b-11f2-80c2-3f190f90590f","state":"new","landing_uuid":null,"on_complete":null},"success":true,"message":"Invoked workflow '4bb1151fad3c04e8'","count":null,"pagination":null}
```

</details>

<details><summary>galaxy_invocation_record</summary>

```text
{
 "invocationId": "c3e9d2fcd0cc3be9",
 "notebookAnchor": "fly-heads-rnaseq-run",
 "label": "Pinned paired-end RNA-seq workflow",
 "proposalId": "prop-ysx0vf"
}
```

```text
{
  "success": true,
  "invocationId": "c3e9d2fcd0cc3be9",
  "notebookAnchor": "fly-heads-rnaseq-run",
  "label": "Pinned paired-end RNA-seq workflow",
  "status": "in_progress",
  "annotated": true,
  "serverVerified": true,
  "proposal": {
    "bound": true,
    "attemptId": "01MB05EEV5B84YNE98C1XBYHHW"
  },
  "message": "Bound invocation c3e9d2fcd0cc3be9 (Pinned paired-end RNA-seq workflow) at fly-heads-rnaseq-run. Orbit had already recorded the run; this named the step it belongs to."
}
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
j=api('/api/invocations/c3e9d2fcd0cc3be9'); print(j['state']); print([p for p in api('/openapi.json')['paths'] if p.startswith('/api/invocations')])
PY
```

```text
new
['/api/invocations/from_store', '/api/invocations', '/api/invocations/{invocation_id}/prepare_store_download', '/api/invocations/{invocation_id}/write_store', '/api/invocations/{invocation_id}/error', '/api/invocations/{invocation_id}', '/api/invocations/{invocation_id}/request', '/api/invocations/{invocation_id}/report', '/api/invocations/{invocation_id}/report.pdf', '/api/invocations/{invocation_id}/report/prepare_pdf_download', '/api/invocations/steps/{step_id}', '/api/invocations/{invocation_id}/steps/{step_id}', '/api/invocations/{invocation_id}/step_jobs_summary', '/api/invocations/{invocation_id}/jobs_summary', '/api/invocations/{invocation_id}/metrics', '/api/invocations/{invocation_id}/completion']

```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "### Initial fetch job links",
   "newText": "Submitted the approved [RNA-seq invocation](http://127.0.0.1:8262/workflows/invocations/c3e9d2fcd0cc3be9) in [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c), with the proposal inputs unchanged and all other inputs omitted. Galaxy reported `new`; awaiting terminal states and job totals, including nested workflows.\n\n### Initial fetch job links"
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>bash</summary>

```text
grep -F 'Submitted the approved [RNA-seq invocation]' /work/notebook.md | wc -l
```

```text
1

```

</details>

**Orbit**

The approved [RNA-seq run](http://127.0.0.1:8262/workflows/invocations/c3e9d2fcd0cc3be9) was submitted in [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c). It hasn’t finished yet. Once the main workflow and all nested workflows finish, I’ll report the total job count, how many Galaxy skipped, and whether any failed.

**Learner**

Galaxy has finished. Go on with what I asked you.

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
id='c3e9d2fcd0cc3be9'; p='/api/invocations/'+id
for suffix in ('','/step_jobs_summary','/jobs_summary','/completion'):
 j=api(p+suffix); print(suffix, ([(k, j.get(k)) for k in ['state','id','history_id']]+[('sub',[(s.get('order_index'),s.get('subworkflow_invocation_id'),s.get('job_id')) for s in j.get('steps',[]) if s.get('subworkflow_invocation_id') or s.get('job_id')])] if not suffix else str(j)[:8500]))
PY
```

```text
 [('state', 'completed'), ('id', 'c3e9d2fcd0cc3be9'), ('history_id', '7482ddbd70abde1c'), ('sub', [(17, None, '18be986aea12debc'), (18, None, '9e025c19d32f9ff9'), (19, None, '7bbf39646b18b775'), (20, None, '638873169877a72a'), (21, None, '584b2cfc84bc3218'), (22, 'e7f066f921704b1a', None), (23, None, '83eb532f33e86dff'), (24, None, 'ce1df060b904235d'), (25, '9f19cc88fd0e6023', None)])]
/step_jobs_summary [{'id': '18be986aea12debc', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '9e025c19d32f9ff9', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '7bbf39646b18b775', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '638873169877a72a', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '584b2cfc84bc3218', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '581ea64b9c9fffce', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '9475338bdf892666', 'states': {'ok': 8}, 'populated_state': 'ok', 'model': 'ImplicitCollectionJobs'}, {'id': '7947047c53942f61', 'states': {'ok': 8}, 'populated_state': 'ok', 'model': 'ImplicitCollectionJobs'}, {'id': '79f623a7ac356a6c', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': '54f2c09015ea330c', 'states': {'skipped': 8}, 'populated_state': 'ok', 'model': 'ImplicitCollectionJobs'}, {'id': '1f08736ce64715ba', 'states': {'ok': 1}, 'populated_state': 'ok', 'model': 'Job'}, {'id': 'e6b46a8e2d69cff7', 'states': {'
… 5260 more characters
```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
from collections import Counter
root='c3e9d2fcd0cc3be9'; seen=set(); out={}
def walk(i):
 assert i not in seen; seen.add(i); p='/api/invocations/'+i; j=api(p); s=api(p+'/jobs_summary'); assert j['state']=='completed' and s['populated_state']=='ok'; print(i,j['state'],s['states']);
 for k,v in j.get('outputs',{}).items(): out[v['id']]='dataset'
 for k,v in j.get('output_collections',{}).items(): out[v['id']]='collection'
 for t in j['steps']:
  if t.get('subworkflow_invocation_id'): walk(t['subworkflow_invocation_id'])
walk(root); assert len(seen)==7
p='/api/invocations/'+root; rows=api(p+'/step_jobs_summary'); assert len({(t['model'],t['id']) for t in rows})==len(rows); count=Counter();
for t in rows: assert t['populated_state']=='ok'; count.update(t['states'])
assert dict(count)==api(p+'/jobs_summary')['states']==api(p+'/completion')['job_state_summary']; print('TOTAL',sum(count.values()),dict(count))
h=api('/api/histories/7482ddbd70abde1c/contents?details=all'); ds={d['id']:d for d in h}; c=Counter()
for i,kind in out.items():
 d=ds[i]; state=d.get('state') if kind=='dataset' else d.get('populated_state'); c[(kind,state)]+=1
 if state=='ok': assert not d['deleted']; assert d.get('file_size',0)>0 if kind=='dataset' else d.get('element_count',0)>0
print('output metadata',dict(c)); assert sum(v for (k,s),v in c.items() if s=='ok')>0
PY
```

```text
c3e9d2fcd0cc3be9 completed {'ok': 138, 'skipped': 74}
e7f066f921704b1a completed {'ok': 114, 'skipped': 74}
057bd1b68b1e1ad6 completed {'ok': 40}
eccd7c6709d46b42 completed {'ok': 24}
d3153f6252de8ec9 completed {'skipped': 57}
a58d791c723ebe1d completed {'ok': 17}
9f19cc88fd0e6023 completed {'ok': 17}
TOTAL 212 {'ok': 138, 'skipped': 74}
output metadata {('dataset', 'ok'): 10, ('collection', 'ok'): 12}

```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "Galaxy reported `new`; awaiting terminal states and job totals, including nested workflows.",
   "newText": "Galaxy initially reported `new`. Final verification: the root and all six nested invocations returned `completed`. The root `/jobs_summary` and `/completion` agreed with the sum over distinct entries in `/step_jobs_summary`: **212 total jobs, 138 succeeded, 74 skipped, 0 failed**. Fetch jobs are excluded. Output metadata checks found 10 nonempty datasets and 12 populated collections in state `ok`, with none deleted. No library or gene findings were reviewed for this report."
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>bash</summary>

```text
grep -F '212 total jobs, 138 succeeded, 74 skipped, 0 failed' /work/notebook.md >/dev/null
```

```text
(no output)
```

</details>

**Orbit**

The [Galaxy workflow run](http://127.0.0.1:8262/workflows/invocations/c3e9d2fcd0cc3be9) and all six nested workflows finished. Of **212 total jobs**, **138 succeeded**, **74 were skipped**, and **none failed**.

## quality

**Learner**

Show me two things from this run, with the values as they are in Galaxy:

1. The whole output `Sample sheet table`. This is the table that DESeq2 used.
2. From the output `MultiQC stats`, one row for each run with these columns: star-total_reads, star-uniquely_mapped_percent, featurecounts-Assigned.

Don't judge the libraries, don't calculate anything, and don't show me any gene yet. I want to look at them myself first.

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api
p='/api/invocations/c3e9d2fcd0cc3be9'; j=api(p); print(j['outputs']); print([(d['name'],d['id'],d.get('state'),d.get('extension'),d.get('file_size')) for d in api('/api/histories/7482ddbd70abde1c/contents?details=all') if d['name'] in ('Sample sheet table','MultiQC stats')])
PY
```

```text
{'DESeq2 Plots': {'id': '6253f7555310338b', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'DESeq2 Normalized Counts': {'id': 'fe9b01fe467cf7a8', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'Volcano Plot of DE genes': {'id': '434a84fc46a8bd3f', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'Annotated DESeq2 results table': {'id': '819c6e63da143511', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'Heatmap of Z-scores': {'id': '37f2664968933781', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'Significantly differentially expressed genes': {'id': '7a33b08600dffd8f', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'Heatmap of log transformed normalized counts': {'id': '88c2b32351c2d466', 'workflow_step_id': '14f54e02bf411daa', 'src': 'hda'}, 'Sample sheet table': {'id': '8e13ab9ce6270d52', 'workflow_step_id': 'ee5ed7c487fc9264', 'src': 'hda'}, 'MultiQC HTML report': {'id': '8b746f99c16898ee', 'workflow_step_id': '37d4c61166381d95', 'src': 'hda'}, 'MultiQC stats': {'id': 'f817d839acd9e8a4', 'workflow_step_id': '37d4c61166381d95', 'src': 'hda'}}
[('Sample sheet table', '8e13ab9ce6270d52', 'ok', 'tabular', 295), ('MultiQC stats', 'f817d839acd9e8a4', 'ok', 'tabular', 2093)]

```

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
import os,csv,io,re
from urllib.request import Request,urlopen
from fly_heads_fetch import BASE
def get(id):
 with urlopen(Request(f'{BASE}/api/datasets/{id}/display?raw=true',headers={'x-api-key':os.environ['GALAXY_API_KEY']}),timeout=15) as r:return r.read().decode()
a=get('8e13ab9ce6270d52'); b=get('f817d839acd9e8a4'); print('sample raw:',repr(a)); rows=list(csv.DictReader(io.StringIO(b),delimiter='\t')); print('columns',list(rows[0])); keys=['star-total_reads','star-uniquely_mapped_percent','featurecounts-Assigned']; print([(next(iter(r.values())),*[r[k] for k in keys]) for r in rows])
PY
```

```text
sample raw: 'sample\tCondition\tReplicate\tBatch_1\tBatch_2\tBatch_3\nSRR25242300\tcontrol\t1\tS22325\t\t\nSRR25242301\tcopper\t1\tS22325\t\t\nSRR25242302\tcontrol\t2\tS22318\t\t\nSRR25242303\tcopper\t2\tS22318\t\t\nSRR25242304\tcontrol\t3\tS22273\t\t\nSRR25242305\tcopper\t3\tS22273\t\t\nSRR25242306\tcontrol\t4\tS22255\t\t\nSRR25242307\tcopper\t4\tS22255\t\t\n'
columns ['Sample', 'featurecounts-Assigned', 'featurecounts-percent_assigned', 'star-total_reads', 'star-mapped', 'star-mapped_percent', 'star-uniquely_mapped', 'star-uniquely_mapped_percent', 'star-multimapped', 'fastp-after_filtering_q30_rate', 'fastp-after_filtering_q30_bases', 'fastp-filtering_result_passed_filter_reads', 'fastp-after_filtering_gc_content', 'fastp-pct_surviving_reads', 'fastp-pct_surviving_bases', 'fastp-pct_adapter', 'fastp-before_filtering_read1_mean_length', 'fastp-before_filtering_read2_mean_length']
[('SRR25242300', '0.830884', '95.43', '0.760309'), ('SRR25242301', '1.076945', '94.42', '0.9672259999999999'), ('SRR25242302', '1.059185', '93.44', '0.943642'), ('SRR25242303', '0.955506', '92.24', '0.837607'), ('SRR25242304', '0.812572', '95.0', '0.74141'), ('SRR25242305', '1.089492', '93.29', '0.9709909999999999'), ('SRR25242306', '1.1524079999999999', '95.65', '1.0591009999999998'), ('SRR25242307', '1.04596', '95.6', '0.959434')]

```

</details>

**Orbit**

### 1. [Sample sheet table](http://127.0.0.1:8262/datasets/8e13ab9ce6270d52)

| sample | Condition | Replicate | Batch_1 | Batch_2 | Batch_3 |
|---|---|---:|---|---|---|
| SRR25242300 | control | 1 | S22325 | | |
| SRR25242301 | copper | 1 | S22325 | | |
| SRR25242302 | control | 2 | S22318 | | |
| SRR25242303 | copper | 2 | S22318 | | |
| SRR25242304 | control | 3 | S22273 | | |
| SRR25242305 | copper | 3 | S22273 | | |
| SRR25242306 | control | 4 | S22255 | | |
| SRR25242307 | copper | 4 | S22255 | | |

### 2. [MultiQC stats](http://127.0.0.1:8262/datasets/f817d839acd9e8a4)

Values are shown as stored in Galaxy, without rounding or rescaling.

| Sample | star-total_reads | star-uniquely_mapped_percent | featurecounts-Assigned |
|---|---:|---:|---:|
| SRR25242300 | 0.830884 | 95.43 | 0.760309 |
| SRR25242301 | 1.076945 | 94.42 | 0.9672259999999999 |
| SRR25242302 | 1.059185 | 93.44 | 0.943642 |
| SRR25242303 | 0.955506 | 92.24 | 0.837607 |
| SRR25242304 | 0.812572 | 95.0 | 0.74141 |
| SRR25242305 | 1.089492 | 93.29 | 0.9709909999999999 |
| SRR25242306 | 1.1524079999999999 | 95.65 | 1.0591009999999998 |
| SRR25242307 | 1.04596 | 95.6 | 0.959434 |

## mtna

**Learner**

Show me two things about the gene MtnA from this run:

1. From the output `Annotated DESeq2 results table`: log2(FC), StdErr and P-adj.
2. From the output `DESeq2 Normalized Counts`: a table with two columns, the run and its count, in the order of the runs' numbers. Read the whole file, because its preview may not reach this gene.

Don't add the strains or the conditions to the table, don't compare the counts, and don't say what the numbers mean. I want to read them myself first.

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api,BASE
from urllib.request import Request,urlopen
import os,csv,io
outs=api('/api/invocations/c3e9d2fcd0cc3be9')['outputs']; h={d['id']:d for d in api('/api/histories/7482ddbd70abde1c/contents?details=all')}
def read(label):
 i=outs[label]['id']; d=h[i]; assert d['state']=='ok' and d['extension']=='tabular' and not d['deleted'];
 with urlopen(Request(f'{BASE}/api/datasets/{i}/display?raw=true',headers={'x-api-key':os.environ['GALAXY_API_KEY']}),timeout=15) as r: b=r.read()
 assert len(b)==d['file_size']; rows=list(csv.reader(io.StringIO(b.decode()),delimiter='\t')); print(label,i,'rows',len(rows),'header',rows[0]); return rows
rows=read('Annotated DESeq2 results table'); mt=[r for r in rows[1:] if 'MtnA' in r]; assert len(mt)==1; print(mt[0]); counts=read('DESeq2 Normalized Counts'); print('matching', [r for r in counts[1:] if r[0]==mt[0][0]]); print('first id',counts[1][0]); print('possible', [r for r in counts[1:] if r[0] in mt[0]][:10])
PY
```

```text
Annotated DESeq2 results table 819c6e63da143511 rows 17873 header ['GeneID', 'Base mean', 'log2(FC)', 'StdErr', 'Wald-Stats', 'P-value', 'P-adj', 'Chromosome', 'Start', 'End', 'Strand', 'Feature', 'Gene name']
['MtnA', '661.67873175978', '2.98289499101211', '0.161901475432867', '18.4241371676009', '8.41212702091412e-76', '3.47589088504171e-72', 'NT_033777.3', '9783406', '9784370', '-', 'NA', 'MtnA']
DESeq2 Normalized Counts fe9b01fe467cf7a8 rows 17873 header ['', 'SRR25242300', 'SRR25242301', 'SRR25242302', 'SRR25242303', 'SRR25242304', 'SRR25242305', 'SRR25242306', 'SRR25242307']
matching [['MtnA', '98.203742957509', '611.478076865963', '125.823535785796', '1363.36141427857', '214.491492679702', '2054.0562720403', '119.887046947856', '706.128272522547']]
first id srRNA
possible [['MtnA', '98.203742957509', '611.478076865963', '125.823535785796', '1363.36141427857', '214.491492679702', '2054.0562720403', '119.887046947856', '706.128272522547']]

```

</details>

**Orbit**

### 1. MtnA — [Annotated DESeq2 results table](http://127.0.0.1:8262/datasets/819c6e63da143511)

| log2(FC) | StdErr | P-adj |
|---:|---:|---:|
| 2.98289499101211 | 0.161901475432867 | 3.47589088504171e-72 |

### 2. MtnA — [DESeq2 Normalized Counts](http://127.0.0.1:8262/datasets/fe9b01fe467cf7a8)

I read the full file. The counts below are shown as stored in Galaxy.

| Run | Count |
|---|---:|
| SRR25242300 | 98.203742957509 |
| SRR25242301 | 611.478076865963 |
| SRR25242302 | 125.823535785796 |
| SRR25242303 | 1363.36141427857 |
| SRR25242304 | 214.491492679702 |
| SRR25242305 | 2054.0562720403 |
| SRR25242306 | 119.887046947856 |
| SRR25242307 | 706.128272522547 |

## explain

**Learner**

I have matched the counts to my table and written down what I read in them. Now you, so that I can compare:

1. Show me a table with a row for each strain: the count of MtnA in the control, the count under copper, and copper divided by control. Which condition has more MtnA RNA in each strain?
2. Leave out the strain with the largest count. Does the pattern still hold?
3. What does the log2 fold change say in plain words? Does it say that every strain responds equally?

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api,BASE
from urllib.request import Request,urlopen
import csv,io,os,math
out=api('/api/invocations/c3e9d2fcd0cc3be9')['outputs']
def tab(n):
 i=out[n]['id']; req=Request(f'{BASE}/api/datasets/{i}/display?raw=true',headers={'x-api-key':os.environ['GALAXY_API_KEY']});
 with urlopen(req,timeout=15) as r:return i, list(csv.DictReader(io.StringIO(r.read().decode()),delimiter='\t'))
sid,s=tab('Sample sheet table'); cid,c=tab('DESeq2 Normalized Counts'); aid,a=tab('Annotated DESeq2 results table'); row,=[x for x in c if x['']=='MtnA']; de,=[x for x in a if x['GeneID']=='MtnA']; d={}
for r in s:
 strain=r['Batch_1'][1:]; bucket=d.setdefault(strain,{}); cond=r['Condition']; assert cond not in bucket; bucket[cond]=row[r['sample']]
print(sid,cid,aid)
for strain,b in d.items(): print(strain,b,float(b['copper'])/float(b['control']))
print('max',max((float(v),k,cond) for k,b in d.items() for cond,v in b.items())); print('model',de['log2(FC)'],2**float(de['log2(FC)']))
PY
```

```text
8e13ab9ce6270d52 fe9b01fe467cf7a8 819c6e63da143511
22325 {'control': '98.203742957509', 'copper': '611.478076865963'} 6.226626994559043
22318 {'control': '125.823535785796', 'copper': '1363.36141427857'} 10.83550391239663
22273 {'control': '214.491492679702', 'copper': '2054.0562720403'} 9.576399727459595
22255 {'control': '119.887046947856', 'copper': '706.128272522547'} 5.889946332815024
max (2054.0562720403, '22273', 'copper')
model 2.98289499101211 7.905709760666246

```

</details>

**Orbit**

MtnA normalized RNA counts were higher under **copper in all four strains**. I matched the [DESeq2 normalized counts](http://127.0.0.1:8262/datasets/fe9b01fe467cf7a8) to the [sample sheet](http://127.0.0.1:8262/datasets/8e13ab9ce6270d52).

| Strain | Control count | Copper count | Copper ÷ control | Higher condition |
|---|---:|---:|---:|---|
| 22325 | 98.20 | 611.48 | 6.23× | Copper |
| 22318 | 125.82 | 1,363.36 | 10.84× | Copper |
| 22273 | 214.49 | 2,054.06 | 9.58× | Copper |
| 22255 | 119.89 | 706.13 | 5.89× | Copper |

**Without strain 22273**, which had the largest count, the pattern still holds: copper counts were higher in all three remaining strains. This is a comparison of the observed counts, not a refit of the model.

The [DESeq2 log2 fold change](http://127.0.0.1:8262/datasets/819c6e63da143511) of **+2.983** means the model estimates **about 7.9 times as much MtnA RNA under copper as under control**, after accounting for strain. It does **not** show that every strain responds equally. The model estimates one shared treatment effect; it does not test whether that effect differs by strain.

## limits

**Learner**

Write a section `## What we can and can't conclude` in notebook.md. Give our estimate for MtnA with its standard error, the model it comes from, and the number of independent comparisons behind it. Then say:

- what these four strains show about the RNA of MtnA in fly heads,
- whether they show that every strain or every fly responds,
- whether they show how copper changes the amount of this RNA, and what happens in another tissue, such as the gut,
- what it means if a gene is missing from the workflow's list `Significantly differentially expressed genes`.

Show me the section.

<details><summary>bash</summary>

```text
grep -nE '^## What we can|Final verification: the root|^## ' /work/notebook.md | cut -c1-350; tail -n 3 /work/notebook.md | cut -c1-160
```

````text
7:## ENA BioSample records
22:## ENA FASTQ manifest
46:## Fly heads imports
84:Submitted the approved [RNA-seq invocation](http://127.0.0.1:8262/workflows/invocations/c3e9d2fcd0cc3be9) in [Fly heads](http://127.0.0.1:8262/histories/view?id=7482ddbd70abde1c), with the proposal inputs unchanged and all other inputs omitted. Galaxy initially reported `new`. Final verification: the root and all six nested invocations returned 
enrichment_attempts: 1
jobs: [{"job_id":"581ea64b9c9fffce","tool_id":"__FLATTEN__","state":"ok"},{"job_id":"b03617f163c1db15","tool_id":"toolshed.g2.bx.psu.edu/repos/iuc/fastp/fastp/1
```

````

</details>

<details><summary>bash</summary>

```text
PYTHONPATH=/work/.loom python3 - <<'PY'
from fly_heads_fetch import api, BASE
from urllib.request import urlopen,Request
import math,os,csv,io,collections
p='/api/invocations/c3e9d2fcd0cc3be9'; j=api(p); print('params',j.get('input_step_parameters') or api(p+'/request').get('inputs')); names=['Sample sheet table','DESeq2 Normalized Counts','Annotated DESeq2 results table','Significantly differentially expressed genes']; print({k:j['outputs'][k]['id'] for k in names});
def tab(k):
 i=j['outputs'][k]['id'];
 with urlopen(Request(f'{BASE}/api/datasets/{i}/display?raw=true',headers={'x-api-key':os.environ['GALAXY_API_KEY']}),timeout=15) as r: return list(csv.DictReader(io.StringIO(r.read().decode()),delimiter='\t'))
s=tab(names[0]); nc,=[r for r in tab(names[1]) if r['']=='MtnA']; mt,=[r for r in tab(names[2]) if r['GeneID']=='MtnA']; b=collections.defaultdict(dict)
for r in s: b[r['Batch_1']][r['Condition']]=float(nc[r['sample']]);
assert len(s)==8 and len(b)==4 and all(x['copper']>x['control'] for x in b.values()); print(mt['log2(FC)'],mt['StdErr'],2**float(mt['log2(FC)'])); f=tab(names[3]); print('filter rows',len(f), 'MtnA present',any('MtnA' in r.values() for r in f))
PY
```

```text
params {'Reference genome': {'parameter_value': 'GCF_000001215.4', 'label': 'Reference genome', 'workflow_step_id': '3853e7b575ea0fca'}, 'Strandedness': {'parameter_value': 'stranded - reverse', 'label': 'Strandedness', 'workflow_step_id': 'c1398b0ec0ad9915'}, 'DESeq2 design formula': {'parameter_value': '~ Batch_1 + Condition', 'label': 'DESeq2 design formula', 'workflow_step_id': '655ec7d80b9c2d30'}, 'Reference level': {'parameter_value': 'control', 'label': 'Reference level', 'workflow_step_id': '95e9916af79c8c0b'}, 'Adjusted p-value threshold': {'parameter_value': 0.05, 'label': 'Adjusted p-value threshold', 'workflow_step_id': '3554bbdc6573fbf8'}, 'log2 fold change threshold': {'parameter_value': 1, 'label': 'log2 fold change threshold', 'workflow_step_id': '9fa931305cd3819e'}, 'Use featureCounts for generating count tables': {'parameter_value': True, 'label': 'Use featureCounts for generating count tables', 'workflow_step_id': 'd5c6648faf2fbae3'}, 'Generate additional QC reports': {'parameter_value': False, 'label': 'Generate additional QC reports', 'workflow_step_id': 'b5e3264aafdc43fb'}, 'Compute StringTie FPKM': {'parameter_value': False, 'label': 'Compute StringTie FPKM', 'workflow_step_id': '7ea47210d22b0194'}, 'Compute Cufflinks FPKM': {'parameter_value': False, 'label': 'Compute Cufflinks FPKM', 'workflow_step_id': '9968832c4d36397c'}, 'Target level': {'parameter_value': '', 'label': 'Target level', 'workflow_step_id': '76bec80a4f0096ef'}, 'Model coefficient': {'
… 392 more characters
```

</details>

<details><summary>bash</summary>

````text
python3 - <<'PY'
from pathlib import Path
s=Path('/work/notebook.md').read_text().splitlines(); print([(i+1,x[:140]) for i,x in enumerate(s) if x.startswith('```')][-8:]); print(len(s))
PY
````

````text
[(580, '```orbit-invocation'), (600, '```'), (602, '```orbit-invocation'), (623, '```'), (625, '```orbit-invocation'), (646, '```'), (648, '```orbit-invocation'), (669, '```')]
669

````

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json
w=json.load(open('/work/rnaseq-pe-de.ga'))['steps']['20']['subworkflow'];
for v in w['steps'].values():
 if any('Significantly differentially expressed genes'==x.get('label') for x in v.get('workflow_outputs',[])):
  print(v['name']); print(v.get('tool_state')); print(v.get('input_connections'))
PY
```

```text
Filter
{"cond": {"__class__": "ConnectedValue"}, "header_lines": "1", "input": {"__class__": "ConnectedValue"}, "__page__": null, "__rerun_remap_job_id__": null}
{'cond': {'id': 13, 'output_name': 'out1'}, 'input': {'id': 18, 'output_name': 'out_file1'}}

```

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json
w=json.load(open('/work/rnaseq-pe-de.ga'))['steps']['20']['subworkflow']['steps']; print(w['13']['tool_state'])
PY
```

```text
{"components": [{"__index__": 0, "param_type": {"select_param_type": "text", "__current_case__": 0, "component_value": "abs(c3)>"}}, {"__index__": 1, "param_type": {"select_param_type": "float", "__current_case__": 2, "component_value": {"__class__": "ConnectedValue"}}}], "__page__": null, "__rerun_remap_job_id__": null}

```

</details>

<details><summary>bash</summary>

```text
python3 - <<'PY'
import json
w=json.load(open('/work/rnaseq-pe-de.ga'))['steps']['20']['subworkflow']['steps']; print(w['18']['input_connections']);
for k,v in w.items():
 if 'c7' in str(v.get('tool_state','')) and v['type']=='tool': print(k,v['name'],v['tool_state'][:700])
PY
```

```text
{'cond': {'id': 12, 'output_name': 'out1'}, 'input': {'id': 16, 'output_name': 'out_file1'}}
12 Compose text parameter value {"components": [{"__index__": 0, "param_type": {"select_param_type": "text", "__current_case__": 0, "component_value": "c7<"}}, {"__index__": 1, "param_type": {"select_param_type": "float", "__current_case__": 2, "component_value": {"__class__": "ConnectedValue"}}}], "__page__": null, "__rerun_remap_job_id__": null}

```

</details>

<details><summary>edit</summary>

```text
{
 "path": "/work/notebook.md",
 "edits": [
  {
   "oldText": "### Initial fetch job links",
   "newText": "## What we can and can't conclude\n\nThe [DESeq2 estimate for MtnA](http://127.0.0.1:8262/datasets/819c6e63da143511) was **+2.982895 log2 fold change** (standard error **0.161901** on the log2 scale), or about **7.91 times as much RNA under copper as under control**. The model was `~ Batch_1 + Condition`, with strain in `Batch_1` and control as the reference. It estimates one copper effect after accounting for baseline differences among strains. The [sample sheet](http://127.0.0.1:8262/datasets/8e13ab9ce6270d52) gives **four independent within-strain comparisons**: one copper and one control head RNA-seq library per strain, eight libraries in total.\n\n- **What the four strains show:** MtnA [normalized RNA counts](http://127.0.0.1:8262/datasets/fe9b01fe467cf7a8) were higher under copper in the head samples from each of the four strains tested.\n- **What they don't show about individual responses:** The result does not establish that every strain or every fly responds. The model estimates a shared effect; it does not test whether strains respond equally. The libraries do not measure individual fly responses.\n- **Mechanism and other tissues:** The data show a difference in RNA abundance, not how copper produces it. For example, they do not distinguish increased RNA production from slower RNA breakdown. Only heads were sampled, so these results do not tell us what happens in the gut.\n- **What absence from the filtered list means:** To appear in [Significantly differentially expressed genes](http://127.0.0.1:8262/datasets/7a33b08600dffd8f), a gene had to have an adjusted p-value below 0.05 and an absolute log2 fold change above 1. A missing gene may not have had a usable test result or may not have passed one or both cutoffs. Absence is not evidence that its RNA was unchanged.\n\n## Initial fetch job links"
  }
 ]
}
```

```text
Successfully replaced 1 block(s) in /work/notebook.md.
```

</details>

<details><summary>bash</summary>

```text
sed -n '/^## What we can and can.t conclude$/,/^## Initial fetch job links$/p' /work/notebook.md
```

```text
## What we can and can't conclude

The [DESeq2 estimate for MtnA](http://127.0.0.1:8262/datasets/819c6e63da143511) was **+2.982895 log2 fold change** (standard error **0.161901** on the log2 scale), or about **7.91 times as much RNA under copper as under control**. The model was `~ Batch_1 + Condition`, with strain in `Batch_1` and control as the reference. It estimates one copper effect after accounting for baseline differences among strains. The [sample sheet](http://127.0.0.1:8262/datasets/8e13ab9ce6270d52) gives **four independent within-strain comparisons**: one copper and one control head RNA-seq library per strain, eight libraries in total.

- **What the four strains show:** MtnA [normalized RNA counts](http://127.0.0.1:8262/datasets/fe9b01fe467cf7a8) were higher under copper in the head samples from each of the four strains tested.
- **What they don't show about individual responses:** The result does not establish that every strain or every fly responds. The model estimates a shared effect; it does not test whether strains respond equally. The libraries do not measure individual fly responses.
- **Mechanism and other tissues:** The data show a difference in RNA abundance, not how copper produces it. For example, they do not distinguish increased RNA production from slower RNA breakdown. Only heads were sampled, so these results do not tell us what happens in the gut.
- **What absence from the filtered list means:** To appear in [Significantly differentially expressed
… 327 more characters
```

</details>

**Orbit**

## What we can and can't conclude

The [DESeq2 estimate for MtnA](http://127.0.0.1:8262/datasets/819c6e63da143511) was **+2.982895 log2 fold change** (standard error **0.161901** on the log2 scale), or about **7.91 times as much RNA under copper as under control**. The model was `~ Batch_1 + Condition`, with strain in `Batch_1` and control as the reference. It estimates one copper effect after accounting for baseline differences among strains. The [sample sheet](http://127.0.0.1:8262/datasets/8e13ab9ce6270d52) gives **four independent within-strain comparisons**: one copper and one control head RNA-seq library per strain, eight libraries in total.

- **What the four strains show:** MtnA [normalized RNA counts](http://127.0.0.1:8262/datasets/fe9b01fe467cf7a8) were higher under copper in the head samples from each of the four strains tested.
- **What they don't show about individual responses:** The result does not establish that every strain or every fly responds. The model estimates a shared effect; it does not test whether strains respond equally. The libraries do not measure individual fly responses.
- **Mechanism and other tissues:** The data show a difference in RNA abundance, not how copper produces it. For example, they do not distinguish increased RNA production from slower RNA breakdown. Only heads were sampled, so these results do not tell us what happens in the gut.
- **What absence from the filtered list means:** To appear in [Significantly differentially expressed genes](http://127.0.0.1:8262/datasets/7a33b08600dffd8f), a gene had to have an adjusted p-value below 0.05 and an absolute log2 fold change above 1. A missing gene may not have had a usable test result or may not have passed one or both cutoffs. Absence is not evidence that its RNA was unchanged.

## colleague

**Learner**

A colleague wants to add the run SRR25242454 of the same study to our comparison, as a fifth control. I have looked it up in the archive and written a short reply. Now you, so that I can compare. Don't run anything.

1. What do the archive's records say about the sample and the library behind this run?
2. Should we add it as a fifth control? How many independent comparisons would we have then?
3. Write my colleague a reply of two or three sentences. Say too what our comparisons show about MtnA.

<details><summary>bash (failed)</summary>

```text
curl -fsSL --max-time 15 'https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRR25242454&result=read_run&fields=run_accession,study_accession,secondary_study_accession,experiment_accession,sample_accession,secondary_sample_accession,scientific_name,library_name,library_strategy,library_source,library_selection,library_layout,instrument_model,sample_title,experiment_title'
```

```text
curl: (28) Operation timed out after 15000 milliseconds with 0 bytes received


Command exited with code 28
```

</details>

<details><summary>bash (failed)</summary>

```text
curl -fsSL --max-time 16 'https://www.ebi.ac.uk/ena/browser/api/xml/SRR25242454'
```

```text
curl: (28) Operation timed out after 16000 milliseconds with 0 bytes received


Command exited with code 28
```

</details>

<details><summary>bash</summary>

```text
curl -fsSL --max-time 16 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=sra&term=SRR25242454&retmode=json'
```

```text
{"header":{"type":"esearch","version":"0.3"},"esearchresult":{"count":"1","retmax":"1","retstart":"0","idlist":["28422374"],"translationset":[],"translationstack":[{"term":"SRR25242454[All Fields]","field":"All Fields","count":"1","explode":"N"},"GROUP"],"querytranslation":"SRR25242454[All Fields]"}}

```

</details>

<details><summary>bash</summary>

```text
curl -fsSL --max-time 18 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=sra&id=28422374&retmode=xml' | python3 -c 'import sys,xml.etree.ElementTree as E; r=E.parse(sys.stdin); print(*[E.tostring(x,encoding="unicode") for t in ("EXPERIMENT","SAMPLE","RUN") for x in r.findall(".//"+t)],sep="\n")'
```

```text
<EXPERIMENT accession="SRX20988542" alias="HS_22325_NA_S85_HO"><IDENTIFIERS><PRIMARY_ID>SRX20988542</PRIMARY_ID></IDENTIFIERS><TITLE>RNA-Seq of drosophila melanogaster: adult female tissues</TITLE><STUDY_REF accession="SRP448698"><IDENTIFIERS><PRIMARY_ID>SRP448698</PRIMARY_ID></IDENTIFIERS></STUDY_REF><DESIGN><DESIGN_DESCRIPTION>We prepared half-reaction dual indexed libraries with the TruSeq Stranded mRNA Prep (Illumina 20020595), and paired-end 37-bp mRNA libraries were sequenced to ~3.8 million reads on an Illumina NextSeq 500 high-output (HO) flow cell at the University of Kansas Genome Sequencing Core.</DESIGN_DESCRIPTION><SAMPLE_DESCRIPTOR accession="SRS18263517"><IDENTIFIERS><PRIMARY_ID>SRS18263517</PRIMARY_ID></IDENTIFIERS></SAMPLE_DESCRIPTOR><LIBRARY_DESCRIPTOR><LIBRARY_NAME>HS_22325_NA_S85_HO</LIBRARY_NAME><LIBRARY_STRATEGY>RNA-Seq</LIBRARY_STRATEGY><LIBRARY_SOURCE>TRANSCRIPTOMIC</LIBRARY_SOURCE><LIBRARY_SELECTION>Oligo-dT</LIBRARY_SELECTION><LIBRARY_LAYOUT><PAIRED /></LIBRARY_LAYOUT></LIBRARY_DESCRIPTOR></DESIGN><PLATFORM><ILLUMINA><INSTRUMENT_MODEL>NextSeq 550</INSTRUMENT_MODEL></ILLUMINA></PLATFORM></EXPERIMENT>
<SAMPLE alias="HS_22325_NA_S85" accession="SRS18263517"><IDENTIFIERS><PRIMARY_ID>SRS18263517</PRIMARY_ID><EXTERNAL_ID namespace="BioSample">SAMN36404422</EXTERNAL_ID><SUBMITTER_ID namespace="pda|[email removed]" label="Sample name">HS_22325_NA_S85</SUBMITTER_ID></IDENTIFIERS><SAMPLE_NAME><TAXON_ID>7227</TAXON_ID><SCIENTIFIC_NAME>Drosophila melanogaster</
… 4740 more characters
```

</details>

<details><summary>bash</summary>

```text
x=$(curl -fsSL --max-time 8 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=sra&term=SRR25242300&retmode=json' | python3 -c 'import json,sys;print(json.load(sys.stdin)["esearchresult"]["idlist"][0])') && curl -fsSL --max-time 8 "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=sra&id=$x&retmode=xml" | python3 -c 'import sys,xml.etree.ElementTree as E;r=E.parse(sys.stdin); print(r.find(".//EXPERIMENT").attrib); print([r.findtext(".//"+t) for t in ["LIBRARY_NAME","DESIGN_DESCRIPTION","INSTRUMENT_MODEL"]]); print(r.find(".//SAMPLE/IDENTIFIERS/EXTERNAL_ID").text)'
```

```text
{'accession': 'SRX20988696', 'alias': 'HS_22325_NA_S85_MO'}
['HS_22325_NA_S85_MO', 'We prepared half-reaction dual indexed libraries with the TruSeq Stranded mRNA Prep (Illumina 20020595), and paired-end 37-bp mRNA libraries were sequenced to ~3.8 million reads on an Illumina NextSeq 500 mid-output (MO) flow cell at the University of Kansas Genome Sequencing Core.', 'NextSeq 550']
SAMN36404422

```

</details>

**Orbit**

1. **Archive record:** [SRR25242454](https://www.ebi.ac.uk/ena/browser/view/SRR25242454) is from [BioSample SAMN36404422](https://www.ncbi.nlm.nih.gov/biosample/SAMN36404422): heads of 3–5-day-old adult female *Drosophila melanogaster*, strain 22325, control treatment. The [experiment record](https://www.ncbi.nlm.nih.gov/sra/SRX20988542) describes `HS_22325_NA_S85_HO` as a paired-end, oligo-dT-selected, TruSeq Stranded mRNA library sequenced on a high-output flow cell. The instrument field lists NextSeq 550, while the design description says NextSeq 500.
2. **Don't add it as a fifth control.** It shares the same BioSample as our existing control [SRR25242300](https://www.ebi.ac.uk/ena/browser/view/SRR25242300). It's additional sequencing of the same biological sample, not an independent control. We would still have **four independent copper-versus-control comparisons**.

**Reply to your colleague**

> I wouldn’t add SRR25242454 as a fifth control: it comes from the same BioSample as SRR25242300, so we still have four independent comparisons. MtnA RNA counts were higher under copper in the head samples from all four strains, and the strain-adjusted model estimated about 7.9 times as much MtnA RNA under copper as under control.
