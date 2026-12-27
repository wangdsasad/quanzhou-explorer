"""Version-isolated packs. Only derived data is cached."""
from __future__ import annotations

from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import sqlite3
import zlib

from .common import (FORMAT, STEP, SIZE, SCALE, ORIGIN, check, key, digest, encode,
                     file_hash, table, save_json)
from .grid import Grid, extent
from .surface import propose, TRIGGERS
from .elevation import DEM
from .snapshot import load_map


SCHEMA = """
CREATE TABLE meta (name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE tiles(
 tx INTEGER, tz INTEGER, source TEXT, context TEXT, hash TEXT, payload BLOB,
 PRIMARY KEY(tx,tz)) WITHOUT ROWID;
CREATE TABLE objects(
 kind TEXT, fid TEXT, signature TEXT, box TEXT, inputs TEXT, hash TEXT, flags TEXT, payload BLOB,
 PRIMARY KEY(kind,fid)) WITHOUT ROWID;
"""


def policy():
    # Schema + coordinate assumptions + generator implementation, not the Git ref.
    return key([FORMAT,SIZE,STEP,ORIGIN,SCALE,
                {p.name:file_hash(p) for p in sorted(Path(__file__).parent.glob("*.py"))
                 if p.stem in ("common","snapshot","elevation","grid","surface","engine")}])


def connect_readonly(path):
    path = Path(path).resolve()
    db = sqlite3.connect(path.as_uri()+"?mode=ro&immutable=1",uri=True)
    db.execute("PRAGMA query_only=ON")
    return db


def previous(db):
    meta = {k:json.loads(v) for k,v in db.execute("SELECT name,value FROM meta")}
    check(meta.get("schema")==FORMAT and meta.get("status")=="candidate", "缓存格式不符或不完整")
    return meta


def unpack(data,sha):
    raw = zlib.decompress(data)
    check(digest(raw)==sha, "缓存对象摘要不符")
    return json.loads(raw)


def objects_digest(db):
    """Logical result independent of SQLite page order and cache bookkeeping."""
    h = hashlib.sha256()
    for row in db.execute("SELECT tx,tz,source,context,hash FROM tiles ORDER BY tx,tz"):
        h.update(encode(row))
    for row in db.execute("SELECT kind,fid,signature,box,inputs,hash,flags FROM objects ORDER BY kind,fid"):
        h.update(encode(row))
    return h.hexdigest()


