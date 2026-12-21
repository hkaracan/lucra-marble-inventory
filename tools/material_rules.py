"""Child-folder classification. Evidence is for local review only."""
import hashlib
import json
import re
import unicodedata
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / 'material-categories.json'
# These expressions are shared with the browser fallback for older snapshots.
RULES = {
    'status': r'^(?:(?:sold|reserved|reseved) +)+',
    'block': r'\b[aklm][0-9]+\b',
    'metadata': r' (?:honed|polished|bookmatched|brushed|leather)$',
}


def normalize(text):
    text = unicodedata.normalize('NFKD', text or '').lower().replace('ı', 'i')
    text = ''.join(c for c in text if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', text).strip()


def correction_key(lot):
    """Do not add folder identifiers to the public configuration file."""
    identity = lot.get('stableFolderId') or lot.get('folderId')
    return hashlib.sha256(identity.encode()).hexdigest() if identity else ''


def compile_rules(config=None):
    if config is None:
        config = json.loads(SOURCE.read_text())
    types = {c['id']: normalize(c['label']) for c in config['categories']}
    if len(types) != len(config['categories']) or {'all', 'other'} & types.keys():
        raise ValueError('Invalid or duplicate category')
    default = config['defaultCategory']
    if default not in types:
        raise ValueError('Invalid default material category')
    compiled = {'rules': RULES, 'types': types, 'default': default}
    seen = set()
    for kind in ['materials', 'aliases', 'variants', 'parents']:
        table = {}
        for name, target in config.get(kind, {}).items():
            key = normalize(name)
            if not key or key in table or (kind != 'parents' and key in seen):
                raise ValueError('Duplicate or empty family: ' + name)
            if kind == 'materials':
                if target not in types:
                    raise ValueError('Invalid category: ' + target)
            elif target not in config['materials']:
                raise ValueError('Unapproved family: ' + target)
            table[key] = target if kind == 'materials' else normalize(target)
            seen.add(key)
        compiled[kind] = table
    overrides = config.get('lotOverrides', {})
    for key, value in overrides.items():
        if not re.fullmatch(r'[a-f0-9]{64}', key) or value not in types:
            raise ValueError('Invalid lot correction')
    compiled['overrides'] = overrides
    return compiled


def resolve(lot, rules):
    def clean(value):
        text = re.sub(RULES['status'], '', normalize(value))
        return ' '.join(re.sub(RULES['block'], '', text).split())
    child = clean(lot.get('folderName')) or clean(lot.get('name'))
    family = child
    kinds = [key for key, word in rules['types'].items() if f' {word} ' in f' {child} ']
    # A generic word like Marble never competes with a more specific type.
    if len(kinds) > 1 and rules['default'] in kinds:
        kinds.remove(rules['default'])
    # Try the entire name before removing known trailing metadata.
    while family not in rules['materials'] and family not in rules['aliases']:
        shorter = re.sub(RULES['metadata'], '', family)
        if shorter == family:
            break
        family = shorter
    family = rules['aliases'].get(family, family)
    override = rules['overrides'].get(correction_key(lot))
    exact = rules['materials'].get(family)
    parent = normalize(lot.get('groupName'))
    variant = rules['variants'].get(family)
    fallback = variant or rules['parents'].get(parent)
    evidence = child
    if override:
        category, source = override, 'verified lot'
    elif len(kinds) == 1:
        category, source, evidence = kinds[0], 'type word', kinds[0]
    elif exact:
        category, source, evidence = exact, 'family', family
    elif len(kinds) > 1:
        category, source = 'other', 'review'
    elif fallback:
        category, source, evidence = rules['materials'][fallback], 'variant' if variant else 'parent', fallback
    else:
        category, source = rules['default'], 'default'
    conflict = len(set(kinds + [v for v in [override, exact, rules['materials'].get(fallback)] if v])) > 1
    return dict(category=category, normalized=child, source=source, evidence=evidence,
                reason='Conflicting rules' if conflict else '')


def classify(products):
    rules = compile_rules()
    for product in products:
        product['materialCategory'] = resolve(product, rules)['category']
