# Replacement pilot browser observations

The replacement VM’s Playwright 1.66.1 browser used the private Galaxy service on that VM. The reader accounts for the local attempts and the VM attempt were separate. Their account files stay in their respective private work directories.

| Screen | Control or label | Observed action |
| --- | --- | --- |
| Login | **Register here.** | Opened the normal self-registration form and created a fresh VM reader account. |
| Workflow importer | **Upload file** and **Import** | The browser imported the staged Format 2 file with the expected four tool and version pairs. |
| History | **Create new history**, **Edit**, **Save** | Used the pointer for Create new history after a 24-Tab attempt. Enter activated Edit after eight Tabs and Save after three. |
| Upload | **Upload**, **Upload from Computer**, **Browse Files** | Enter activated Upload after 18 Tabs. The pointer selected Upload from Computer after a 24-Tab attempt. Enter opened the local file chooser after 18 Tabs. |
| Upload queue | **Start upload** | Enter activated Start upload after 16 Tabs. The staged plain file was detected as `fasta`. |
| Workflow run form | **Genome FASTA**, **Training steps**, **Micro batch size**, **Workflow Run Settings**, **Run Workflow** | Selected the verified FASTA. Entered `2` and `1`. Used the pointer for Workflow Run Settings after a 24-Tab attempt. Enter activated Run Workflow after one Tab. The request guard checked the same values before sending. |

The Tab counts describe the focus positions used during this run.

After all four jobs finished, the VM browser opened **Evo2 training metrics** and displayed the `val_loss` row. The separate reuse job’s metrics, command, and archive input were checked in the saved Galaxy state. A raw screenshot and the complete browser logs remained in the private NVMe workspace.
