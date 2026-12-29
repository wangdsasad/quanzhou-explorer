"""Regression cases for the individual-section pass, independent of the DEM."""
import unittest
from unittest.mock import patch

import numpy as np

from terrain_banks import evaluate
from terrain_opposite import supplementary
from terrain_review import edges, road_index
from terrain_sections import body_hash, correct, sections
from terrain_sheets import stations


def box(x,z,w,h):
    return [[x,z],[x+w,z],[x+w,z+h],[x,z+h]]


class SectionAudit(unittest.TestCase):
    def test_split_road_joint_counts_station_once(self):
        roads = [dict(id='base:7', width=2, points=[[x,0],[x+2,0]]) for x in (-2,0)]
        with patch('terrain_review.read', side_effect=[[], dict(roads=[]), dict(roads=roads)]):
            closest = road_index()
        nearest, hits = closest(np.array([[-2,0],[0,0],[2,0],[5,0]]))
        self.assertEqual(hits,[nearest])
        self.assertEqual(nearest['points'],3)
        self.assertEqual(nearest['stations'],[0,1,2])

    def test_interior_peak_in_passing_percentile(self):
        body = [box(-100,-15,200,30)]
        x = np.arange(-52,53,4)
        pairs = np.stack([np.column_stack([x,x*0-6]),np.column_stack([x,x*0+6])]).astype(float)
        def base(x,z):
            return 10+np.maximum(0,2-np.abs(x)*.6-np.abs(z)*.4)
        before = evaluate(base,{},stations(pairs)).reshape(-1,21)
        self.assertEqual(np.max(np.abs(before[:,0]-before[:,-1])),0)
        self.assertLessEqual(np.percentile(np.ptp(before,axis=1),95),1)
        self.assertGreater(np.ptp(before,axis=1).max(),1)
        solid,wet = {},{}
        data = [dict(group=0,i=0)]
        correct([body],data,{},base,solid,wet,[],{(0,'C'):pairs})
        self.assertEqual(solid,{})
        self.assertGreater(len(wet),0)
        self.assertEqual(edges(wet),len(wet)*4)
        self.assertTrue(all(a.min()>=-6800 and a.max()<=0 for a in wet.values()))
        self.assertEqual(data[0]['review21']['C']['over1'],0)

    def test_two_sides_of_tile_cut_are_not_two_shores(self):
        left,right = [box(-20,10,20,50)],[box(0,10,30,50)]
        lines,report = supplementary([left,right],1,step=2)
        shared = [r for r in report['lines'] if r['cutXZ']]
        self.assertGreater(len(shared),0)
        for r in shared:
            self.assertEqual(r['width'],50)
            self.assertEqual(r['cutXZ'][0][0],0)
            self.assertAlmostEqual(r['centerXZ'][0],5)
        self.assertEqual(lines.shape[1],len(report['lines']))
        self.assertGreater(report['supplemental']['counts']['reverseDuplicate'],0)

    def test_island_blocks_stitched_chord(self):
        left,right = [box(-20,10,20,50),box(-15,20,10,30)],[box(0,10,30,50)]
        _,report = supplementary([left,right],1,step=2)
        for r in report['lines']:
            if r['cutXZ'] and 20<r['centerXZ'][1]<50:
                self.assertLessEqual(r['width'],35)

    def test_no_usable_bank_stays_unmeasured(self):
        pairs,report = supplementary([[box(12,18,1.8,750)]],0,step=2)
        self.assertEqual(pairs.shape,(2,0,2))
        self.assertGreater(report['original']['24']['counts']['under3m'],0)
        self.assertEqual(report['supplemental']['counts'].get('accepted',0),0)

    def test_match_geometry_including_holes_not_index(self):
        known = [box(40,100,40,30)]
        modified = known+[box(50,110,8,5)]
        with patch('terrain_sections.bank_scope',return_value={body_hash(known):'W0000'}):
            rows = [dict(i=i,group=i,ways=[]) for i in range(2)]
            hits = list(sections([modified,known],rows,{}))
        self.assertEqual([(i,k) for i,k,_ in hits],[(1,'C'),(1,'D')])
        self.assertNotIn('bankReview',rows[0])
        self.assertEqual(rows[1]['bankReview'],'W0000')


if __name__=='__main__':
    unittest.main()

