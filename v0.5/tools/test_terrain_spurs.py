"""Regression checks for the two reviewed mountain spurs, without a DEM cache."""
import copy
from pathlib import Path
import unittest

import numpy as np

from terrain.common import Invalid, read_json
from terrain_banks import evaluate
from terrain_spurs import SPURS, matched, protect_coarse, restore_one


class SpurTest(unittest.TestCase):
    def test_id_coordinates_and_level_must_match(self):
        root = Path(__file__).resolve().parents[1]
        rows = [r for r in read_json(root/'expansion/region5/corridors.json') if r['id'] in SPURS]
        scene = dict(roads=[dict(id='base:'+str(r['baseIndex']), width=2,
                                 points=copy.deepcopy(r['points'])) for r in rows])
        self.assertEqual(matched(rows, scene), rows)
        for field, value in [('bridge', True), ('layer', -1), ('wayId', 123), ('highway', 'service')]:
            with self.assertRaises(Invalid):
                matched([dict(rows[0], **{field:value}), rows[1]], scene)
        rows[0]['points'][1][0] += .01
        scene['roads'][0]['points'] = rows[0]['points']
        with self.assertRaises(Invalid):
            matched(rows, scene)

    def test_keep_neighbouring_coarse_mesh(self):
        mask = np.full((76, 76), 80., 'f4')
        mask[20, 20] = 0
        room = protect_coarse({}, np.array([-25, -25]), mask)
        self.assertTrue(np.all(room[:26, :26] == 0))
        self.assertGreater(room[-1, -1], 25)
        existing = {(-25, -25): np.zeros((26, 26), 'i2')}
        self.assertTrue(np.array_equal(protect_coarse(existing, np.array([-25, -25]), mask), mask))

    def setUp(self):
        self.edits = {}
        self.raw = np.repeat((100.+.07*(np.arange(21)*25-200))[:, None], 21, axis=1)
        self.wet = np.zeros_like(self.raw, 'u1')
        self.trace = np.array([[0., 0.], [0., 100.]])

    @staticmethod
    def base(x, z):
        return 100.-.03*z

    def apply(self):
        def room(lo, hi, skip):
            distance = np.full(tuple((hi-lo+1)[::-1]), 100., 'f4')
            distance[:, -lo[0]+30] = 0
            return distance
        return restore_one(self.edits, self.base, self.trace, room, self.raw, self.wet, -200, -200)

    def test_reversed_grade_restored_without_moving_fork_or_far_bank(self):
        self.assertGreater(self.apply(), 0)
        start, end = evaluate(self.base, self.edits, self.trace)
        self.assertEqual(start, 100.)
        self.assertGreater(end, start)
        self.assertLessEqual(end, 107.)
        for x in [30, 31, 42]:
            line = np.array([[x, z] for z in range(101)])
            np.testing.assert_array_equal(evaluate(self.base, self.edits, line), self.base(*line.T))
        self.assertEqual(self.apply(), 0)

    def test_wet_endpoint_or_inconsistent_trend_blocks_fit(self):
        self.wet[12, 8] = 1
        with self.assertRaisesRegex(Invalid, 'obstacle'):
            self.apply()
        self.wet.fill(0)
        self.raw[:] = 100.
        with self.assertRaisesRegex(Invalid, 'evidence'):
            self.apply()
        self.assertEqual(self.edits, {})


if __name__ == '__main__':
    unittest.main()