def build(db, m, dem, manifest, parent=None, output=None):
    db.execute("PRAGMA temp_store=MEMORY")
    db.executescript(SCHEMA)
    algo = manifest["rules"]
    before = {}
    if parent:
        before = {(kind,i):(sig,box,uses,sha,flags)
                  for kind,i,sig,box,uses,sha,flags in parent.execute(
                      "SELECT kind,fid,signature,box,inputs,hash,flags FROM objects")}
    grid = Grid(m,dem,db,parent,algo)
    counts = defaultdict(Counter)
    failures = Counter()
    changes, review, summaries, local = [], [], [], []
    stats = Counter()
    east = defaultdict(Counter)
    for ident, item in sorted(m.objects.items()):
        k,fid = ident
        uses = grid.use_key(item)
        prev = before.pop(ident,None)
        state = "new" if prev is None else "same" if prev[0]==item.sig else "changed"
        counts[k][state] += 1
        counts[k]["active"] += 1
        box = encode(item.box).decode()
        if prev and prev[2]==uses and prev[0]==item.sig:
            sha,flags = prev[3:5]
            payload, = parent.execute("SELECT payload FROM objects WHERE kind=? AND fid=?",ident).fetchone()
            data = unpack(payload,sha)
            counts[k]["reused"] += 1
        else:
            data, alerts = propose(m,grid,item)
            flags = ",".join(alerts)
            raw = encode(data)
            sha,payload = digest(raw), zlib.compress(raw,3)
            counts[k]["built"] += 1
        if state!="same" and output:
            changes.append([k,fid,state,prev[1] if prev else "",box])
        db.execute("INSERT INTO objects VALUES(?,?,?,?,?,?,?,?)",
                   (k,fid,item.sig,box,uses,sha,flags,payload))
        if flags:
            failures.update(flags.split(","))
            if output:
                review.append([k,fid,flags,box])
        if k=="street":
            district,town,label = m.towns[fid]
            line = data["line"]
            stats.update(vertices=len(item.data["points"]),samples=len(line),
                         zeros=data["zeros"],negative=data["negative"],
                         high_entries=int(data["raw_entry_m"]>500))
            if data["east"]:
                east[town].update(streets=1,samples=data["east"],zeros=data["east_zero"])
            if output:
                lo = min(q[-1] for q in line)
                hi = max(q[-1] for q in line)
                summaries.append([district,town,fid,label,state,len(line),
                                  *data["entry"][:2],data["raw_entry_m"],data["entry"][2]/100,
                                  lo/100,hi/100,data["east"],data["east_zero"],flags])
                if item.data.get("wayId") in (519038387,519038371,1464541105):
                    for i,(x,z,h) in enumerate(line):
                        local.append([district,town,fid,label,i,round(x,4),round(z,4),h/100,flags])
    for (kind,fid),prev in sorted(before.items()):
        counts[kind]["removed"] += 1
        if output:
            changes.append([kind,fid,"removed",prev[1],""])
    for name,vals in counts.items():
        for field in ("new","removed","same","changed","built","reused","active"):
            vals.setdefault(field,0)
    manifest.update(schema=FORMAT,status="candidate",stats=m.stats,counts=dict(counts),
                    tiles=grid.counts,grid_bounds=grid.bounds,checks=stats,east=dict(east),
                    alerts=failures,dem=dem.dependencies(grid.bounds),review_labels=TRIGGERS,
                    content_sha256=objects_digest(db))
    manifest["pair"] = key([manifest["map"],manifest["rules"],manifest["dem"],manifest["content_sha256"]])
    db.executemany("INSERT INTO meta VALUES (?,?)",
                   [(k,encode(v).decode()) for k,v in manifest.items()])
    db.commit()
    if output:
        table(output/"地图对象变化.csv","类型|编号|变化|旧范围_XZ|新范围_XZ",changes)
        table(output/"分块核对.csv","块X|块Z|依赖变化|高程缓存复用|最小_m|最大_m|水面格点|高程与水面指纹|依赖指纹",grid.rows)
        table(output/"街段候选高程.csv","区县|镇街|编号|街道|几何状态|样点数|入口X|入口Z|入口原始DSM_m|入口候选_m|沿线候选最低_m|沿线候选最高_m|119以东样点|119以东零值|复核标记",summaries)
        table(output/"复核对象.csv","类型|编号|复核标记|范围_XZ",review)
        table(output/"清源与小岞样例.csv","区县|镇街|编号|街道|原线样点顺序|X_m|Z_m|候选高程_m|复核标记",local)
        save_json(output/"manifest.json",manifest)
    return manifest


def run_build(source, dest, dem_root, previous_file=None, fetch=False, verify=False):
    print(f"读取 {source.version} @ {source.rev[:12]}",flush=True)
    m = load_map(source)
    print(f"装配 {m.stats['town_count']} 个镇街，{len(m.towns)} 段，{len(m.objects)} 个对象",flush=True)
    dem = DEM(dem_root,extent(m.coverage()),fetch)
    parent = connect_readonly(previous_file) if previous_file else None
    dest.mkdir(exist_ok=False)
    db = sqlite3.connect(dest/"terrain.sqlite")
    try:
        db.execute("PRAGMA journal_mode=MEMORY")
        config = dict(map=dict(revision=source.rev,directory=source.version,files=source.files),
                      rules=policy(),horizontal="WGS84",vertical="EGM2008 cm",
                      origin=ORIGIN,scale=SCALE,tile_m=SIZE,step_m=STEP)
        if parent:
            old = previous(parent)
            check(objects_digest(parent)==old["content_sha256"], "旧清单损坏")
            config["parent"] = old["pair"]
        result = build(db,m,dem,config,parent,dest)
        print(f"{source.version} {dict(result['tiles'])} 结果 {result['content_sha256'][:16]}",flush=True)
        if verify:
            print("无缓存全量重建并比对每个对象、每个分块",flush=True)
            fresh = sqlite3.connect(":memory:")
            try:
                clean = build(fresh,m,dem,{"map":config["map"],"rules":policy()})
                check(clean["pair"] == result["pair"],"增量结果和全量重建不符")
                for field in ("checks","alerts","east","stats"):
                    check(clean[field]==result[field], "全量统计不符 "+field)
                save_json(dest/"全量复算.json",{"match":True, "incremental":result["content_sha256"],
                                               "full":clean["content_sha256"], "objects":len(m.objects),
                                               "tiles":result["tiles"]["active"]})
            finally:
                fresh.close()
        return result
    finally:
        db.close()
        if parent:
            parent.close()
