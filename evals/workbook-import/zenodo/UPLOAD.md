# Before uploading

Nothing has been uploaded. An agent must not do it.

1. Fill in `creators` in `metadata.json` with people who have agreed. Zenodo needs at least one.
2. Upload the four files from `content/guides/workbook-import/files/` and `README.md`, with `metadata.json` as the metadata.
3. Put the new address in the guide's `zenodo_link`, and add the record under `datasets` in `depends.yml`.
4. Add the guide's address to the record as "is supplement to" once it has one.

If a spreadsheet changes, run `make_sheets.py` and `pnpm deps:hash workbook-import` first.
