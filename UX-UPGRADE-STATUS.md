# Inventory UX upgrade status

Local beta work through 18 December 2026. Phases 1–14 are complete locally. Visual assignments are deferred for staff review.

## Baseline

- The project root is an older working copy without Git metadata. This work uses the clean local beta checkout at `tmp/beta-builder-fix.o2kQ14`, which matched fetched `origin/beta` at `9728c66`. Fetched `origin/main` was `f0ab03f`.
- The separate `release-candidate` checkout contains uncommitted application, server, workflow and inventory changes. Its overlapping application code matched beta before this work. Local inventory snapshots, the preview server and the home-screen icon differed. Existing copies and test artifacts were preserved.
- The Pages workflow on main publishes `/beta/` with the validated snapshot from the same Drive sync that supplies production. The checked-in beta snapshot is older. This upgrade carries no changes to generated inventory, the first-seen ledger, Drive overflow data, sync logs, or publishing workflows.

## Completed

- **Phase 1** standardized customer action styling, focus states, availability colors and the lot, slab and bundle terminology in the affected views. The gallery, My List, comparison, quote forms and Container Builder still use their existing interaction models. The 2D plan retains its dark treatment.
- **Phase 2** replaced the responsive catalogue’s large introduction with a sticky desktop header. My List and Container Builder open while empty. Contact Sales uses the approved quotation email. Catalogue-wide counts, known listed area and update time sit with the heading. Filtered counts show the number of matching lots and available lots near the grid.
- **Phase 3** defaults to three columns on desktop, two on tablet and one on phones. Stored density and sort choices still apply. A saved four-column preference resumes on large desktop screens. Cards use packing-list averages, catalogue finishes and actual media counts, with controls below the photo. Reserved lots show a similar-stock enquiry that opens a WhatsApp draft. Recommended sorting puts recently added available lots first, then other available lots, then reserved lots. Recent lots use the existing 10-day window and sort newest first within it.
- **Phase 4** supports accent-insensitive names, Grey/Gray, Vein Cut/Veincut, curated aliases, spaced block numbers and unambiguous numbers without a prefix. The catalogue labels group-only matches separately. A typo can show a short list of related materials without changing the results. Empty search offers filter clearing and email drafts for Sales.
- Availability, recent stock and sorting are accessible from the toolbar above 720 px and from the Filters sheet on phones. Bookmatching has its own filter and prior Bookmatched surface preferences migrate automatically. Thickness and colour facets only appear when supported by catalogue data.
- **Phase 5** gives the gallery photo and stock panel a 62/38 desktop split. Stock, average dimensions, finish, verified thickness, estimated weight, and purchase actions appear before utility details. Slab photos, extra views and videos have separate sections with counts. The jump selector distinguishes source slab numbers from photo positions. Camera-only sequences use photo positions. Videos link to their Drive files without loading an embedded player.
- The gallery remembers the last viewed photo when reopened from the same card image. If the card photo changed, the gallery opens on the new card image. Closing returns focus and scroll to the catalogue card, including after saving rebuilt the grid.
- **Phase 6** adds a non-sticky desktop My List toolbar with saved stock totals and direct review, compare, share, container and quote actions. The desktop and mobile list dialogs reuse the same actions, and list names persist on leaving the title field. Existing ordering, print, links, and removal undo remain available.
- The customer comparison uses landscape slab photos, aligned stock specifications, photo switching, gallery and quote actions, and the existing container controls. Compare any number of saved lots on desktop and switch between pairs on phones. Removing a comparison column only affects the current comparison. Reopen it to start from the saved list, or add an excluded lot back without leaving the dialog.
- **Phase 7** keeps Container Builder in the desktop header and adds it to the fixed mobile navigation. Both show the number of bundles selected for planning. A stale selection with no bundle estimate displays Review. An empty plan explains the workflow and offers Browse inventory, Add from My List, and Select an inventory lot.
- Add from My List filters the existing lot picker to saved lots for the current session. The lot and quantity still need confirmation through the picker. Configured and shared drafts open the planner directly, with the existing 2D diagram and packing rules.
- **Phase 8** adds a quantity review when starting from My List. Choose one bundle per lot, entire lots, or custom quantities. The preview shows estimated bundles, slabs, area, weight, and which new bundles are placed or still need review or space. Totals label known measurements when data is incomplete. Reserved lots can still be reviewed individually in the planner.
- Add to a saved plan to retain its existing selections, equipment, and partial adjustments. A separate plan stays open for the current session and can be kept with Copy plan link. Direct-add notices report the selected bundle and its estimated contents with View plan and Undo. Quote forms show listed stock and requested slabs separately.
- **Phase 9** shows the active container’s weight and physical capacity above the floor diagram. The physical meter uses the existing eight bundle spaces for 20 ft equipment and estimated floor coverage for 40 ft equipment. Container controls show size and load per container. Selected lots have thumbnails, matching diagram colours, selected quantities, area, estimated weight, and explicit container assignments.
- The lot picker reuses catalogue material and block search. Complete your container recommends extra bundles for the active container using the existing weight and placement checks. Equipment settings and packing assumptions expand on demand. Fit and missing-data messages, unverified route limits, and final logistics approval stay visible in the plan.
- **Phase 10** adds Search to the mobile bottom navigation. Save, WhatsApp, and Request a quote stay at the bottom of the gallery, and container controls sit next to the lot details. Two-column cards show a compact Bundles button that opens a quantity sheet with the existing planner controls. Two-lot comparison also works in phone landscape, with either lot replaceable in place.
- The mobile Container Builder separates Plan, Materials, and Quote. The fixed summary updates with the active container’s placed weight, slabs, and area. The diagram supports touching a bundle or choosing it from the inspection dropdown. Narrow phones can zoom the diagram and swipe sideways. Responsive navigation, gallery actions, and forms account for safe-area insets and the keyboard’s visible viewport.
- **Phase 11** uses one quote form from the gallery, comparison, My List, and Container Builder. Inventory enquiries require an explicit choice per lot for the entire lot, a slab count, an estimated bundle count where available, or an undecided quantity. The form shows stock separately and flags slab requests above the listed count. A name and valid email address or WhatsApp number are required. Delivery city or country is required for a container quote, and company, address, project information, and notes are optional.
- Container enquiries carry the plan’s quantities and placement status. The draft link uses the delivery destination entered in the quote and preserves the saved planner draft. Email and WhatsApp open drafts that customers send themselves. Contact Sales appears below the catalogue and in empty results using the existing Lucra address.
- The responsive layout is the default entry point. The opt-in Classic layout retains its original navigation and shares the updated cards and stock summary. Cards display thickness only if a positive numeric `thicknessMm` field is supplied by the source. The current snapshots have no verified thickness.

