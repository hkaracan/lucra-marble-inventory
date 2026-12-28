"""Build an offline review outside the checkout. Never write catalogue or site files."""
import argparse
import base64
import hashlib
import io
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PATTERNS = ['Fine veins', 'Bold veins', 'Brecciated', 'Cloudy', 'Linear', 'Uniform']
INTENSITIES = ['Subtle', 'Moderate', 'Dramatic']
LEVELS = ['Low', 'Medium', 'High']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def digest(value):
    return sha(json.dumps(value, sort_keys=True).encode())


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def save(path, data):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf8')
    temp.replace(path)


def catalogue(source):
    # Exactly the customer hold, stable identities and colour inheritance used by beta.
    js = """
      const m=require('./ui/lot-metadata.js');
      const family=require('./ui/material-resolution.js').resolver(require('./ui/material-categories.js')).family;
      const stock=m.customerSnapshot(JSON.parse(require('fs').readFileSync(0,'utf8')));
      stock.products=m.apply(stock.products,require('./lot-tags.json'),family);
      process.stdout.write(JSON.stringify(stock));
    """
    data = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT, input=source.read_bytes()))
    ids = [identity(p) for p in data['products']]
    if len(set(ids)) != len(ids) or not all(valid_id(i) for i in ids):
        raise ValueError('Resolve missing or duplicate lot identities before review')
    return data


def identity(p):
    return p.get('stableFolderId') or p.get('folderId')


def valid_id(key):
    return isinstance(key, str) and re.fullmatch(r'[a-zA-Z0-9_-]+', key)


def ordered(p):
    candidates = {}
    for img in p.get('images', []):
        n = img.get('number')
        if isinstance(n, int) and (img['name'].isdigit() or re.search(r'\.(jpe?g|heic|png|webp)$', img['name'], re.I)):
            candidates.setdefault(n, img)
    if not candidates:
        # Some legacy slab files are numbered "K6533 - 35" or dry bundle faces.
        # These still require visual confirmation before recording any proposal.
        prefix = re.escape(p.get('code') or '')
        for img in p.get('extraImages', []):
            name = img['name'].strip()
            match = re.fullmatch(r'(?:' + prefix + r'\s*-\s*|Bundle\s+)?(\d+)\s*(?:\(1\))?\s*\.(?:jpe?g|heic|png)', name, re.I)
            dry = re.fullmatch(r'Bundle\s+\d+\s*\(\s*(\d+)\s*Dry\s*\)\s*\.jpg', name, re.I)
            if dry or match:
                candidates.setdefault(int((dry or match)[1]), img)
    return [img for _, img in sorted(candidates.items()) if valid_id(img.get('fileId'))]


def sample(seq, cover, extra=False):
    last = len(seq) - 1
    if last < 5:
        return seq if extra or last < 3 else [seq[0], seq[round(last / 2)], seq[-1]]
    pos = [round(last * x) for x in ([.08, .28, .50, .73, .92] if extra else [.08, .50, .92])]
    first = next((i for i, im in enumerate(seq) if im['fileId'] == cover), None)
    if first is not None and first <= last * .17:
        pos[0] = first
    return [seq[k] for k in sorted(set(pos))]


def fetch(im, cache, refresh):
    fid = im['fileId']
    path = cache / (fid + '.jpg')
    if refresh or not path.exists():
        url = 'https://drive.google.com/thumbnail?id=' + fid + '&sz=w700'
        result = subprocess.run(['curl', '--proto', '=https', '--proto-redir', '=https',
                                 '-fsSL', '--max-time', '25', '--retry', '1',
                                 '--max-filesize', '1500000', url], capture_output=True)
        if result.returncode:
            return None
        data = result.stdout
    else:
        data = path.read_bytes()
    try:
        picture = Image.open(io.BytesIO(data))
        if picture.format not in ['JPEG', 'PNG', 'WEBP']:
            return None
        picture.verify()
    except (OSError, ValueError, SyntaxError):
        return None
    fingerprint = sha(data)
    # Content-addressed copies protect previously reviewed photos during a failed refresh.
    target = cache / (fingerprint + '.jpg')
    if not target.exists():
        target.write_bytes(data)
    if refresh or not path.exists():
        path.write_bytes(data)
    return dict(fileId=fid, name=im['name'], digest=fingerprint, mime=Image.MIME[picture.format])


