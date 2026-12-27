"""GLO-30 pixel-is-point raster and numerical water masks. No half pixel shift."""
from __future__ import annotations

import csv
import math
import os
import tempfile
import urllib.request
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

from .common import (EDGE, STEP, SIZE, ROOT, STUDY, check, file_hash, lonlat,
                     Invalid, cells, bounds)

PIXELS = 3600
CM = 100
GRID = np.dtype([("cm", "<i4"), ("water", "u1")])


def name(n, e):
    return f"N{n:02}E{e:03}"


def filename(n, e):
    return f"Copernicus_DSM_COG_10_N{n:02}_00_E{e:03}_00_DEM.tif"


def rc(x, z):
    lon, lat = lonlat(x, z)
    return (90-lat)*PIXELS, (180+lon)*PIXELS


def rectangle(box):
    x, z, u, v = box
    a, b = rc(x, z)
    c, d = rc(u, v)
    # A 3x3 smoothing window plus bilinear interpolation at the last cell.
    return math.floor(a)-1, math.floor(b)-1, math.floor(c)+2, math.floor(d)+2


def required(box):
    a, b, c, d = rectangle(box)
    return [(89-i, j-180) for i in range(a//PIXELS, c//PIXELS+1)
            for j in range(b//PIXELS, d//PIXELS+1)]


def load_tif(path, n, e):
    with Image.open(path) as im:
        tags = im.tag_v2
        geo = tags.get(34735, ())
        check(im.size == (PIXELS, PIXELS) and tags.get(33922) == (0,0,0,e,n+1,0)
              and np.allclose(tags[33550][:2], 1/PIXELS, rtol=0, atol=1e-12)
              and any(geo[i:i+4] == (2048,0,1,4326) for i in range(4,len(geo),4))
              and any(geo[i:i+4] == (1025,0,1,2) for i in range(4,len(geo),4)),
              "瓦片坐标或尺寸不符 " + name(n,e))
        a = np.asarray(im)
        check(a.dtype == np.float32 and np.isfinite(a).all(), "高程数据损坏 " + str(path))
        if 42113 in tags:
            check(not np.any(a == float(tags[42113])), "瓦片含缺失值 " + str(path))
        return a


def download(n, e, folder, known):
    """Explicit opt-in. Only retrieve these public, non-executable GeoTIFFs."""
    file = filename(n,e)
    url = f"https://copernicus-dem-30m.s3.amazonaws.com/{file[:-4]}/{file}"
    folder.mkdir(exist_ok=True)
    check(folder.resolve().parent == ROOT, "补充高程目录超出工具范围")
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        path = Path(temp)/file
        with urllib.request.urlopen(url, timeout=60) as r, path.open("xb") as out:
            check(r.geturl() == url, "瓦片下载地址改变")
            shutil.copyfileobj(r, out)
        check(not known or known == file_hash(path), f"{file} 的校验值不匹配")
        load_tif(path, n, e)
        if not (folder/file).exists():
            os.link(path, folder/file)


class DEM:
    def __init__(self, source, box, fetch=False):
        self.source = Path(source)
        self.box = box
        wanted = required(box)
        check(0 < len(wanted) <= 12 and all(0 <= n < 50 and 0 <= e < 180 for n,e in wanted),
              "范围超出闽南 1 角秒适配器支持范围，请检查投影、瓦片和内存")
        known = {}
        baseline = STUDY/"v0.5核查"/"四块数据校验.csv"
        if baseline.is_file():
            with baseline.open(encoding="utf-8-sig") as f:
                known = {r["源文件"]:r["SHA256"] for r in csv.DictReader(f)}
        folder = ROOT/"补充高程"
        missing, paths = [], {}
        for n,e in wanted:
            file = filename(n,e)
            p = self.source/file
            if not p.is_file() and (fetch or self.source.resolve() == (STUDY/"原始数据").resolve()):
                p = folder/file
            if not p.is_file() and fetch:
                download(n, e, folder, known.get(file))
            if not p.is_file():
                missing.append(name(n,e))
            paths[n,e] = p
        if missing:
            raise Invalid("缺少高程 " + ", ".join(missing) + "。先提供同版瓦片，或显式启用 --fetch-missing")
        self.north, self.west = max(i for i,j in wanted), min(j for i,j in wanted)
        self.row0 = (89-self.north)*PIXELS
        self.col0 = (180+self.west)*PIXELS
        self.raw = np.empty(((1+self.north-min(n for n,e in wanted))*PIXELS,
                             (1+max(e for n,e in wanted)-self.west)*PIXELS), dtype=np.float32)
        self.hashes = {}
        for (n,e), path in paths.items():
            sha = file_hash(path)
            check(path.name not in known or known[path.name] == sha, "历史瓦片指纹不符 "+str(path))
            self.hashes[name(n,e)] = sha
            a = load_tif(path, n, e)
            i,j = (self.north-n)*PIXELS, (e-self.west)*PIXELS
            self.raw[i:i+PIXELS,j:j+PIXELS] = a

    def dependencies(self, box):
        return {name(n,e):self.hashes[name(n,e)] for n,e in required(box)}

    def nearest(self, ps):
        p = np.asarray(ps, dtype=np.float64)
        i,j = rc(p[:,0],p[:,1])
        r,c = np.rint(i).astype(np.intp)-self.row0, np.rint(j).astype(np.intp)-self.col0
        check(r.min() >= 0 and c.min() >= 0 and r.max()<len(self.raw) and c.max()<self.raw.shape[1],
              "采样点不在瓦片内")
        return self.raw[r,c]

    def tile(self, tx, tz, mask):
        # Global indices first: neighbouring chunks have identical halos at the seam.
        step = np.arange(EDGE)*STEP
        ri, ci = rc(tx*SIZE+step, tz*SIZE+step)
        ri, ci = ri-self.row0, ci-self.col0
        a,b = int(ri[0])-1, int(ci[0])-1
        c,d = int(ri[-1])+3, int(ci[-1])+3
        check(a>=0 and b>=0 and c<=len(self.raw) and d<=self.raw.shape[1],"缺少分块邻格")
        patch = self.raw[a:c,b:d].astype(np.float64)
        horizontal = (patch[:,:-2]+2*patch[:,1:-1]+patch[:,2:])/4
        smooth = (horizontal[:-2]+2*horizontal[1:-1]+horizontal[2:])/4
        values = bilinear(smooth, ci[None,:]-b-1, ri[:,None]-a-1)
        block = np.empty((EDGE, EDGE), dtype=GRID)
        block["cm"] = np.rint(values*CM)
        block["water"] = mask
        return block


def bilinear(matrix, x, z):
    i,j = np.floor(x).astype(np.intp),np.floor(z).astype(np.intp)
    dx,dz = x-i,z-j
    return ((matrix[j,i]*(1-dx)+matrix[j,i+1]*dx)*(1-dz) +
            (matrix[j+1,i]*(1-dx)+matrix[j+1,i+1]*dx)*dz)


def water_mask(waters, x0, z0, nx, nz):
    """Scanline even-odd rasterization at *nodes*. Subtract holes per polygon."""
    result = np.zeros((nz,nx), dtype=np.uint8)
    for body in waters:
        if not body or not body[0]:
            continue
        lo,top,hi,bottom = bounds(body[0])
        xlo = max(0, math.ceil((lo-x0)/STEP))
        xhi = min(nx, math.floor((hi-x0)/STEP)+1)
        zlo = max(0, math.ceil((top-z0)/STEP))
        zhi = min(nz, math.floor((bottom-z0)/STEP)+1)
        if xlo>=xhi or zlo>=zhi:
            continue
        mask = np.zeros((zhi-zlo,xhi-xlo),dtype=np.uint8)
        for idx, ring in enumerate(body):
            if len(ring) < 3:
                continue
            hits = {}
            for (x,z),(u,v) in zip(ring,[*ring[1:],ring[0]]):
                if z==v:
                    continue
                start = max(zlo,math.ceil((min(z,v)-z0)/STEP))
                end = min(zhi,math.ceil((max(z,v)-z0)/STEP))
                for k in range(start,end):
                    cross = x+(u-x)*(z0+k*STEP-z)/(v-z)
                    hits.setdefault(k,[]).append(math.ceil((cross-x0)/STEP))
            for k,row in hits.items():
                row.sort()
                check(len(row)%2==0, "水面边界无法闭合")
                for l,r in zip(row[::2],row[1::2]):
                    if r>xlo and l<xhi:
                        mask[k-zlo,max(0,l-xlo):min(xhi,r)-xlo] = 0 if idx else 1
        result[zlo:zhi,xlo:xhi] |= mask
    return result