## Pre-Phase 12 fixes

- Phones retain the logo, search, material row and density controls above the inventory. The Filters button counts applied availability and sort choices. Other shows lots without an approved material category and keeps them in All. Sales still lists those names for review.
- Search preserves numbers in names alongside spaced block codes. Shared lists resolve both current and stable folder IDs, remove duplicate aliases and preserve the original order and missing entries.
- The importer reads the existing multiline workbook and ruled PDF formats and recognizes extensionless Drive videos. Photos alone never establish slab quantities. The catalogue also handles older snapshots that used photo counts, marks incomplete totals and omits a combined weight when any area is missing.
- An offline replay against the 18 December 2026 snapshot contained 66 lots, including ten under Other. It recovered 11 videos and 588.85 m² from two existing packing lists. Three lots still had no packing figures and remained open for enquiries. Recheck the current snapshot before release.
- The importer can be reviewed separately. Main supplies the validated inventory for both published sites. The beta UI alone cannot publish new quantities or media. No generated inventory or release workflow was changed.

## Phase 12

- [Lot status and visual tags](LOT_TAGS.md) describes the verified assignment file, template and read-only validation. The stable identity is independent of the generated snapshot. Unconfirmed visual fields are blank. No visual tags were assigned to real lots.
- The owner confirmed only Euromosa Garden Production as In production. K5955 stays Available. The 66-lot snapshot yields 55 available, 10 reserved and one in production. Customers can enquire about timing and quantities. The production lot stays outside container estimates and can be saved and shared.
- The catalogue and Classic share the availability and visual filters. The customer gallery and comparison show visual attributes only when present. The header and search layout are retained.
- Local Chrome checks covered phone and desktop status filters, a two-lot shared link, quote text, staff view switching with a simulated session, and Classic. Temporary test assignments exercised combined colour, pattern, intensity, category, availability, search and reset behaviour. Browser tests and examples are separate from catalogue assignments.

