"""Private review regression checks using synthetic IDs and no network."""
import copy
import unittest
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
from unittest.mock import patch

import review as r


class ReviewTests(unittest.TestCase):
    def setUp(self):
        self.lot = dict(stableFolderId='stable', folderId='moved', name='Sample', code='B1',
                        baseColour='White', veinColours=['Gold'],
                        images=[dict(name=f'{i}.jpg', fileId=f's{i}', number=i) for i in range(1, 21)])
        self.args = SimpleNamespace(extra=[], picks={}, verify=False)
        self.data = {}
        self.pool = ThreadPoolExecutor(2)
        self.addCleanup(self.pool.shutdown)
        mock = patch.object(r, 'fetch', side_effect=self.fetch)
        self.fetcher = mock.start()
        self.addCleanup(mock.stop)
        self.row = self.scan()
        self.state = dict(rows={'stable': self.row}, active=['stable'])
        self.proposal = dict(version=self.row['version'], patterns=['Linear'], intensity='Moderate',
                             confidence='Medium', reason='Parallel bands across the panel.')
        self.correction = dict(version=self.row['version'], status='corrected',
                               patterns=['Fine veins', 'Linear'], intensity='Subtle')
        self.apply(self.proposal)
        self.apply(self.correction, True)

    def fetch(self, img, cache, refresh):
        key = img['fileId']
        content = self.data.get(key, key)
        return dict(fileId=key, digest=r.digest(content)) if content else None

    def scan(self, prior=None):
        return r.scan(self.lot, prior or {}, None, self.args, self.pool)

    def apply(self, change, decision=False):
        r.apply_rows(self.state, {'stable': change}, decision)

    def test_same_lot_no_download_and_no_reclassification(self):
        self.assertEqual(r.identity(self.lot), 'stable')
        self.assertEqual([x['fileId'] for x in self.row['photos']], ['s3', 's11', 's18'])
        self.lot.update(name='Renamed', folderId='new', reserved=True, baseColour='Grey')
        self.fetcher.reset_mock()
        new = self.scan(self.row)
        self.fetcher.assert_not_called()
        self.assertEqual(new['decision']['intensity'], 'Subtle')
        self.assertEqual(new['base'], 'Grey')
        self.assertEqual(new['version'], self.row['version'])
        self.assertEqual(len(self.scan()['photos']), 3)

    def test_validation_and_human_edit_protection(self):
        self.apply(self.correction, True)
        for change, manual in [(self.proposal, False), (dict(self.correction, intensity='Dramatic'), True),
                               (dict(self.correction, version='old'), True),
                               (dict(self.correction, patterns=['Guess']), True)]:
            with self.assertRaises(ValueError):
                self.apply(change, manual)
        self.assertEqual(self.row['decision']['intensity'], 'Subtle')

    def test_changed_source_and_verified_replacement_need_review(self):
        old = copy.deepcopy(self.row)
        self.lot['images'][0]['fileId'] = 'replaced'
        new = self.scan(old)
        self.assertNotIn('proposal', new)
        self.assertEqual(new['previousDecision'], old['decision'])
        self.lot['images'][0]['fileId'] = 's1'
        self.args.verify = True
        self.assertEqual(self.scan(old), old)
        self.data['s11'] = 'new-bytes'
        new = self.scan(old)
        self.assertNotIn('decision', new)
        self.assertEqual(new['previousDecision'], old['decision'])

    def test_expand_and_select_evidence(self):
        self.args.extra = ['stable']
        self.assertEqual(len(self.scan(self.row)['photos']), 5)
        self.args.picks = {'stable': ['s2', 's8', 's16']}
        self.assertEqual([i['fileId'] for i in self.scan(self.row)['photos']], self.args.picks['stable'])
        self.args.picks['stable'][0] = 'other-lot'
        with self.assertRaises(ValueError):
            self.scan(self.row)

    def test_failed_refresh_and_duplicate_bytes(self):
        self.args.verify = True
        self.data['s11'] = None
        failed = self.scan(self.row)
        self.assertTrue(failed['retry'])
        self.assertEqual(failed['decision'], self.row['decision'])
        self.data['s11'] = 's3'
        recovered = self.scan(failed)
        self.assertFalse(recovered['retry'])
        self.assertEqual(len(set(i['digest'] for i in recovered['photos'])), 3)

    def test_ignore_documents_and_extras(self):
        self.lot.update(images=[dict(fileId='doc', name='packing.pdf', number=1)],
                        extraImages=[dict(name=n, fileId='extra') for n in
                                     ['warehouse.jpg', '1.mp4', 'packing.pdf', 'overview.jpg', 'B1 - 2.jpg']])
        self.assertEqual([x['name'] for x in r.ordered(self.lot)], ['B1 - 2.jpg'])
        self.row.pop('decision')
        self.row['photos'] = self.scan()['photos']
        with self.assertRaises(ValueError):
            self.apply(self.proposal)
