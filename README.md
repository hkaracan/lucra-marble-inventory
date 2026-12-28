# Lucra Marble Inventory

Responsive catalogue MVP based on Lucra Marble's Google Drive folder and per-bundle packing-list workflow.

Current inventory source: [public Drive folder](https://drive.google.com/drive/folders/1eEHJTGshR3HcP8bbW21eMIVsdM1IDemp).
The October 2026 source migration uses new Drive file IDs. `data/source_migration.json` preserves existing bundle identities, QR codes, shared lists, and first-seen dates for matched bundles; Drive links and media use the new IDs. Bundles absent from the new source are omitted, including L1014.

## Preview locally

```bash
python3 -m pip install -r requirements.txt
python3 server.py
```

Then open `http://localhost:4173`.

You can also open `index.html` directly from this folder. Direct HTML mode uses the local snapshot when it is recent and automatically falls back to the latest published GitHub Pages snapshot when the local copy is more than two hours old. It still works offline with the local snapshot and public Drive thumbnails; use the Python server when you want to run a fresh manual Drive sync.

The public website is available at [inventory.lucramarble.com](https://inventory.lucramarble.com/). Because GitHub Pages is a static host, its **Sync via GitHub Actions** button opens the manual workflow instead of running the local Python API.

## Current scope

- Real current Drive folder names and bundle IDs
- Search and available/reserved filters
- Reserved bundles visible in both modes
- Presentation/Sales mode switch
- Sales dashboard with all products, stock totals, source links, and packing-list completeness
- Sales shortlist with comparison, customer-ready WhatsApp sharing, printable sheets, and CSV export
- Optional hiding of bundles without packing lists
- Responsive catalogue and product modal
- Wide, horizontal slab-first product cards
- Image-first fullscreen gallery with overlaid slab numbers, previous/next controls, zoom-and-pan, and keyboard navigation
- HEIC/camera-photo support, including sequential labels for bundles without numbered filenames
- Denizli, Türkiye inventory location
- Real K5809 packing-list totals and representative slab photography
- Designed data adapter boundary for Google Drive API and XLSX parsing
- Manual public-folder sync with no Google credentials

## Synchronize

Run `python3 sync_drive.py`, or switch to Sales Mode and press **Sync from Drive**. The synchronizer reads every public product folder (including bundle folders nested under group folders), finds packing-list workbooks at the bundle root or inside nested bundle folders, identifies numbered/HEIC slab photographs and supplementary media, and generates `data/inventory.json`. Google’s anonymous folder HTML currently returns only 50 children for larger public folders, so `data/drive_overflow.json` is a read-only continuation cache of public file IDs; workbook bytes and thumbnails are still fetched live from Drive. Public Drive markup is not a documented API, so Google interface changes may require a parser update later.

To refresh the live website manually, open the repository’s **Actions** tab, select **Sync inventory**, choose **Run workflow**, and confirm. The same workflow also runs automatically at minute 17 of every hour. It runs the same read-only synchronizer, publishes the latest catalogue and sync-status files, and GitHub Pages publishes the new snapshot automatically. The workflow summary reports added, updated, unchanged, missing-list, missing-image, skipped-photo-folder, and folder-error counts. The Sales Mode dashboard keeps the five most recent sync attempts visible, including the latest failure message. A failed sync does not replace the previous catalogue.

The **Staff sign-in** control opens a separate Cloudflare Access application. It accepts the approved Lucra email and reads the published inventory. Customer links always use the public catalogue. Sales shortlists are stored per device and website. The new dashboard cannot read lists saved on the original site.

Safety controls include read-only requests, three-request concurrency, spacing between requests, bounded retries with backoff, time-limited optional nested-photo lookups, optional photo-folder isolation, a one-minute manual-sync cooldown, single-sync locking, local image caching, catalogue validation, and atomic inventory replacement. The required L1014 fallback applies only to the old root folder. A bundle discovery error fails the sync before publication, preserving the previous successful catalogue; optional photo-folder skips and packing-list warnings remain visible in the Sales Mode sync feedback.

## Inventory freshness and publishing checks

Photos found only in the saved overflow list must return a readable thumbnail without a Google login before they can rejoin the gallery. The sync checks by file ID so a private duplicate cannot hide a public photo with the same name. A failed check skips that saved photo for this sync. A publicly listed photo is included normally as soon as it reappears. This check does not change Drive permissions, videos or packing lists.

Saved Drive overflow IDs are used only when the live folder listing reaches Google's 50-entry limit. Shorter live listings are authoritative, so deleted photos or workbooks are not restored from an older saved listing. Alexander Black K4987's overflow cache was refreshed from its current Drive folder on November 24, 2026; its remaining slab photos retain their real numbers 44–75.

The separate **Inventory health** workflow is scheduled at minute 43 of every hour and can also be run manually from Actions. It reads the public catalogue without changing Drive or stock. It fails if the catalogue cannot be read after three attempts, is empty or malformed, contains duplicate bundle identities, has an invalid/future timestamp, or has not successfully refreshed within 24 hours. The workflow summary shows the last published refresh time and how to investigate. The age measures a successful inventory refresh, even when the stock has not changed. GitHub can delay scheduled runs, so this is an hourly target rather than a guaranteed response time; it cannot monitor a complete GitHub Actions outage.

**Sync inventory** also verifies that the public catalogue's timestamp has reached the newly generated snapshot after every deployment. It checks up to 61 times with 10-second intervals and a 600-second overall deadline, including network requests, to allow Pages caches to refresh. A green upload/deployment step alone is therefore no longer enough for a successful sync run. Mismatch logs show the expected and received refresh timestamps and selected response cache headers; retries are logged immediately. The independent 24-hour freshness monitor keeps its existing shorter retry policy. These checks do not modify arrival dates, customer lists or source workbooks.

Each upload package includes the workflow run ID and attempt number in its name. Upload, readiness checks and deployment use that same name, so rerunning a failed workflow does not collide with a package left by the first attempt. The sync job has a 35-minute limit to accommodate syncing, Pages deployment and the bounded publication check; the publication-check step itself has an 11-minute safety limit. These limits do not turn a stale or invalid catalogue into a successful run.

Failed checks appear in the repository's [Actions tab](https://github.com/hkaracan/lucra-marble-inventory/actions). Email delivery depends on your personal [GitHub Actions notification settings](https://github.com/settings/notifications): under System → Actions, choose Email and Only notify for failed workflows. Repository code does not enable or change those personal settings. GitHub's [notification documentation](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs) explains who receives scheduled-run notifications.

Dependabot checks GitHub Actions versions weekly on Monday at 09:00 Europe/Istanbul and groups proposed updates into reviewable pull requests. Updates are not automatically merged. Pull requests touching workflows run the health-check tests without deploying or reading production stock.

Run `python -m unittest test_inventory_freshness` to test stale data, failed reads, malformed/empty data, delayed publication and summary reporting. Run `python tools/check_inventory_freshness.py` to check production directly.

## Live integration

The production data adapter will enumerate the configured Drive root folder, parse each packing-list workbook layout it encounters, identify numbered slab photographs and supplementary bookmatch/zoom/backlit/video media, and cache normalized bundle records. Sales Mode marks each bundle as connected, file found, or missing so a salesperson can see which records need attention.

## QR label downloads

Open the sales dashboard from the footer after staff sign-in, then choose **Download QR labels** below the tabs. Select all bundles or the bundles selected in the dashboard's active shortlist. Reserved bundles are included unless unchecked. The panel shows the loaded inventory's last update date, label/page counts, and missing or incomplete size warnings.

The PDF is generated locally in the browser using the published inventory, shared `LucraSizing.averageSize` calculation, and stable customer bundle links. Six labels per A4 page preserve the approved October 5 template's Roboto fonts, QR size, logo, cut lines and text positions. Print at Actual size / 100%. English label text matches the approved physical labels; the panel supports English and Turkish. All libraries/fonts are hosted with the site and loaded only when needed; no QR service is used for this export.

Run `node tests/qr-labels.test.cjs` from the repository root to check selection, reserved filtering, invalid/duplicate URLs, average-size handling and PDF creation.

## Sales workspace

After staff sign-in, the header keeps **Sales** and **Customer view** in the same place. Switching to Customer view previews the public inventory without signing out; **Sign out** ends staff access. The dashboard opens in Sales and remembers the selected section on this device. Direct bundle and shared-list links open in customer view. Staff authentication is still required before restoring Sales.

The dashboard has three sections: **Stock** for searching, filtering, sorting, bundle details and exporting the visible stock; **Shortlists** for the selected bundles, named lists, comparison, sharing and exports; **Data checks** for sync, history, health, audit information. Shortlists use the existing saved selections. Every row opens its existing gallery; **Bundle details** expands packing/media/source details without opening the gallery. QR label downloads, CSV Export and PDF Export remain directly visible on every dashboard tab.

Customer and Sales filters (search, category, availability, minimum size, surface and numeric limits) are remembered independently on the same device. Sales also remembers its own dashboard search, packing-list inclusion and sort. Active Sales filters remain visible as removable chips when the filter panel is closed. Shortlists report how many saved bundles match; clearing filters never removes the saved selection. Stock exports are always visible below the tabs.

## Persistent inventory arrival dates

Each Actions run restores the last successfully published catalogue and `data/first_seen.json` before reading Drive. The first-seen ledger is keyed by stable bundle identity and is published with the catalogue, so stateless runners and temporarily absent bundles retain their earliest recorded date. A missing or invalid published catalogue fails the run without replacing the live site. Only the ledger's first-deployment 404 is allowed. Checked-in recovery seeds come from saved real catalogue `addedAt` values and verified source-migration records; unknown dates on legacy bundles remain unknown. This records when a bundle was first seen by the inventory, not a Drive creation or modification date.

Display names remove embedded bundle codes and trailing Honed finish text; those values remain in the code and surface fields. Conflicting source codes remain flagged for review and are not guessed or changed by name cleanup.

## Read-only sales tools

The dashboard reads the published Drive inventory. Sales notes, follow-up statuses/filters and customer visibility switches have been removed because their browser-only state never updated the shared inventory. Legacy saved notes and visibility preferences are ignored; every published bundle remains available to customers, including reserved bundles with their proper status. Shortlists, comparisons, sharing, search/filters, stock checks and QR labels remain functional. Shortlists are explicitly labelled as saved on this device. Drive updates are handled by the existing GitHub Actions workflow.

The direct export toolbar remains visible in Stock, Shortlists and Data checks. **CSV Export** and **PDF Export** use the filtered stock in Stock, the complete saved selection in Shortlists (even if display filters hide some selected bundles), and all published stock in Data checks. The scope and bundle count appear below the buttons. **Download QR labels** keeps its existing all/selected/reserved choices. PDFs are generated locally with bundled jsPDF/Roboto assets, rounded weighted average dimensions, stock totals, reserved labels and clickable customer links. Unknown counts, areas and sizes are never presented as zero stock. PDF export is an inventory summary; it does not need a server or external PDF service.

Run `node tests/inventory-pdf.test.cjs` to check multi-page export, missing data, long names and customer-link validation.

The redundant staff “WhatsApp customer” action was removed because it targeted Lucra’s own business number. Use **Share list link** to send a selection to a customer; customer enquiry buttons still open the correct Lucra contact.


## List recovery and results totals

Customer lists and named sales shortlists offer Undo after a bundle removal or clearing. Undo restores the previous order, keeps bundles added afterward, and restores only identities still present in the current catalogue. A sales action is scoped to its original named list; renaming/deleting a list invalidates that action. The latest removal remains recoverable until dismissed, replaced by a later removal, used, or the page is reloaded. Existing short-lived Undo for customer additions remains, with a single notice shown at a time.

On phones, sales search and native sorting share a row. Bundle count, slab count and area totals are always shown above the results. Filtered totals are labelled; missing data is shown as unknown or as known totals. Shortlist result totals describe displayed rows; CSV/PDF still export the full saved selection. The optional Breakdown retains availability and packing KPIs.

Data checks show source problems first, collapsed passed checks and separate photo diagnostics. Browser loading failures and normal photo/slab-count differences do not inflate source-data issue counts. Affected entries link to their real Drive folders.

Amazonite's authoritative code is **K6269**, confirmed by Lucra on November 2, 2026. The identity-based override leaves its folder ID, stock rows, first-seen date and public QR/share links unchanged. The source workbook still uses A3238, so the mismatch remains flagged until that source is corrected. Rosso Levanto K6222 and Vanilla Ice K5372 have no packing lists in their public folders; those gaps are intentionally left unchanged at Lucra's request.

Run `node --test ui/list-undo.test.cjs` for removal order, subsequent additions, duplicates and catalogue-removal cases.

## Customer interaction fixes (November 2, 2026)

Filter controls transfer between Customer and Sales only when the view changes. Rendering a result count must not move a focused field out of an open phone/tablet filter sheet. The queued sheet-close handler also preserves Sales ownership.

Product headings are real bundle links with a stretched card hit area. Plain click/Enter uses the existing gallery and browser history; modified click/middle-click and copy-link use the browser's native link behavior. Save, photo arrows and retry remain independent buttons. Closing a gallery restores focus to its bundle link.

Quote quantity fields show an advisory, screen-reader-announced warning above known listed stock. Unknown stock is never treated as zero, enquiries remain possible, and the warning follows restored quote quantities after Back/Forward. Run `node --test tests/quote-stock.test.cjs` for boundary, unknown-stock and language checks.

Eight newly confirmed material names are Marble; missing assignments now appear in Sales → Data checks. Publishing checks that the JSON taxonomy and generated browser mapping agree. Stock sync does not guess classifications.

Manual browser regression: enter length and width character by character in one open filter sheet, change availability/sort/surface, apply/reset/reopen; repeat at phone/tablet widths; switch authenticated Sales/Customer repeatedly; open a card by image/title/Enter and in a new tab; close and verify focus; use hearts/Undo and photo arrows independently; enter an above-stock quote, reduce it and restore it via Back/Forward.

## Slab cover orientation

The sync keeps the normal cover selection (named cover or preferred slab near number 5) unless a small Drive preview confirms it is portrait. It checks nearby slabs in the same lot, preferring the next slab number on a tie. The first confirmed landscape slab becomes the cover across the catalogue, sales and print views. The importer limits its search to slab photos. If all alternatives are vertical or unavailable, it keeps the original.

The beta catalogue also checks portrait covers when the card loads. It tries the lot’s remaining slab photos first, then looks for a landscape extra view. If no landscape photo is available, the original stays in place. Browsing a card manually takes priority. Euromosa Garden Production starts with the approved extra view `20261216_214754.jpg` while the original lot still lists that file. An extra cover stays an extra view and does not increase the slab count.

The importer uses Pillow from the project requirements to read preview dimensions and EXIF rotation. It reuses measurements by Drive file ID for seven days, with a 90-second budget for new checks per sync. A different file ID gets a new check. Only the selected cover ID, label and source can change on a lot. Gallery order, direct photo links, individually browsed photos and Drive files are untouched.
