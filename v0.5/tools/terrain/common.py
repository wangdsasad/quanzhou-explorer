"""Shared coordinates, canonical data, and read-only Git object access."""
from __future__ import annotations

import csv
import hashlib
import json
import math
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent / "quanzhou-explorer"
STUDY = ROOT.parent / "泉州地形调研"
OLD = "ab7339c7ed29cebf35349842446d23147aa55488"
NEW = "073c9cb5e96a4292abbe21601e807384e0ad7acd"
ORIGIN = (118.5865803, 24.9153194)
SCALE = (101020, 110770)
SIZE, STEP = 1000, 25
EDGE = SIZE // STEP + 1
FORMAT = "qz-terrain-1"


class Invalid(ValueError):
    """Fail closed when a map cannot be paired with its terrain."""


def check(ok, msg):
    if not ok:
        raise Invalid(msg)


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"),
                      allow_nan=False).encode("utf-8")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def key(obj):
    return digest(encode(obj))


def file_hash(p):
    with Path(p).open("rb") as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
        return h.hexdigest()


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def save_json(path, obj):
    Path(path).write_text(json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True,
                                     allow_nan=False) + "\n", encoding="utf-8")


def table(path, header, rows):
    def safe(v):
        if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@")):
            return "'" + v
        return v
    with Path(path).open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(header.split("|"))
        w.writerows([safe(v) for v in r] for r in rows)


def lonlat(x, z):
    return ORIGIN[0] + x / SCALE[0], ORIGIN[1] - z / SCALE[1]


def xz(lon, lat):
    return (lon - ORIGIN[0]) * SCALE[0], (ORIGIN[1] - lat) * SCALE[1]


def bounds(ps):
    xs, zs = zip(*ps)
    box = min(xs), min(zs), max(xs), max(zs)
    check(all(math.isfinite(v) for v in box), "坐标非法")
    return box


def union(boxes):
    x, z, u, v = zip(*boxes)
    return min(x), min(z), max(u), max(v)


def padded(box, r):
    x, z, u, v = box
    return x-r, z-r, u+r, v+r


def cells(box):
    x, z, u, v = (math.floor(c / SIZE) for c in box)
    for i in range(x, u+1):
        for j in range(z, v+1):
            yield i, j


def pick(obj, fields):
    return {k: obj[k] for k in fields.split() if k in obj}


def densify(ps, step=30):
    """Include original vertices exactly once per path. No simplification."""
    out = []
    for a, b in zip(ps, ps[1:]):
        n = max(1, math.ceil(math.dist(a, b) / step))
        out.append(a)
        out.extend([a[0]+(b[0]-a[0])*(i/n), a[1]+(b[1]-a[1])*(i/n)]
                   for i in range(1, n))
    return out + [ps[-1]]


class GitMap:
    """Read committed blobs only, even when the checkout is dirty."""
    def __init__(self, repo, ref, version):
        repo = Path(repo).resolve()
        check(repo.is_dir() and (repo / ".git").exists(), f"不是游戏仓库 {repo}")
        check(re.fullmatch(r"v\d+\.\d+(?:\.\d+)?", version), "版本目录应为 v0.5 等")
        self.repo = repo
        self.git = ["git", "--no-optional-locks", "-c", "safe.directory="+repo.as_posix(),
                    "-C", str(repo)]
        self.version = version
        self.rev = self.run("rev-parse", "--verify", "--end-of-options",
                            ref+"^{commit}").decode().strip()
        self.paths = set(self.run("ls-tree", "-rz", "--name-only", self.rev,
                                  "--", version, "v0.3/expansion/geo/base.json")
                         .decode("utf-8").strip("\x00").split("\x00"))
        self.files = {}

    def run(self, *args):
        env = dict(os.environ, GIT_NO_LAZY_FETCH="1", GIT_TERMINAL_PROMPT="0")
        r = subprocess.run(self.git + list(args), env=env, capture_output=True, check=False)
        check(not r.returncode, r.stderr.decode("utf8", "replace").strip())
        return r.stdout

    def path(self, name):
        return name[1:] if name.startswith("/") else self.version + "/" + name

    def has(self, name):
        return self.path(name) in self.paths

    def blob(self, name):
        k = self.path(name)
        check(k in self.paths, "装配输入缺失 " + k)
        b = self.run("cat-file", "blob", self.rev + ":" + k)
        self.files[k] = digest(b)
        return b

    def read(self, name):
        return json.loads(self.blob(name))

    def text(self, name):
        return self.blob(name).decode("utf-8-sig")
