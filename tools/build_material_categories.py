"""Validate approved mappings, generate browser data and optional private review reports."""
import argparse
import csv
import hashlib
import re
import json
from collections import Counter
from material_rules import SOURCE, compile_rules, correction_key, resolve
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='Check the generated browser file')
parser.add_argument('--inventory', type=Path)
parser.add_argument('--review-dir', type=Path)
args = parser.parse_args()
config = json.loads(SOURCE.read_text())
rules = compile_rules(config)
# Only the importer needs the private lot correction table.
public = {key: value for key, value in config.items() if key != 'lotOverrides'}
public['rules'] = rules['rules']
content = '// Generated from material-categories.json.\nconst lucraMaterialCategories = ' + json.dumps(public, indent=2) + ';\n'
content += "if (typeof module !== 'undefined' && module.exports) module.exports = lucraMaterialCategories;\n"
target = SOURCE.parent / 'ui/material-categories.js'
if args.check:
    if target.read_text() != content:
        raise SystemExit('Browser mapping is out of date. Run tools/build_material_categories.py.')
else:
    target.write_text(content)
version = hashlib.sha256(content.encode()).hexdigest()[:12]
for filename in ['index.html', 'classic.html']:
    page = SOURCE.parent / filename
    html = page.read_text()
    updated, count = re.subn(r'ui/material-categories\.js\?v=[a-z0-9-]+',
                             'ui/material-categories.js?v=' + version, html)
    if count != 1:
        raise SystemExit(f'Missing or duplicate category script in {filename}.')
    if updated != html:
        if args.check:
            raise SystemExit(f'Category version out of date in {filename}. Run tools/build_material_categories.py.')
        page.write_text(updated)
print(f"Validated {len(rules['materials'])} material assignments across {len(rules['types'])} categories.")
if args.inventory:
    products = json.loads(args.inventory.read_text())['products']
    rows = [dict(folder=p.get('folderName'), block=p.get('code'), **resolve(p, rules), correctionKey=correction_key(p)) for p in products]
    print('Sources:', dict(Counter(r['source'] for r in rows)), 'Categories:', dict(Counter(r['category'] for r in rows)))
    if args.review_dir:
        args.review_dir.mkdir(parents=True, exist_ok=True)
        for name, items in [('material-review', [r for r in rows if r['reason']]), ('material-audit', rows)]:
            with (args.review_dir / (name+'.csv')).open('w', encoding='utf-8-sig',newline='') as out:
                writer = csv.DictWriter(out, fieldnames=['folder','block','normalized','category','source','evidence','reason','correctionKey'])
                writer.writeheader()
                for row in items:
                    writer.writerow({k: "'" + str(v) if str(v).startswith(('=', '+', '-', '@')) else v for k,v in row.items()})
