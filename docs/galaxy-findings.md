# Problems found in Galaxy

Seen while making the guides, on `release_26.2` at `fe84c387a65` unless it says otherwise. We haven't reported any of these. Suspected security problems don't belong here.

## 1. The upload icon beside "Rule Based Data Import" does nothing

**Steps:** Open **More** > **Rule-based Data Import**. Click the arrow icon to the right of the page title.

**Expected:** A file dialog. The hover text says "just drop it here or click this icon to upload your local file and skip ahead to the end of the data import wizard."

**Seen:** Nothing happens. The icon turns blue under the pointer and the hover text appears. The browser console shows no error.

**Also on:** usegalaxy.org, which reported 26.2 rc1 on 2026-12-26, checked without signing in.

**Known, and fixed for 27.0 only:** [galaxyproject/galaxy#24113](https://github.com/galaxyproject/galaxy/pull/24113), merged to `dev` on 2026-10-14, explains it. In the Vue 2 compatibility mode, click handlers on `<FontAwesomeIcon>` never reach the `<svg>`. The pull request says only `dev` was affected at the time. `release_26.2` still has the old code: checked at `fe84c387a65` and at `6724495c325`, the branch's head on 2026-12-26. Other icons with click handlers on 26.2 probably have the same problem. We checked only this one.

**Suggested action:** backport #24113 to `release_26.2`.

**Why tests miss it:** Galaxy's browser tests put the file straight into the hidden input and never click the icon.

**Effect on guides:** `workbook-import` uses the wizard instead of the shortcut.

## 2. `GET /api/whoami` fails with the bootstrap admin key

**Steps:** Set `bootstrap_admin_api_key`, then ask for `/api/whoami` with that key.

**Expected:** A description of the admin, or a clear message that this key has no user.

**Seen:** Status 500, `'BootstrapAdminUser' object has no attribute 'to_dict'`.

**Effect on guides:** None. `scripts/galaxy/server.py` doesn't use that address with that key.

## 3. A column that only holds `Sample type` ends in a JavaScript error

**Steps:** In a workbook for paired data, add a column `Sample type` with the text `phage DNA`, and no `File type` column. Upload it, name the collection and click **Import**.

**Expected:** A message that `phage DNA` isn't a file type, before the import starts.

**Seen:** "Unknown error encountered: TypeError: Cannot read properties of undefined (reading 'jobs')". With a `File type` column as well, Galaxy uses that one and the import works.

**Effect on guides:** `workbook-import` tells readers to rename such columns.

## 4. "Data imported" is also shown after an import that failed

**Steps:** In a workbook for paired data, change one link to a file that doesn't exist, such as `https://zenodo.org/records/3263975/files/DRX036147_9.fastq.gz`. Upload it, name the collection and click **Import**. Or run `uv run replays/workbook-import/replay.py --break bad-link`.

**Expected:** A message in the middle that the import failed, with the reason.

**Seen:** The green message "Data imported and should be available in your history." The collection in the history is red and has 0 elements. Its name leads to the reason, here "404 Client Error". The text is in `client/src/components/Collections/RulesStandalone.vue`.

**Effect on guides:** `workbook-import` tells readers to trust the history, not the message, and how to import again.

## 5. The choices in the import wizard can't be made with a keyboard

**Steps:** Open **More** > **Rule-based Data Import** and press Tab until the focus leaves the page. The same goes for the later pages of the wizard.

**Expected:** The focus reaches **Datasets** and **Collections**, a screen reader says which one is chosen, and Enter or Space chooses.

**Seen:** Tab goes to the arrow link beside the title, the numbered steps and **Next**, and skips the choices. They are cards with a click handler and no `tabindex` or `role`. Only the border color shows which one is chosen. The same is true of **External Workbook** and the other sources, and of the collection types for Galaxy's own workbook. The source is in `CreatingWhat.vue`, `SourceFromWorkbook.vue` and `WhichWorkbookCollectionType.vue` under `client/src/components/Collections/wizard/`.

**Works with a keyboard:** the numbered steps, **Next**, **Back**, **Import**, **Download workbook.** and **Drop completed workbook here or click to upload.** The arrow link takes the focus, but Enter does nothing because of finding 1.

**How we know:** the accessibility review pressed Tab through the first page on our server. The rest is from reading the source, and we haven't tried it yet.

**Effect on guides:** `workbook-import` says before section 2's steps that two choices need a mouse or a touch screen.

## Already reported

- A blank row, or a row without a link, ends a workbook import with no message: [#25538](https://github.com/galaxyproject/galaxy/pull/25538)
- Memory use grows with the width of the sheet: [#25539](https://github.com/galaxyproject/galaxy/pull/25539)
- Sample names that are only numbers fail in Excel workbooks: [#25540](https://github.com/galaxyproject/galaxy/pull/25540)

We ran the guide's broken sheets with all three merged, and they did what they say. See `runs/workbook-import/2026-12-26-explore-2/findings.md`.
