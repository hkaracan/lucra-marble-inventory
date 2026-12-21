# Material categories

Customer-approved October 7, 2026: the 38 previously unclassified material names are Marble. Bianco Dolomite, Giallo Siena Dolomite and Sunset Dolomite are Dolomite; Silver Travertine Ham (Raw) and Travertine are Travertine; Velluto Onyx and Velluto Onyx Cross Cut are Onyx; Karmania Traonyx is Traonyx.

## How a lot gets its type

The editable source is `material-categories.json`. A normal import recomputes `materialCategory` after applying stable folder migrations. The catalogue, Classic, Sales and Container Builder read that field. For older snapshots, `ui/material-resolution.js` uses the generated browser rules locally.

The owner changed the default to Marble on 21 December 2026. New trade names need no manual entry. The same rules apply to new imports and to older records with a missing category or Other. The browser respects a specific imported decision, including private corrections.

1. A verified correction for the stable lot wins.
2. Read the child folder or, if absent, the material name. Ignore case, accents, separators, leading status markers and recognized block codes. Match full words. Traonyx and Onyx are separate types. A specific type takes priority over Marble, so Onyx Marble is Onyx.
3. Use the full canonical name or an approved alias for spellings such as Sunset Dlomite. Try the longest name before removing trailing finish metadata. Preserve significant numbers and cuts. Two different specific types with no approved resolution stay in Other for review.
4. For names without type words, keep approved family, variant and explicit parent mappings. Otherwise use the configured default, Marble. A new name such as Alpine Mist is immediately searchable under Marble.

The recognized names are Marble, Travertine, Onyx, Traonyx, Dolomite, Granite, Quartzite, Limestone, Sandstone, Basalt, Slate and Quartz. To extend the list, add a category and update the analytics allowlist. The menu only offers types present in the current scope. A shared collection starts at All materials. The private audit records the decision and flags conflicts. The type rule never assigns colors, changes stock or edits a display name.

## Staff review

Keep the report directory outside the published site. Replace the example paths with the current local paths.

```sh
python3 tools/build_material_categories.py --check --inventory /path/to/inventory.json --review-dir /path/to/private-review
```

Open `material-review.csv` for exceptions and `material-audit.csv` for all lots. Compare the folder, block, normalized child, category, matching rule, evidence and reason. Keep sales notes and review decisions out of the generated inventory.

- For a newly approved family, enter its display name and category ID in `materials`. Future blocks and renames follow the child name.
- Point an approved spelling in `aliases`, a specific variant in `variants` or an approved group in `parents` at the exact family name in `materials`.
- For a single exceptional lot, use its full `correctionKey` from the private audit as the key in `lotOverrides` and the approved category ID as the value. The key is derived from the stable folder identity. The browser asset excludes this table. An individual correction takes effect on the next normal import.

Regenerate browser rules and both HTML cache versions, then rerun the report against the same inventory. The generator never connects to Drive.

```sh
python3 tools/build_material_categories.py
python3 tools/build_material_categories.py --check --inventory /path/to/inventory.json --review-dir /path/to/private-review
python3 -m unittest test_material_rules
```

## Approval history

Additional customer-confirmed assignments: Red Travertine → Travertine; Brown Terazzo, Calacatta wave and Diana Royal → Marble.

On November 2, 2026 the owner confirmed Marble for Appennino River, Calacatta Vintage, Caretta Caretta, Euromosa Garden, Luce Marone, Moon Cream, Silver River and Silver Roots.

On November 30, 2026 the owner confirmed Lifora Onyx (including Lifora Onyx Veincut) as Onyx and Tundra Grey Exclusive and Vanilla Beige as Marble. Category matching ignores a leading Sold status word, so Sold Amazonite and Sold Rosso Levanto retain Marble and Sold Karmania Traonyx retains Traonyx. Bundle names, availability, stock totals, identities and customer lists are unchanged.

Customer-confirmed November 30, 2026: Bella Rosa (K6584), discovered during the latest stock refresh, is Marble.

On 21 December 2026 the owner confirmed Marble for Bronz Terra, Ceppo Sicilia, Euromosa Garden Production, Mandorlato, Marine Grey, Star Galaxy, Tundra Grey Light and Violet. The Bronz Terra 2053 and Euromosa Garden Production folder names resolve through explicit aliases. Availability and display names remain independent of type. No color assignment accompanies a type decision.
