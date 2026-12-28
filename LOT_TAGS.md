# Lot status and visual tags

The catalogue uses [lot-tags.json](lot-tags.json) for confirmed lot details. Keep this file separate from the generated inventory and the approved [material categories](material-categories.json). The importer, folder names, sharing permissions and upload process stay the same.

## Availability

Every lot has one availability status. Recently added is a separate way of browsing by arrival date.

- **Available** is the default for lots without any of the statuses below.
- **Upcoming** marks lots sold by Lucra outside current stock. The site recognises a leading Z followed by a numbered position in the source folder, such as Z04 - K2015. It checks the marker after each sync. Customers can save, compare, share and request quotes. Upcoming lots are excluded from available counts and container plans. Existing reservations and explicit production assignments take priority.
- **Reserved** follows the existing reservation in the inventory. It takes priority over a production flag and keeps the existing reservation confirmation process.
- **In production** is an explicit owner decision for one lot. Customers can save, compare, share and request a quote. These lots do not count as available or enter container plans. A saved plan with a production lot flags it for review and retains its reference. No delivery date is inferred.

The initial production entry is **Euromosa Garden Production**. **Euromosa Garden K5955** remains available. When production finishes, remove the `inProduction` property after confirmation. Keep verified visual fields if present. If the flag was the only property besides the ID and verification, remove that entire entry. Rebuild the browser data as described below. No Drive edit is needed.

The catalogue capitalises each word of the material name for display. Bluetta Iceberg takes its name from the parent and retains the actual block number and bundle range. Source folders and stable IDs stay unchanged.

## Review a lot

Use the review workbook or a current inventory snapshot. The workbook links to public galleries. Availability in the sheet reflects local beta at the time of review. The public label may differ until release.

1. Check the block and photos for that exact lot. Two lots of the same material can look different.
2. Leave uncertain or deferred fields empty. A lot can have several colours and patterns and at most one intensity.
3. Select Verified in the Review column only after checking the values. Review only the entries you want to publish. The workbook is a private checklist. Editing it cannot update the site.
4. For each verified row, copy its stable folder ID and confirmed attributes to `lot-tags.json`. Keep notes, draft values and staff details out of that public file.

| Field | Choices |
| --- | --- |
| Base colours | White, Black, Grey, Beige, Brown, Green, Red, Blue, Yellow, Gold, Multicolour |
| Veins and accents | Any base colour, plus Almond, Amber, Bronze, Burgundy, Caramel, Charcoal, Copper, Cream, Honey, Ivory, Peach, Pink, Purple, Rust, Silver, Tan, Taupe, Terracotta and Violet |
| Patterns | Fine veins, Bold veins, Brecciated, Cloudy, Linear, Uniform |
| Visual intensity | Subtle, Moderate, Dramatic |

## Maintain the catalogue

Copy the shape below for a confirmed row. This is an example with a fictitious ID. Remove unused fields and replace the sample values. For a production-only entry, use the existing record in `lot-tags.json` as the template.

```json
{
  "id": "EXAMPLE_ONLY",
  "verified": true,
  "baseColour": "White",
  "veinColours": ["Grey"],
  "patterns": ["Linear", "Fine veins"],
  "intensity": "Moderate"
}
```

Use the exact `stableFolderId` when present. Otherwise use `folderId`. Omit the link prefix `drive-`. The ID stays stable through a recorded folder migration. Never match by name or row number. An ambiguous ID receives no manual assignment. Validate against a current snapshot to detect collisions, stale IDs and reservation conflicts. The checked-in snapshot can be older than the site.

From the repository root, replace the example inventory path with a recent local copy.

```sh
node tools/lot-tags.cjs --inventory /path/to/current/inventory.json
node tools/lot-tags.cjs --check --inventory /path/to/current/inventory.json
node --test tests/*.test.cjs ui/*.test.cjs
```

The first command validates the list, generates `ui/lot-tags.js` and updates the script version in both HTML entry points. The check is read-only. Without an inventory path, validation checks the vocabulary and generated files only. Review and commit these files together. There is no automatic publishing step.

## Approve a colour once

Generate the private exception sheet from a validated inventory. Keep the output directory outside the published site.

```sh
node tools/lot-tags.cjs --check --inventory /path/to/inventory.json --review-dir /path/to/private-review
```

`color-review.csv` groups missing lots by family, ordered by number of lots and then known slabs. The English words in the cue column are unverified. Use the approval columns for staff review. Only the entries saved to `lot-tags.json` affect the catalogue.

After staff review, a family record can cover several blocks. Add an ID record for an unusual block. These example names and values are fictitious.

```json
[
  {"family":"Example Stone","verified":true,"baseColour":"Grey","veinColours":["White"]},
  {"id":"EXAMPLE_ONLY","verified":true,"baseColour":"Beige"}
]
```

A verified block's colour assignment replaces the family's colours as a set. Omit unknown veins. If a lot already has a production or pattern entry, add confirmed colour fields to that same entry. Legacy `colours` and `colourTags` stay visible in details. They have no base or vein role until explicitly reviewed, and prevent automatic family or folder assignments on that lot.

A whole-word folder rule requires explicit approval, for example `{"verified":true,"folderColour":"Grey","excludeFamilies":["Example Stone"]}`. Use canonical names in the exception list. It applies only after lot and family checks, when exactly one distinct English colour is present. No such rule is enabled initially. Translations are search aliases only.

Typed colour searches automatically include accents. Base matches appear first, then lots matching only by vein colour. The selected sort applies inside each group. A lot matching several colours appears once, with a base match taking priority. Manual swatches filter by base unless the vein option is enabled. Manual filters still narrow typed search results. Patterns and intensity remain separate filters. After each edit, run the generation and validation commands above, then regenerate the review sheet to check coverage.

## Temporary customer hold

The customer catalogue excludes Bluetta Iceberg by material name, including numbered children of the group. It remains in the full inventory used by sales. The hold is independent of availability and does not change Drive. Remove the name from customerHolds in ui/lot-metadata.js in both branches and update the matching tests and asset versions to relist it.

The scheduled deployment builds data/catalogue.json from the validated inventory before staging beta. This controls product listings only. The full source snapshot used by sales and pre-existing Drive links retain their original access settings.

## Sold lots awaiting loading

A standalone word “Sold” in the lot name or original bundle folder marks that lot as sold, including a suffix after the block code. Matching ignores case and accepts spaces, dashes, underscores and parentheses. “Unsold” does not match. A parent folder, packing list or photo name alone cannot mark a lot sold.

The catalogue reads the original names on every refresh. The public label omits the marker, while the source folder and stable ID stay unchanged. Sold takes precedence over Reserved, Upcoming and In production. Sold lots stay visible for reference but are excluded from quotes, availability and new container loads. Previously saved plans flag them for review. Removing the marker restores normal status handling on the next sync.
