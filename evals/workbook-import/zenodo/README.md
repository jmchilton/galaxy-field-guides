# Spreadsheets for the Galaxy Field Guide "From a lab spreadsheet to organized data"

Three small spreadsheets that list links to sequencing reads from seven libraries of three *Vibrio coralliilyticus* phages. They are for learning how to import files into Galaxy from a spreadsheet. The reads themselves are in [Zenodo record 3263975](https://zenodo.org/records/3263975) and are not copied here.

**The lab sheet was made for teaching.** It is written the way a lab might write it, but no lab used it. The names, dates, places and labels in it come from public archive records.

## Files

| File | What it is |
|---|---|
| `phage_lab_sheet.xlsx` | The starting point: seven libraries with their phage, two links, file type, date and place |
| `phage_all_libraries.xlsx` | The lab sheet with four headers renamed for Galaxy |
| `phage_sheet_with_a_mistake.xlsx` | The same with the header of the reverse reads left as it was, a mistake made on purpose |

## Libraries

| Phage | Library | Experiment | Run | Sample | Collected | Place | Read pairs |
|---|---|---|---|---|---|---|---|
| RYC | B-VC | DRX036147 | DRR039919 | SAMD00034150 | 2014-08-30 | Bise, Okinawa | 7,061 |
| RYC | D101-VC | DRX036148 | DRR039920 | SAMD00034150 | 2014-08-30 | Bise, Okinawa | 10,819 |
| RYC | D3rd-VC | DRX036149 | DRR039921 | SAMD00034150 | 2014-08-30 | Bise, Okinawa | 10,317 |
| RYC | S-VC | DRX036150 | DRR039922 | SAMD00034150 | 2014-08-30 | Bise, Okinawa | 11,963 |
| RYC | VC-L | DRX036151 | DRR039923 | SAMD00034150 | 2014-08-30 | Bise, Okinawa | 23,680 |
| CKB-S1 | 7-LMG | DRX036152 | DRR039924 | SAMD00034153 | 2014-08-28 | Sesoko, Okinawa | 13,252 |
| CKB-S2 | 6-LMG | DRX036164 | DRR039936 | SAMD00034152 | 2014-09-01 | Sesoko, Okinawa | 8,758 |

The record of SAMD00034152 says that this sample held two phages, CKB-S1 and CKB-S2, at a ratio of 11.6 to 88.4.

The sequencing project holds an eighth library, of a fourth phage called OB14. It is left out because its reads are not in the Zenodo record.

The links are `https://zenodo.org/records/3263975/files/<experiment>_1.fastq.gz` for forward reads and `_2.fastq.gz` for reverse reads.

## Checksums of the reads (MD5, from Zenodo)

| File | Bytes | MD5 |
|---|---|---|
| `DRX036147_1.fastq.gz` | 1,367,423 | `53813938b620fbcd700fb407882761cc` |
| `DRX036147_2.fastq.gz` | 1,747,961 | `1cb64cf22b458e3906bd9be62a509311` |
| `DRX036148_1.fastq.gz` | 2,110,957 | `6b18b2ba61161f212508d01554ac7968` |
| `DRX036148_2.fastq.gz` | 2,661,296 | `85841684cf8d02687116cf19fc0f2c67` |
| `DRX036149_1.fastq.gz` | 1,979,749 | `8cf7d4c4cf6424d4501ca0f4bca2e7d0` |
| `DRX036149_2.fastq.gz` | 2,565,075 | `c1c016daf1df0ed5bcebe94024137e34` |
| `DRX036150_1.fastq.gz` | 2,282,449 | `85e930b670644ce08c6948aa1aedc189` |
| `DRX036150_2.fastq.gz` | 2,939,032 | `82c68bcea8d502fdd0a4260823c9660e` |
| `DRX036151_1.fastq.gz` | 4,369,472 | `818b37585b874e69ad60648f6fc56884` |
| `DRX036151_2.fastq.gz` | 5,666,682 | `37c5440ef2169dbbbf4c620062d3199b` |
| `DRX036152_1.fastq.gz` | 2,578,413 | `06b3f112790a0bb5697c47753c7dba7a` |
| `DRX036152_2.fastq.gz` | 3,300,617 | `ee917eda88642ca40b579077d0cfbbe0` |
| `DRX036164_1.fastq.gz` | 1,739,273 | `1f9a3234ab29f6020f030c07880af65d` |
| `DRX036164_2.fastq.gz` | 2,223,259 | `462138e669d336d80fff673c2e0e28b7` |

## Sources

- Reads: Zenodo [3263975](https://doi.org/10.5281/zenodo.3263975), CC BY 4.0. Sequencing project: PRJDB3920.
- Study: Ramphul C, Casareto BE, Dohra H, Suzuki T, Yoshimatsu K, Yoshinaga K, Suzuki Y. Genome analysis of three novel lytic *Vibrio coralliilyticus* phages isolated from seawater, Okinawa, Japan. *Marine Genomics* 2017, 35: 69–75. [10.1016/j.margen.2017.06.005](https://doi.org/10.1016/j.margen.2017.06.005)

## License

CC BY 4.0