## Phase 13

- Saving a lot updates its own control, My List and the gallery. Filtering retains cards for matching lots. The catalogue discards removed cards and rebuilds rows on inventory, language or sharing changes. Customer searches no longer generate hidden staff rows.
- The website fetches inventory JSON once. Opening a local HTML file still loads the embedded snapshot script. A loading message and reserved space for inventory statistics keep the controls steady during startup.
- The grid measures one card for responsive photo sizing. It prioritizes the first row and loads the rest on demand. The gallery preloads only adjacent photos in the same section with a four-image limit. Slow connections and data saver skip preloading. Closing the gallery releases its image and preload references.
- The planner reuses unchanged picker options and avoids an extra calculation when restoring a partial bundle. The changes leave packing logic, stock and capacity limits intact.
- The filters, comparison, drawer controls and footer have clearer labels, focus behaviour and contrast. The gallery returns focus to the originating lot even when WebKit leaves the clicked button unfocused. Reduced motion skips the departing bundle animation.
- A local Chrome comparison used the same 66-lot snapshot and 12 alternating saves and removals at each width. At 390 px the median time through synchronous layout fell from 30.4 ms to about 2.3 ms. At 1366 px it fell from 31.1 ms to 1.3 ms. The 792 card replacements dropped to zero at each width. This measures a local interaction with cached or unavailable media, excluding network and paint time. It does not predict real device load times.

## Earlier verification

