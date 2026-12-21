import json
import unittest
from unittest.mock import patch

import sync_drive
from tools.material_rules import SOURCE, classify, compile_rules, correction_key, resolve


class MaterialRulesTest(unittest.TestCase):
    def setUp(self):
        self.config = json.loads(SOURCE.read_text())
        self.rules = compile_rules(self.config)

    def test_folder_cases_and_repeat_import(self):
        cases = [
            ('Reserved Tundra Grey K6155','marble','K6155'),
            ('Tundra Grey K900 Brushed','marble','K900'),
            ('Sunset Dlomite K3561','dolomite','K3561'),
            ('Karmania Traonyx K8500','traonyx','K8500'),
            ('Nordic Ice K3490','marble','K3490'),
            ('Reserved Jupiter Marble K6127','marble','K6127'),
            ('Euromosa Garden Production','marble','—'),
            ('Star Galaxy K2702','marble','K2702'),
            ('Onyx Marble K8010','onyx','K8010'),
            ('Tundra Grey Light K6163','marble','K6163'),
            ('Tundra Grey K9999','marble','K9999'),
        ]
        records = [sync_drive.normalize_folder(dict(id=str(i), name=name, groupName='Flinders White', _items=[]))
                   for i, (name, _, _) in enumerate(cases)]
        before = json.dumps(records)
        classify(records)
        for lot, (folder,expected,code) in zip(records,cases):
            self.assertEqual((lot['folderName'], lot['code'], lot['materialCategory']), (folder,code,expected))
        self.assertTrue(records[0]['reserved'] and records[5]['reserved'])
        self.assertEqual(records[1]['name'],'Tundra Grey Brushed')
        self.assertEqual(records[2]['name'],'Sunset Dolomite')
        self.assertEqual(records[4]['name'],'Nordic Ice')
        once = json.dumps(records)
        classify(records)
        self.assertEqual(once,json.dumps(records))
        for lot in records:
            lot.pop('materialCategory')
        self.assertEqual(before,json.dumps(records))

    def test_confirmed_marble_families_and_fresh_codes(self):
        for name in ['Star Galaxy', 'Euromosa Garden Production', 'Tundra Grey Light',
                     'Bronz Terra 2053', 'Bronz Terra', 'Ceppo Sicilia', 'Violet',
                     'Mandorlato', 'Marine Grey']:
            with self.subTest(name=name):
                result=resolve({'folderName':'Reserved '+name+' K7142'},self.rules)
                self.assertEqual(result['category'],'marble')
        self.assertEqual(resolve({'folderName':'Star Galaxy Special K9000'},self.rules)['category'],'marble')

    def test_automatic_categories_on_new_imports(self):
        for word, label in self.rules['types'].items():
            for name in [f'New-{label}', f'SOLD_{label.upper()}_Marble K1234', f'Marble {label} / {label}']:
                with self.subTest(name=name):
                    result = resolve({'folderName':name}, self.rules)
                    self.assertEqual((result['category'],result['reason']),(word,''))
        unknown = resolve({'name':'Alpine Mist','materialCategory':'other'}, self.rules)
        self.assertEqual((unknown['category'],unknown['source'],unknown['reason']),('marble','default',''))
        ambiguous = resolve({'name':'White Onyx Travertine Marble'}, self.rules)
        self.assertEqual((ambiguous['category'],ambiguous['reason']),('other','Conflicting rules'))

    def test_rename_and_stable_override(self):
        lot = dict(folderName='Bianco Dolomite K1000',name='Old display',folderId='now',stableFolderId='then')
        classify([lot])
        self.assertEqual(lot['materialCategory'],'dolomite')
        lot['folderName']='New Traonyx K1000'
        classify([lot])
        self.assertEqual(lot['materialCategory'],'traonyx')
        self.config['lotOverrides'][correction_key(lot)]='marble'
        self.assertEqual(correction_key(lot),correction_key({'folderId':'then'}))
        rules=compile_rules(self.config)
        for name in ['New Traonyx K1000','Lost Onyx K1000']:
            lot['folderName']=name
            result=resolve(lot,rules)
            self.assertEqual(result['category'],'marble')
            self.assertEqual(result['reason'],'Conflicting rules')

    def test_corrections_reject_raw_folder_ids(self):
        self.config['lotOverrides']['raw-folder-id']='onyx'
        with self.assertRaises(ValueError):
            compile_rules(self.config)

    def test_explicit_variant_parent_and_alias(self):
        self.config['variants']['Some variant']='Tundra Grey'
        self.config['parents']['Safe group']='Lifora Onyx'
        rules=compile_rules(self.config)
        for name,parent,category in [
            ('RÉServed_Tundra‐Grey_k900_FoO','None','marble'),
            ('RÉServed_Tundra‐Grey_k900_Brushed','None','marble'),
            ('Some variant K1001','None','marble'),
            ('Unknown K2000','Safe group','onyx'),
            ('Unknown K2000','Flinders White','marble'),
            ('Unconfirmed Traonyx K1212','Safe group','traonyx'),
            ('Onyxite K2222','None','marble')]:
            self.assertEqual(resolve(dict(folderName=name,groupName=parent),rules)['category'],category)
        self.config['aliases']['Tundra-Grey']='Tundra Grey'
        with self.assertRaises(ValueError):
            compile_rules(self.config)

    def test_onyx_numeric_block_and_actual_finish(self):
        for name,block,code,finish,category in [
            ('Onyx 5508','K55080102','K5508','Bookmatched','onyx'),
            ('Tundra Grey K900 Brushed','K9000102','K900','Brushed','marble')]:
            packing={'lines':[dict(block=block,finish=finish,surfaceType=finish,widthCm=190,heightCm=300,pcs=4)],
                     'totalPcs':4,'totalSqm':22.8}
            with patch.object(sync_drive,'collect_media',return_value=([],[],[],packing,'Packing List.xlsx','packing',[])):
                lot=sync_drive.normalize_folder(dict(id='test',name=name,_items=[]))
            classify([lot])
            self.assertEqual((lot['code'],lot['surfaceTypes'],lot['materialCategory']),(code,[finish],category))
