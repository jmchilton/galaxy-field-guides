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