- Passed 67 Node tests, 46 Python tests and the material taxonomy check. Chrome covered ten viewports from 320 × 568 to 2560 × 1440, including landscape, with a separate 320 px two-column check. At 1366 × 768 the first photo started at 343 px, down from 710 px on the same checkout. Across tested desktop sizes it started at 341–346 px.
- Browser checks covered density and sort persistence, search and filters, photo navigation and gallery keyboard focus, direct and shared links, empty My List, Save, quote opening, reserved enquiries, bundle selection, and the integrated planner and quote at 390 px and 1440 px. Staff filter ownership was exercised with a simulated session. Live sign-in, remote media delivery and Safari/Firefox remain unverified.
- Phase 4 browser tests used the locally saved 60-lot snapshot and checked duplicate numeric codes, keyboard suggestions, combined filters, reload and legacy preference restoration, Classic, touch swipes, and successful retry of a cached slab photograph. Optional facets were tested with fixtures.
- Phase 5 Chrome checks covered a 1366 px desktop, two phone widths, landscape, two tablet widths, and Classic. Verified jump controls, media sections with real counts, zoom, fullscreen, swipe, saved lots, quote drafts, add to container, focus and photo resume, comparison return, copy, print preparation, and Drive and QR link markup. Video links were checked locally. Live Drive playback and device-camera QR scans remain unverified.
- Phase 6 Chrome checks covered the list toolbar, naming and order after reload, share URL order, print preparation, removal undo, two-column mobile comparison, differences-only rows, gallery return, and adding a bundle from comparison with undo. Optional thickness and incomplete-stock totals were tested with fixtures.
- Phase 7 Chrome checks covered the 320 px and 390 px mobile navigation, phone landscape, a 1024 px tablet, desktop and Classic. Verified empty-plan routes, saved-lot picker scope, restored equipment settings, stale inventory references, selected bundle counts, and direct Container Builder links.
- Phase 8 Chrome checks covered desktop, tablet, phones down to 320 px and phone landscape. Verified quantity presets, partial and incomplete stock, reserved lots, separate and saved plans, reconfirmation after a draft change, direct add and undo, and live quote totals. A large-selection check exercised background calculation, switching presets before completion, and saving a multi-container plan.
- Phase 9 Chrome checks covered desktop, tablet, Classic, phone landscape and widths down to 320 px. Verified 20 ft bundle-space and 40 ft floor meters, over-limit feedback, diagram colour matching, lot search, missing packing and reserved-stock warnings, tab switching, and placement in the intended container after quick-add.
- Phase 10 Chrome checks covered 320 px and 390 px phones, 844 × 390 landscape, tablet and desktop regressions. Verified search focus, separate filters, gallery and quote actions, two-column quantity and undo, mobile planner tabs and summary updates, diagram touch inspection and zoom, and landscape comparison. Keyboard resizing and landscape safe-area insets were simulated. Native iOS and Android keyboard, notch, and browser-toolbar behaviour remain unverified on physical devices.
- Phase 11 Chrome checks covered desktop, 320 px and 390 px phones, phone landscape, tablet, and Classic. Verified all quantity modes, contact validation, optional fields, history restoration, plan destination and quantities, and both Contact Sales entry points. Email and WhatsApp handoffs were intercepted to check the draft contents without sending.
- Local browser checks use saved inventory and locally cached product photos when available. Missing cached photos exercise the existing fallback. Enquiry actions are intercepted so no messages are sent.

## Search data and follow-up

- Maintain spelling aliases in `ui/material-search-aliases.js`. Add equivalent spellings in groups and keep distinct cuts or finishes separate. This configuration affects search only.
- No verified `thicknessMm` or `colourTags` values are present in the audited stock snapshots, so those filters are hidden. The thickness filter uses a positive numeric measurement in millimetres. Colour uses explicit per-lot tags and does not infer tags from names.
- Finish abbreviations requiring Lucra confirmation include `L.F.` in Arabescato Imperiale K6235, `K.Ç` (normalized as `K.c`) in Marine Grey K6202, and `HTL` in the source finish for Nimbus White Veincut K6169. The finish filter omits those abbreviations and keeps verified finishes from the same lots.
- Empty-state help uses the existing Lucra quote email and opens a draft.

## Phase 14

- All 79 Node and 52 Python tests passed. The taxonomy validated 64 assignments. The local 66-lot replay still has 55 available, ten reserved and one in production. All colour, pattern and intensity fields are empty.
- Chrome 159, Playwright WebKit 26.5 and Firefox 153 passed the responsive layout checks at 320 × 568, 390 × 844, 430 × 932, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900 and 2560 × 1440. The phone and desktop journeys at 390 and 1440 px covered search, filters, saved lots, gallery navigation, returning focus, comparison, draft validation, shared lists and reopening a multi-container link in a clean session. A shared plan left that session’s local draft untouched.
- Additional fixture checks exercised duplicate codes, photo retry, touch swipes, list reordering, quote modes, quantity warnings, restored drafts, undo, reserved and incomplete stock, equipment, payload limits, large selections and multiple containers. The harness intercepted email, WhatsApp and clipboard actions. No sales messages were sent.
- The older 55-lot inventory passed the Chrome regression run. Both HTML entry points opened from local files with external requests blocked. A separate local Chrome preview read public thumbnails and fonts. The first visible row loaded photos at all nine sizes.
- Chrome accessibility scans with axe-core 4.14.1 reported no violations on 27 tested views and states using WCAG A and AA rules through 2.2. These automated checks and keyboard tests do not certify conformance. Staff view switching used a simulated local session. Physical iOS and Android devices, Safari itself, assistive technology, real staff sign-in, live video playback and physical QR scanning still need manual verification.

