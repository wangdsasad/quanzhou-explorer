"""Independent 1 km grid with shared edge nodes and per-tile dependencies."""
from __future__ import annotations

from collections import Counter, defaultdict
import math
import zlib

import numpy as np

from .common import EDGE, SIZE, STEP, cells, padded, key, digest, check
from .elevation import GRID, water_mask, CM


def extent(box):
    l,t,r,b = (math.floor(v/SIZE) for v in box)
    check((r-l+1)*(b-t+1) <= 25000, "范围过大，请先核实地图投影")
    return l*SIZE, t*SIZE, (r+1)*SIZE, (b+1)*SIZE


def index_objects(m):
    by_tile = defaultdict(list)
    dependencies = {}
    for ident,item in sorted(m.objects.items()):
        refs = sorted((kind,fid,m.objects[kind,fid].sig if (kind,fid) in m.objects else None)
                      for kind,fid in item.refs)
        marker = key([ident, item.sig, refs])
        dependencies[ident] = marker
        for cell in cells(padded(item.box, STEP)):
            by_tile[cell].append(marker)
    return by_tile,dependencies


def decode_tile(payload, sha):
    b = zlib.decompress(payload)
    check(digest(b) == sha, "缓存分块已损坏")
    return np.frombuffer(b, dtype=GRID).reshape(EDGE,EDGE)


class Grid:
    def __init__(self, m, dem, db, parent, policy):
        self.dem = dem
        self.bounds = extent(m.coverage())
        self.x0,self.z0,right,bottom = self.bounds
        nx,nz = (right-self.x0)//STEP+1,(bottom-self.z0)//STEP+1
        self.grid = np.zeros((nz,nx), dtype=GRID)
        self.cm = self.grid["cm"]
        self.water = self.grid["water"]
        self.water[:] = water_mask(m.waters,self.x0,self.z0,nx,nz)
        by_tile,self.dependencies = index_objects(m)
        self.map = m
        old = {}
        if parent:
            old = {(x,z):(k,c,h,p) for x,z,k,c,h,p in parent.execute(
                "SELECT tx,tz,source,context,hash,payload FROM tiles")}
        self.counts = Counter()
        self.context = {}
        self.edges = 0
        self.rows = []
        stride = EDGE-1
        for tx in range(self.x0//SIZE,right//SIZE):
            for tz in range(self.z0//SIZE,bottom//SIZE):
                x,z = tx*SIZE,tz*SIZE
                i,j = (x-self.x0)//STEP,(z-self.z0)//STEP
                target = self.grid[j:j+EDGE,i:i+EDGE]
                sources = dem.dependencies((x,z,x+SIZE,z+SIZE))
                source = key([policy,tx,tz,sources,digest(target["water"].tobytes())])
                ctx = key([source,by_tile.get((tx,tz),[])])
                self.context[tx,tz] = ctx
                oldkey,oldctx,sha,payload = old.pop((tx,tz),(None,None,None,None))
                if oldkey==source:
                    block = decode_tile(payload,sha)
                    self.counts["raster_reused"] += 1
                else:
                    block = dem.tile(tx,tz,target["water"])
                    data = block.tobytes()
                    sha,payload = digest(data),zlib.compress(data,4)
                    self.counts["raster_built"] += 1
                mode = "new" if not oldkey else "same" if oldctx==ctx else "changed"
                self.counts[mode] += 1
                if i:
                    check(np.array_equal(target[:,0],block[:,0]), f"东西接缝不一致 {tx},{tz}")
                    self.edges += 1
                if j:
                    check(np.array_equal(target[0,:],block[0,:]), f"南北接缝不一致 {tx},{tz}")
                    self.edges += 1
                target[:] = block
                db.execute("INSERT INTO tiles VALUES (?,?,?,?,?,?)",(tx,tz,source,ctx,sha,payload))
                self.rows.append([tx,tz,mode,oldkey==source,round(int(block["cm"].min())/CM,2),
                                  round(int(block["cm"].max())/CM,2),int(block["water"].sum()),sha,ctx])
        self.counts["removed"] = len(old)
        for x,z in sorted(old):
            self.rows.append([x,z,"removed",False,"","","","",""])
        self.counts["active"] = len(self.context)
        self.counts["shared_edges_verified"] = self.edges

    def use_key(self, item):
        blocks = set(cells(padded(item.box, STEP)))
        for ref in item.refs:
            if ref in self.map.objects:
                blocks.update(cells(padded(self.map.objects[ref].box, STEP)))
        return key([self.dependencies[item.ident], [self.context[c] for c in sorted(blocks)]])

    def sample(self, x, z):
        # Callers request gameplay geometry, never the 300 m guard edge.
        i,u = divmod(x-self.x0,STEP)
        j,v = divmod(z-self.z0,STEP)
        i,j = int(i), int(j)
        check(0<=j<self.grid.shape[0]-1 and 0<=i<self.grid.shape[1]-1, "越界查询")
        a,b = u/STEP,v/STEP
        y = ((int(self.cm[j,i])*(1-a)+int(self.cm[j,i+1])*a)*(1-b)+
             (int(self.cm[j+1,i])*(1-a)+int(self.cm[j+1,i+1])*a)*b)
        wet = self.water[j+(v>=STEP/2),i+(u>=STEP/2)]
        return round(y), bool(wet)