def validate(proposal, decision=False):
    patterns = proposal['patterns']
    if not patterns or len(set(patterns)) != len(patterns) or not set(patterns) <= set(PATTERNS):
        raise ValueError('Invalid patterns')
    if proposal['intensity'] not in INTENSITIES:
        raise ValueError('Invalid intensity')
    if decision:
        if proposal['status'] not in ['approved', 'corrected', 'deferred']:
            raise ValueError('Invalid decision')
    elif proposal['confidence'] not in LEVELS or not proposal['reason'].strip():
        raise ValueError('Missing confidence or rationale')


def apply_rows(state, changes, decision=False):
    for key, change in changes.items():
        row = state['rows'][key]
        if row['version'] != change['version'] or key not in state['active']:
            raise ValueError('Stale evidence for ' + key)
        validate(change, decision)
        if row.get('retry') or len({x['digest'] for x in row['photos']}) < 3:
            raise ValueError('At least three distinct slab photos are required')
        if decision:
            if not row.get('proposal'):
                raise ValueError('No proposal to review')
            incoming = {k: change[k] for k in ['patterns', 'intensity', 'status']}
            if row.get('decision') and row['decision'] != incoming:
                raise ValueError('Conflicting manual decisions for ' + key)
            row['decision'] = incoming
        else:
            if row.get('decision'):
                raise ValueError('Protecting a manual decision for ' + key)
            row['proposal'] = {k: change[k] for k in ['patterns', 'intensity', 'confidence', 'reason']}


def restore(file, cache):
    html = file.read_text(encoding='utf8')
    def section(key):
        return json.loads(html.split('<script type="application/json" id="' + key + '">', 1)[1].split('</script>', 1)[0])
    state = section('snapshot')
    images = dict(re.findall(r'<script type="application/octet-stream" data-photo="([a-f0-9]{64})">([^<]+)</script>', html))
    for row in state['rows'].values():
        for im in row['photos']:
            if not valid_id(im['fileId']):
                raise ValueError('Bad file ID')
            if im['digest'] not in images:
                continue
            data = base64.b64decode(images[im['digest']])
            if sha(data) != im['digest']:
                raise ValueError('Incomplete photo archive')
            for name in [im['digest'], im['fileId']]:
                (cache / (name + '.jpg')).write_bytes(data)
    return state


def page(state, cache, dest):
    images = {}
    for key in state['active']:
        for im in state['rows'][key]['photos']:
            h = im['digest']
            if not re.fullmatch('[a-f0-9]{64}', h):
                raise ValueError('Invalid fingerprint')
            data = (cache / (h + '.jpg')).read_bytes()
            if sha(data) != h:
                raise ValueError('Cached evidence changed')
            images[h] = base64.b64encode(data).decode()
    html = (HERE / 'review.html').read_text(encoding='utf8')
    evidence = '\n'.join(f'<script type="application/octet-stream" data-photo="{h}">{data}</script>'
                         for h, data in images.items())
    html = html.replace('@@PHOTOS@@', evidence).replace('@@STATE@@',
        json.dumps(state, ensure_ascii=False).replace('<', r'\u003c'))
    dest.write_text(html, encoding='utf8')


def sheets(rows, cache, work):
    # No trade names on the sheets. Reference the exact pending IDs in queue.json.
    for start in range(0, len(rows), 5):
        batch = rows[start:start + 5]
        width = max(len(r['photos']) for r in batch)
        parts = []
        for i, row in enumerate(batch, start + 1):
            parts += ['(', '-size', '44x245', 'xc:white', '-gravity', 'center', '-pointsize', '20',
                      '-font', 'DejaVu-Sans', '-fill', '#142840', '-annotate', '0', str(i), ')']
            for col in range(width):
                name = str(cache / (row['photos'][col]['digest'] + '.jpg')) if col < len(row['photos']) else 'null:'
                parts += ['(', name, '-auto-orient', '-thumbnail', '410x240', '-background', 'white',
                          '-gravity', 'center', '-extent', '412x245', ')']
        subprocess.run(['montage', '-tile', str(width + 1) + 'x', '-geometry', '+1+2', *parts,
                        '-quality', '92', str(work / f'pending-{start+1}.jpg')], check=True)