### Repeat the core browser checks

Use Node with Playwright and the selected browser binaries available. The optional script serves local files through intercepted browser requests and blocks outgoing traffic. With no environment variables it uses the tracked inventory. The fixture must include available K6235 and a second plannable lot. The Euromosa check runs when its production entry is present.

```sh
node tools/verify-journeys.cjs chrome webkit firefox
```

Set `INVENTORY` to another snapshot path, `PHOTO_CACHE` to a local cache folder or `SCREENS` to a separate screenshot directory as needed. The script exercises photo fallback for files missing from the cache. These checks require no changes to the website runtime, Drive, or publishing workflow.

## Local buyer review, 21 December 2026

The local worktree starts at beta `6a39caa`. Main and beta have different sync and publishing histories. The buyer changes keep the existing publishing workflow, authentication, container calculations and stock sources. Review the import changes against main's current parser before any future release. No release was performed.

- The validated 05:29 UTC snapshot contains 66 lots with 3,028 known slabs. There are 54 available, 11 reserved and one in production. The owner confirmed the eight remaining families as Marble, including Star Galaxy. All names now resolve. There are 55 Marble, 4 Dolomite, 3 Onyx, 2 Travertine and 2 Traonyx. Future names follow the type word or default to Marble. See MATERIAL_CATEGORIES.md for exceptions.
- The owner approved all 53 material palettes, covering 66 of 66 lots. The catalogue uses the verified family entries in lot-tags.json. Typed searches include accents automatically. Base matches appear before accent-only matches under every sort. Manual swatches can still filter by base alone. The separate 12-lot reference uses its own colours. Verified thickness is absent in the current stock.
- When no verified colour matches, search can show names that contain the colour word. It labels these results as unverified. The active grid view has a dark fill. A shortcut filters available stock where space permits. An active sort has its own reset. Cards show average dimensions and bookmatching when known. Phone scrolling reserves space for the bottom navigation. Empty results have a single contextual sales link.
- The responsive catalogue puts search and Filters together. Material shortcuts scroll on small screens and hide during a search. The desktop row also holds the summary and grid density buttons. Filters retains the material menu, removable search terms, availability, sorting and optional colour swatches. Clearing text preserves manual choices. Classic keeps its original navigation.
- The buyer journeys cover a Travertine search combined with a matching material and name sort, clearing just the search, and changing viewport with the filters open. Fitting slab counts come from packing rows and allow rotation. Partial results stay separate. My List, quotes and planning retain lot totals.
- Cards keep one-tap container addition below the block code. Bookmarks save lots. The desktop gallery Save action works when the adjacent container control is empty. Photo sharing and gallery inquiries preserve the selected image file ID. A missing reference has explicit recovery options.
- Local checks covered Chrome, WebKit and Firefox, simulated staff switching and the private Worker build. Outgoing contacts were intercepted. Real staff sign-in, physical phones, Safari itself, assistive technology, physical QR scans, live video playback and actual message delivery remain unverified.

Use the extracted Stock directory for the additional buyer journeys. The scripts serve fixtures through local Playwright interception. Keep the reference assets and CSV reports outside the site.

```sh
node --test tests/*.test.cjs ui/*.test.cjs .cloudflare/worker.test.mjs
python3 -m unittest
python3 tools/build_material_categories.py --check --inventory /path/to/inventory.json
node tools/lot-tags.cjs --check --inventory /path/to/inventory.json
INVENTORY=/path/to/inventory.json node tools/verify-journeys.cjs chrome webkit firefox
INVENTORY=/path/to/inventory.json STOCK_REFERENCE=/path/to/Stock node tools/verify-buyers.cjs chrome webkit firefox
```
