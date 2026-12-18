# Material categories

Customer-approved October 7, 2026: the 38 previously unclassified material names are Marble. Bianco Dolomite, Giallo Siena Dolomite and Sunset Dolomite are Dolomite; Silver Travertine Ham (Raw) and Travertine are Travertine; Velluto Onyx and Velluto Onyx Cross Cut are Onyx; Karmania Traonyx is Traonyx.

`material-categories.json` is the source of truth. It is separate from generated inventory data and is never rewritten by stock syncing. Assignments apply to every bundle with the canonical material name. Parent folder names are not used to guess the category.

To add or correct a material, edit its entry in `materials`, then run:

```
python3 tools/build_material_categories.py
python3 tools/build_material_categories.py --check
```

Publish the JSON and generated `ui/material-categories.js` together and update its cache version in `index.html`. Unconfirmed names appear in both Other and All and remain flagged for review in Sales mode. Other is a filter over the current inventory. It makes no assignment in the approved material file. The filter disappears when every name has an assignment and a saved Other selection then falls back to All. Case and whitespace differences are normalized, and the existing Sunset Dlomite name alias is respected.

Category selection combines with the existing availability, search, dimensions and surface filters. Phones show availability in Filters. Larger screens also show it in the toolbar. Reset filters clears the category too. Personal category choices are remembered; opening a shared collection starts at All so the entire shared collection is visible.

The classic layout, inventory synchronization, quote/share/print actions and saved collection membership are unchanged. Revert the category feature's merge commit with `git revert -m 1 <merge-sha>` to undo the feature independently.

Additional customer-confirmed assignments: Red Travertine → Travertine; Brown Terazzo, Calacatta wave and Diana Royal → Marble.

Customer-confirmed November 2, 2026: Appennino River, Calacatta Vintage, Caretta Caretta, Euromosa Garden, Luce Marone, Moon Cream, Silver River and Silver Roots are Marble. Future unmapped names remain under All and Other and are listed in Sales → Data checks.

Customer-confirmed November 30, 2026: Lifora Onyx (including Lifora Onyx Veincut) is Onyx; Tundra Grey Exclusive and Vanilla Beige are Marble. Category matching ignores a leading Sold status word, so Sold Amazonite and Sold Rosso Levanto retain Marble and Sold Karmania Traonyx retains Traonyx. This normalization applies only to category matching; bundle names, availability, stock totals, identities and customer lists are unchanged. Unknown materials still require an explicit assignment.

Customer-confirmed November 30, 2026: Bella Rosa (K6584), discovered during the latest stock refresh, is Marble.
