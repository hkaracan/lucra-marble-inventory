# Private slab review

Run this tool from the beta checkout with Python 3, Pillow, Node and curl. Generating contact sheets also needs ImageMagick’s `montage`. No website script loads the tool. Keep the working directory, photographs, decisions, exports and generated page outside Git and outside every web root.

## Resume an existing review

Download the last private `Lucra-Visual-Review.html` and the owner’s latest decisions export. Choose a fresh private directory for a restore. In an existing directory, omit `--restore`. Omit `--decisions` if no decisions exist yet. Use a read-only customer catalogue snapshot.

```sh
work="../private-lucra"
mkdir -p "$work"
curl --fail --silent --show-error https://inventory.lucramarble.com/beta/data/catalogue.json -o "$work/catalogue.json"
python tools/visual-review/review.py "$work/catalogue.json" "$work" \
  --restore ../archive/Lucra-Visual-Review.html \
  --decisions ../archive/Lucra-Visual-Decisions.json --sheets
```

The HTML contains the last generated checkpoint and its evidence. Edits made in the browser stay in that browser until exported. Always keep the latest decisions JSON separately. Restore checks the photo digests. Import decisions before scanning so a changed lot retains its earlier manual choices for comparison. Conflicting imports stop for reconciliation. Prefer the owner’s latest explicit correction.

## First run and subsequent updates

```sh
python tools/visual-review/review.py "$work/catalogue.json" "$work" --sheets
python tools/visual-review/review.py "$work/catalogue.json" "$work" --extra STABLE_ID --sheets
python tools/visual-review/review.py "$work/catalogue.json" "$work" --pick "$work/picks.json" --sheets
python tools/visual-review/review.py "$work/catalogue.json" "$work" --proposals "$work/batch.json"
```

- The first command works with a new empty directory as well. The customer hold, identity and color rules match the site. Stable folder ID takes precedence over current folder ID. A missing or duplicated identity stops the run. Entries no longer listed leave the active queue.
- Each lot is checkpointed in `state.json`. Use only the current `queue.json` and `sheet-ids.json` to identify pending lots. Old sheet files can remain after a batch. A sheet’s first row number is in its filename. Use the row labels for the stable ID and avoid looking at names before visual assessment.
- The index covers the ordered eligible file IDs, positions and available file revision metadata. Changed indexes get fresh samples. Replacements under identical IDs can be invisible in the catalogue. Use `--verify` for a periodic byte check of sampled photos, especially after reuploads. This requests each retained sample again. It cannot detect unmarked edits of unsampled files. A changed fingerprint conservatively requires review, even after re-encoding.
- Sampling normally uses early, middle and late numbered faces. The fallback for legacy folders only considers numbered photo filenames or bundle fronts. Check every frame visually. Exclude overviews, packing lists, extras, repeated views, video, obstructions and shots too small to support a judgment. Compare larger cached originals if needed. Exact byte duplicates are removed. Use `--extra` for up to five samples and `--pick` with a JSON object mapping stable IDs to ordered arrays of 3–5 eligible photo IDs to replace unsuitable samples. Never substitute a different lot. Leave lots with fewer than three usable images pending. Retry failed downloads before sharing a newly generated page.
- Use Codex image understanding directly. Do not send photos or searches to any external analysis service. Evaluate the slab body, ignoring exposure, clamps, labels, wet shine and background. Compare vein weight, movement, density, contrast and fragmentation. Do a second pass on every uncertain or inconsistent lot. Darkness alone is insufficient to rate intensity.
- Each private batch maps stable IDs to proposals with the current evidence version. Use one or more of Fine veins, Bold veins, Brecciated, Cloudy, Linear and Uniform. Subtle means delicate low-contrast movement, Moderate means clearly visible balanced variation and Dramatic means visually dominant veins, contrast or fragmentation. Confidence is High, Medium or Low. The following is a format example only.

```json
{
  "STABLE_ID": {
    "version": "COPY_FROM_QUEUE",
    "patterns": ["Fine veins", "Linear"],
    "intensity": "Subtle",
    "confidence": "Medium",
    "reason": "Thin parallel lines repeat on three faces. One edge is partly obscured."
  }
}
```

## Decisions and integration

Open the generated HTML locally in a browser. Inspect the uncertain queue first, open images to enlarge, approve or adjust the selection and save, or defer. Export after each session. Loading an export checks the evidence version. The tool never writes the catalogue, verified tags, covers, Drive or publishing configuration. A changed photo set drops out of the reviewed set and retains its previous decision separately. Unchanged manual edits are protected from proposal imports.

For an isolated browser preview, clone the stock in memory and apply each active proposal’s `patterns` to `patternTags` and `intensity` to `visualIntensity` on that copy only. Test search, facets, counts, links and detail tags. Discard the copy. No approval is implied by testing. For an explicitly authorized future beta metadata update, use only owner-approved or corrected decisions with a matching version. Merge just `patterns` and `intensity` into the stable lot entry per LOT_TAGS.md, preserving any existing verified fields. Never assign by name or family. Exclude pending, changed, deferred and stale decisions. Future similarity comparisons can use the set of approved patterns, the ordinal intensity and independently verified base and accent colors. Treat missing dimensions of that comparison as unknown.

Run offline regression tests with `python -m unittest discover -s tools/visual-review`.
