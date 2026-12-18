# Packing-list discovery

The regular public Drive folder page can omit files after its first 50 entries. When that listing is full, or a media folder has no visible packing list, the importer also reads Drive's public embedded folder listing. Results are combined by file ID, preserving existing media. The audited overflow manifest remains a final fallback.

Excel candidates are recognized by their extension or spreadsheet type, including code-only filenames and PL abbreviations. If a candidate fails to download or yields no readable rows, the importer tries the next candidate. Expanded-list failures are included in the sync warnings rather than silently claiming no spreadsheet exists.

For workbooks with multiline bundle references, slab labels and a bundle area column, the importer verifies the slab count and area against the declared totals. Readable workbooks retain priority over PDFs, including workbooks in nested folders.

A named packing-list PDF can supply stock when no workbook was readable. The supported format is a single ruled page with Turkish dimension and quantity headings and merged bundle numbers. The importer uses `pdfplumber` from `requirements.txt`. It checks the lot code when available, dimensions, row areas, bundle subtotals and both printed area totals. The total comes from the sum of unrounded areas. A scan, unfamiliar table or disagreement produces a warning and leaves quantities unknown.

Photos and videos remain available for browsing when packing data is missing. A photo count never sets the slab count. Files identified by Drive as videos are kept as videos even when the name lacks an extension. No renaming or conversion is required.

A-prefix bundle codes are supported alongside K/L/M. A trailing Honed label belongs in finish details rather than the material name. Amazonite Honed A3238 is displayed as Amazonite with bundle code A3238; its packing list retains Bookmatched/Honed and supplies 49 slabs, 251.88 m², and seven dimension pairs.

Regression tests cover recovering an Excel file beyond 50 photos without hard-coded file IDs, duplicate suppression, visible fallback failures, separate name/code/finish, and unreadable-first/readable-second workbooks. Run `python -m unittest test_sync_drive` from the repository directory.

This remains a public-listing integration; if Google changes either HTML format or removes public access, sync warnings show the problem. It does not modify Drive files or sharing permissions.
