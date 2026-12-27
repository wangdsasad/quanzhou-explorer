"""Geometry checks on small synthetic plots without downloading a DEM."""
import unittest
from pathlib import Path

import numpy as np

from terrain_banks import evaluate
from terrain_campus import intersects, on_edge, school
from terrain_sheets import bank_pairs, lattice, lower, opposing


def box(x,z,w,d):
    return np.array([[x,z],[x+w,z],[x+w,z+d],[x,z+d]],'f4')


class WaterSheets(unittest.TestCase):
    def test_opposing_banks_stop_at_islands_and_ignore_winding(self):
        outer=box(0,0,100,40)
        hole=box(20,10,60,20)
        for ring in (outer,outer[::-1]):
            lines=list(opposing([ring,hole],4))
            self.assertGreater(len(lines),20)
            for mid,n,half,width in lines:
                self.assertLessEqual(half,min(6.3,.32*width))
                for p in (mid,mid+n*half,mid-n*half):
                    self.assertFalse(20<p[0]<80 and 10<p[1]<30)
        self.assertIsNone(bank_pairs([np.zeros((4,2))],4))

    def test_one_metre_diagonal_and_negative_cells(self):
        p=np.array([[-24.8,-49.4],[-23.1,-48.7]])
        ids,w=lattice(p,[-25,-50],(26,26))
        np.testing.assert_array_equal(ids,[[0,1,26,27],[27,28,53,54]])
        np.testing.assert_allclose(w,[[.2,.2,.6,0],[0,.7,.1,.2]],atol=1e-7)

    def test_lowering_does_not_change_base_or_cross_a_dry_bank(self):
        body=[box(-30,-12,60,24)]
        pairs=np.array([[[-10,-6],[0,-6],[10,-6]],[[-10,6],[0,6],[10,6]]],float)
        def base(x,z):
            return 10+z*.18
        crossing=(np.array([-2,-20]),np.array([2,20]),np.array([[0,-20],[0,20]]),2,77)
        edits={}
        delta,ids=lower(body,pairs,base,edits,[crossing])
        self.assertEqual(ids,[77])
        self.assertEqual(edits,{})
        self.assertTrue(all(v.max()<=0 for v in delta.values()))
        dry=np.array([[0,-14],[0,14],[31,1]],float)
        np.testing.assert_array_equal(evaluate(base,delta,dry),base(*dry.T))
        self.assertLess(evaluate(base,delta,np.array([[0.,0.]]))[0],9.2)
        y=evaluate(base,delta,pairs.reshape(-1,2)).reshape(2,-1)
        self.assertLess(np.abs(y[0]-y[1]).max(),1)
        self.assertEqual(base(0,0),10)


class EastCampus(unittest.TestCase):
    def test_perpendicular_overlap_contains_no_corners(self):
        a=box(-12,-1,24,2)
        self.assertTrue(intersects(a,box(-1,-12,2,24)))
        self.assertTrue(intersects(a,box(12,0,2,2)))
        self.assertFalse(intersects(a,box(12.1,0,2,2)))
        np.testing.assert_allclose(on_edge([0,2],a),[0,1])

    def test_unchanged_shape_can_move_id_but_changed_shore_must_stop(self):
        # Simulate a partner inserting lots in front of the old geometry.
        import json
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        survey=json.loads(Path(__file__).with_name('terrain-survey.json').read_text('utf8'))['school']
        lot=[8138.43,5066.23,211.7,90.2,.75867]
        scene={'buildings':[{'id':'base-lot:1','ring':survey['former']}],'roads':[]}
        road={**survey['road'],'id':'base-lot:1'}
        with TemporaryDirectory() as temp:
            root=Path(temp)/'v0.5'
            original=root.parent/'v0.3/expansion/geo/base.json'
            links=root/'expansion/world/buildingLinks.json'
            for file,content in [(original,{'lots':[[0],lot]}),(links,[road])]:
                file.parent.mkdir(parents=True,exist_ok=True)
                file.write_text(json.dumps(content),'utf8')
            pond=[box(*survey['pondAnchor'],4,6)]
            with patch('terrain_campus.layers',return_value=[pond]):
                gates={};plots=[]
                c=school(root,scene,plots,gates)
                self.assertEqual(c['id'],road['id'])
                self.assertEqual(plots,[[c['id'],survey['ring']]])
                self.assertEqual(c['path'][1:],road['path'])
                self.assertAlmostEqual(np.linalg.norm(np.subtract(gates[c['id']],c['sill'])),1.325,places=4)
                x,z=np.mean(c['path'][:2],0)
                with patch('terrain_campus.layers',return_value=[pond,[box(x-1,z-1,2,2)]]):
                    with self.assertRaisesRegex(ValueError,'Shoreline'):
                        school(root,scene,[],{})
                links.write_text(json.dumps([{**road,'path':[[1,2],[3,4]]}]),'utf8')
                self.assertIsNone(school(root,scene,[],{}))

    def test_reordered_or_replaced_plot_never_uses_an_id_alone(self):
        other={'id':'base-lot:1830','ring':box(-2,-2,4,4).tolist()}
        self.assertIsNone(school(Path('.'),{'buildings':[other]},[],{}))


if __name__=='__main__':
    unittest.main()
