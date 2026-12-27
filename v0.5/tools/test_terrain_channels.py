"""Small synthetic regression scenes for projection, traffic masks and tile cuts."""
import unittest

import numpy as np

from terrain_banks import evaluate
from terrain_channels import condition, segments, transverse


def slope(x,z):
    return 60+x*.055+z*.25


def fixture():
    water=[[[[-105,-9],[0,-9],[0,9],[-105,9]]],
           [[[0,-9],[108,-9],[108,9],[0,9]]]]
    rows=[dict(mode='flow',span=110,group=4,ways=[17]) for _ in water]
    streams=[dict(wayId=17,width=18,points=[[-110,0],[110,0]])]
    return water,rows,streams


def free(lo,hi,ring,seams):
    return np.full((hi[::-1]-lo[::-1]+1),100,'f4')


class ChannelTests(unittest.TestCase):
    def test_channel_gradient_and_cut(self):
        water,rows,streams=fixture()
        changes={}
        condition(changes,slope,free,water,rows,streams)
        self.assertTrue(changes)
        x=np.arange(-85,85.1,.75)
        minus,center,plus=[evaluate(slope,changes,np.stack([x,x*0+z],1)) for z in (-6,0,6)]
        np.testing.assert_allclose(center,slope(x,0),atol=.001)
        self.assertLess(np.max(abs(plus-minus)),.4)
        self.assertGreater(center[-1]-center[0],8)
        for (x,z),patch in changes.items():
            east=changes.get((x+25,z),np.zeros_like(patch))
            south=changes.get((x,z+25),np.zeros_like(patch))
            np.testing.assert_array_equal(patch[:,25],east[:,0])
            np.testing.assert_array_equal(patch[25,:],south[0,:])

    def test_protected_approaches_and_islands(self):
        water,rows,streams=fixture()
        water[0].append([[-63,-8],[-57,-8],[-57,1],[-63,1]])
        def road(lo,hi,ring,seams):
            return np.minimum(free(lo,hi,ring,seams),abs(np.arange(lo[0],hi[0]+1)-52))
        changes={}
        condition(changes,slope,road,water,rows,streams)
        p=np.array([[-59,-6],[-60,-4],[51,6],[52.5,-5],[70,12],[80,-10]])
        np.testing.assert_allclose(evaluate(slope,changes,p),slope(*p.T),atol=.001)

    def test_stable_if_feature_order_or_source_ids_change(self):
        water,rows,streams=fixture()
        first,second={},{}
        condition(first,slope,free,water,rows,streams)
        rows[0]['ways']=rows[1]['ways']=[9607]
        streams[0]['wayId']=9607
        condition(second,slope,free,water[::-1],rows[::-1],streams)
        self.assertEqual(set(first),set(second))
        for k in first:np.testing.assert_array_equal(first[k],second[k])

    def test_no_path_or_flat(self):
        water,rows,streams=fixture()
        edits={}
        condition(edits,slope,free,water,rows,[])
        condition(edits,lambda x,z:x*.025+z*.008,free,water,rows,streams)
        self.assertFalse(edits)
        self.assertEqual(transverse([],water[0],slope,{}),0)
        self.assertFalse(list(segments(water[0],[10],{})))

    def test_review_preserves_blocked_sites_and_resets_after_rerouting(self):
        water,rows,streams=fixture()
        blocked=lambda lo,hi,ring,seams: free(lo,hi,ring,seams)*0
        changes={}
        condition(changes,slope,blocked,water,rows,streams)
        self.assertFalse(changes)
        for row in rows:
            report=row['channelCheck']
            self.assertGreater(report['review4m']['count'],report['screen25m']['count'])
            for data in report.values():
                self.assertEqual(data['before'],data['after'])
                self.assertEqual(data['count'],data['after']['over1'])
                self.assertEqual(data['newOver1'],0)
                self.assertAlmostEqual(data['worstXZ'][1],0)
        condition(changes,slope,free,water,rows,streams)
        self.assertTrue(all(r['channelCheck']['review4m']['after']['p95']<1 for r in rows))
        condition(changes,slope,free,water,rows,[])
        self.assertFalse(any('channel' in r or 'channelCheck' in r for r in rows))

    def test_neighbour_segment_can_project_beyond_patch_in_both_directions(self):
        water=[[[[0,0],[100,0],[100,100],[0,100]]]]
        for end,sign in ((100,1),(0,-1)):
            rows=[dict(ways=[1],mode='flow',span=100,group=1)]
            streams=[dict(wayId=1,width=24,points=[[0,30],[100,30]]),
                     dict(wayId=1,width=24,points=[[end+sign*14,0],[end+sign*9,100]])]
            edits={}
            condition(edits,slope,free,water,rows,streams)
            self.assertLess(rows[0]['channelCheck']['screen25m']['after']['p95'],1)
            p=np.array([[end,1],[end-sign,91]],float)
            np.testing.assert_array_equal(evaluate(slope,edits,p),slope(*p.T))


if __name__=='__main__':
    unittest.main()
