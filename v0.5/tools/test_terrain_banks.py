"""Run python -B tools/test_terrain_banks.py. No DEMs or build cache needed."""
from pathlib import Path
import json
import unittest

import cv2
import numpy as np

from terrain_banks import add, evaluate, evidence, calm_cores, outline, protect_gaps, soften
from terrain_water import layers

ROOT=Path(__file__).resolve().parents[1]


def rect(x,z,w,d):
    return [[x,z],[x+w,z],[x+w,z+d],[x,z+d]]


class BankTest(unittest.TestCase):
    def test_seams_and_signed_tiles(self):
        edits={}
        h=np.zeros((51,51))
        h[25,25]=1.254
        h[25,24]=-.5
        add(edits,np.array([-25,-25]),h)
        self.assertEqual(len(edits),4)
        for (x,z),tile in edits.items():
            self.assertEqual(int(tile[-z,-x]),1254)
        a=evaluate(lambda x,z: np.full(len(x),4.),edits,np.array([[-.5,0],[0.,0.]]))
        np.testing.assert_allclose(a,[4.377,5.254])
        h[0,0]=.01
        with self.assertRaises(ValueError):
            add(edits,np.array([-25,-25]),h)
        h.fill(0)
        h[25,25]=32
        add({},np.array([-25,-25]),h)
        h[25,25]=32.001
        with self.assertRaises(ValueError):
            add({},np.array([-25,-25]),h)

    def test_dry_island_and_fixed_approach(self):
        # Artificial, bounded scene at a known permanent-water pixel.
        block=json.loads(Path(__file__).with_name('terrain-banks.json').read_text(encoding='utf8'))['blocks'][0]
        x,z=map(round,block['anchor'])
        ring=rect(x-105,z-110,210,220)
        island=rect(x-23,z-23,46,46)
        scene=[[ring,island]]
        rows=[dict(i=0,group=0,level=7.,mode='pool',ways=block['ways'])]
        def room(lo,hi,skip):
            safe=np.ones(tuple((hi-lo+1)[::-1]),'u1')
            safe[:,x+38-lo[0]:x+46-lo[0]]=0
            return cv2.distanceTransform(safe,cv2.DIST_L2,5)
        def base(X,Z):
            return np.full(X.shape,11.)
        edits={}
        calm_cores(edits,base,room,scene,rows)
        self.assertTrue(len(edits)>0)
        coords=np.array([[x,z],[x+41,z],[x+105,z],[x+122,z]])
        np.testing.assert_array_equal(evaluate(base,edits,coords),[11.]*4)
        self.assertTrue(all(t.max()<=0 for t in edits.values()))

    def test_source_move_reorder_and_reclassification(self):
        bodies=layers(ROOT)
        source=json.loads((ROOT/'expansion/region5/streams.json').read_text(encoding='utf8'))
        ways={s['wayId'] for s in source}
        def select(water):
            rows=[dict(i=i,group=i,mode='pool',level=7.,ways=ways) for i in range(len(water))]
            return [water[row['i']] for row,*_ in evidence(water,rows)]
        # Matching uses geometry and provenance. Neither a new row nor a
        # complete reorder may transfer the controls to another location.
        a=select(bodies)
        self.assertEqual(len(a),3)
        b=select([[rect(0,0,5,5)],*reversed(bodies)])
        self.assertEqual(a,b)
        blank=[dict(i=0,group=0,mode='pool',level=7.,ways=[])]
        self.assertFalse(list(evidence([a[0]],blank)))
        blank[0].update(mode='flow',ways=ways)
        self.assertFalse(list(evidence([a[0]],blank)))

    def test_flat_bar_with_incomplete_coverage(self):
        # A one-sided satellite hit must not tilt a formerly flat crossing.
        depth=np.full((61,61),35.,'f4')
        depth[29:32,24:34]=0
        streams=[dict(wayId=5,waterway='river',points=[[10,150],[290,150]])]
        mask=protect_gaps(np.zeros(2),5,depth,streams,[5],lambda x,z:x*0+8.)
        self.assertEqual(mask[30,30],0)
        self.assertEqual(mask[30,10],1)
        self.assertTrue(np.any((mask>0)&(mask<1)))
        unmatched=protect_gaps(np.zeros(2),5,depth,streams,[6],lambda x,z:x*0+8.)
        self.assertTrue(np.all(unmatched==1))

    def test_edge_not_entire_river(self):
        ring=rect(-500,-20,1000,40)
        p=outline(ring,1)
        def base(x,z):
            return 50+.009*x+9*np.exp(-((x-135)/11)**2)
        y=base(*p.T)
        v=base(*np.asarray(ring).T)
        self.assertLess(np.ptp(v),10)
        self.assertGreater(np.ptp(y),10)
        edits={}
        def room(lo,hi,skip):
            return np.full(tuple((hi-lo+1)[::-1]),40.,'f4')
        soften(edits,base,room,ring,'flow',None,p,y,v)
        after=evaluate(base,edits,p)
        self.assertLess(np.ptp(after),np.ptp(y))
        np.testing.assert_allclose(evaluate(base,edits,np.asarray(ring)),v,atol=.4)
        middle=np.array([[-120.,0.],[10.,0.]])
        np.testing.assert_array_equal(evaluate(base,edits,middle),base(*middle.T))


if __name__=='__main__':
    unittest.main()