def scan(p, prior, cache, args, pool):
    seq = ordered(p)
    source = digest([(x['fileId'], x.get('number'), x.get('modifiedTime'), x.get('md5Checksum')) for x in seq])
    meta = dict(name=p['name'], code=p.get('code'), base=p['baseColour'], veins=p['veinColours'])
    same = prior.get('source') == source
    key = identity(p)
    picks = args.picks.get(key)
    if picks:
        by_id = {img['fileId']: img for img in seq}
        if not 3 <= len(picks) <= 5 or len(set(picks)) != len(picks) or not set(picks) <= by_id.keys():
            raise ValueError('Pick 3–5 different eligible slab files for ' + key)
        chosen = [by_id[fid] for fid in picks]
    elif same and not args.verify and key not in args.extra and not prior.get('retry'):
        return {**prior, **meta}
    elif same and prior.get('photos') and key not in args.extra and not prior.get('retry'):
        by_id = {img['fileId']: img for img in seq}
        chosen = [by_id[x['fileId']] for x in prior['photos']]
    else:
        chosen = sample(seq, p.get('thumbnailFileId'), key in args.extra or len(prior.get('photos', [])) > 3)
    photos, seen = [], set()
    refresh = args.verify or bool(prior and not same)
    def collect(im):
        if im and im['digest'] not in seen:
            seen.add(im['digest'])
            photos.append(im)

    batch = list(pool.map(lambda img: fetch(img, cache, refresh), chosen))
    for im in batch:
        collect(im)
    # Never silently substitute an unavailable file. For byte duplicates try
    # nearby eligible slab positions, with bounded work for repeated uploads.
    retry = None in batch
    if not picks and not retry and len(photos) < len(chosen):
        unused = [img for img in seq if img not in chosen]
        for img in unused[:5]:
            collect(fetch(img, cache, refresh))
            if len(photos) == len(chosen):
                break
    if retry and prior.get('photos'):
        return {**prior, **meta, 'retry': True}
    version = digest([source, [x['digest'] for x in photos]])
    row = {**meta, 'source': source, 'version': version, 'photos': photos, 'retry': retry}
    if version == prior.get('version'):
        return {**prior, **row}
    previous = prior.get('decision') or prior.get('previousDecision')
    if previous:
        row['previousDecision'] = previous
    return row


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('inventory', type=Path)
    parser.add_argument('private_directory', type=Path)
    for flag in ['restore', 'proposals', 'decisions', 'pick']:
        parser.add_argument('--' + flag, type=Path)
    parser.add_argument('--extra', nargs='+', default=[])
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--sheets', action='store_true')
    args = parser.parse_args()
    args.picks = read(args.pick) if args.pick else {}
    work = args.private_directory.resolve()
    if work == ROOT or ROOT in work.parents:
        raise ValueError('Choose a private directory outside the repository')
    cache = work / 'images'
    cache.mkdir(parents=True, exist_ok=True)
    path = work / 'state.json'
    if args.restore and path.exists():
        raise ValueError('Restore into a new private directory')
    stock = catalogue(args.inventory)
    state = restore(args.restore, cache) if args.restore else read(path) if path.exists() else {'rows': {}}
    if args.decisions:
        apply_rows(state, read(args.decisions), True)
    state.update(syncedAt=stock.get('syncedAt'), active=[identity(p) for p in stock['products']])
    if not (set(args.extra) | set(args.picks)) <= set(state['active']):
        raise ValueError('Unknown lot in --extra or --pick')
    with ThreadPoolExecutor(4) as pool:
        for lot in stock['products']:
            key = identity(lot)
            prior = state['rows'].get(key, {})
            row = scan(lot, prior, cache, args, pool)
            if row != prior:
                state['rows'][key] = row
                save(path, state)
    if args.proposals:
        apply_rows(state, read(args.proposals))
    save(path, state)
    pending = {k: state['rows'][k] for k in state['active'] if not state['rows'][k].get('proposal')}
    retry = [k for k in state['active'] if state['rows'][k].get('retry')]
    save(work / 'queue.json', pending)
    print(len(state['active']), 'lots,', len(pending), 'pending,', len(retry), 'incomplete downloads')
    if args.sheets:
        ready = [k for k, row in pending.items() if row['photos'] and not row.get('retry')]
        save(work / 'sheet-ids.json', {str(i): k for i, k in enumerate(ready, 1)})
        sheets([pending[k] for k in ready], cache, work)
    if retry:
        raise SystemExit('Retry failed photo downloads. Retained previous evidence for ' + ', '.join(retry))
    page(state, cache, work / 'Lucra-Visual-Review.html')


if __name__ == '__main__':
    main()
