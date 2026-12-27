"""Read the v0.4/v0.5 data model without importing or executing the game."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
import math
import re

from .common import (ORIGIN, bounds, check, encode, key, padded, pick, union, xz)

WORLD = "expansion/world/"
ROAD_FIELDS = ("roadId roadIds originRoadId wayId sourceWayIds baseIndex width points "
               "entry highway surface foot access bridge tunnel layer oneway walkable "
               "walkRole bicycle motorVehicle stairs junction")
FRONT_FIELDS = "x z yaw w d door roadPoint doorPath footprintId"
GROUPS = ("fz", "lc", "jn", "js")


@dataclass(slots=True)
class Item:
    kind: str
    fid: str
    data: dict
    box: tuple
    sig: str
    refs: tuple = ()

    @property
    def ident(self):
        return self.kind, self.fid


@dataclass
class MapData:
    objects: dict = field(default_factory=dict)
    towns: dict = field(default_factory=dict)
    waters: list = field(default_factory=list)
    extents: list = field(default_factory=list)
    stats: dict = field(default_factory=dict)
    # Only fields used by terrain derivation participate in the semantic key.

    def put(self, kind, fid, data, box, refs=()):
        fid = str(fid)
        check(fid and (kind, fid) not in self.objects, f"对象重复 {kind}/{fid}")
        check(all(math.isfinite(v) for v in box), f"范围无效 {kind}/{fid}")
        self.objects[kind, fid] = Item(kind, fid, data, box, key(data), tuple(refs))

    def coverage(self):
        return padded(union(self.extents + [v.box for v in self.objects.values()]), 300)


def ring_signature(ring):
    pts = tuple(map(tuple, ring))
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    check(len(pts) >= 3, "建筑环少于三点")
    return min(s[i:] + s[:i] for s in (pts, pts[::-1]) for i in range(len(s)))


def group_scene(g, m):
    """Keep the full multiset under each ID, even if the envelope has not changed."""
    for name, kind in (("roads", "road"), ("buildings", "building")):
        grouped = defaultdict(list)
        for row in g[name]:
            if kind == "road":
                part = {k: v for k, v in row.items() if k != "id"}
                check(len(part["points"]) >= 2, "缺少路面折点")
                if "heights" in part:
                    check(len(part["heights"]) == len(part["points"]), "分层高度与折点不对应")
            else:
                part = {"ring": ring_signature(row["ring"])}
            grouped[row["id"]].append(part)
        for fid, parts in grouped.items():
            parts.sort(key=encode)
            box = union([padded(bounds(p["points"]), p["width"]/2)
                         if kind == "road" else bounds(p["ring"]) for p in parts])
            refs = [("base", fid)] if kind == "road" else [("door",fid)]
            m.put(kind, fid, {"parts": parts}, box, refs)
        m.stats[kind+"_parts"] = len(g[name])
        m.stats[kind+"_multi"] = sum(len(a)>1 for a in grouped.values())


def corrected(c, patch):
    if patch is None:
        return c
    pts = patch["points"]
    x, z = c["entry"]
    best, landing = math.inf, None
    for (u, v), (a, b) in zip(pts, pts[1:]):
        dx, dz = a-u, b-v
        if dx or dz:
            t = max(0, min(1, ((x-u)*dx + (z-v)*dz)/(dx*dx + dz*dz)))
            pos = [u+t*dx, v+t*dz]
            d = math.dist(pos, c["entry"])
            if d < best:
                best, landing = d, pos
    check(landing is not None, "绕行折线无效 " + c["id"])
    entry = patch.get("entry", c["entry"] if best <= .1 else landing)
    return dict(c, points=pts, entry=entry)


def registration(s):
    # Reject an unregistered expansion instead of silently dropping an entire town.
    index = s.text(WORLD+"index.ts")
    streets = s.text(WORLD+"streets.ts")
    names = set()
    for p in s.paths:
        a = re.fullmatch(re.escape(s.version)+r"/expansion/([^/]+)/(?:base|corridors|towns|places)\.json", p)
        if a:
            names.add(a[1])
    check(not (names - {*GROUPS, "geo", "region5"}),
          "发现未知地图目录，须核对装配 " + ", ".join(sorted(names - {*GROUPS, "geo", "region5"})))
    extra = "region5" in names
    check(extra == ("../region5/base.json" in index) == ("../region5/" in streets),
          "region5 底图与街段装配入口不一致")
    check("../../../v0.3/expansion/geo/base.json" in index, "旧底图入口改变，请检查读取规则")
    check("101020" in index and "110770" in index and all(str(v) in index for v in ORIGIN),
          "投影规则改变，请重新校准地图")
    return extra


def add_area(m, region, old, extra, meta, access):
    # Reconstruct worldBounds (with additional object extents as a safety margin).
    for area in (region, old, extra):
        if not area:
            continue
        check(tuple(area["origin"]) == ORIGIN, "地图原点与钟楼坐标不一致")
        points = []
        for x, z, w, d, *_ in area["lots"]:
            r = math.hypot(w, d) / 2
            points.extend(((x-r, z-r), (x+r, z+r)))
        points.extend(v[:2] for v in area["trees"])
        points.extend(p for body in area["parks"] for ring in body for p in ring)
        if points:
            m.extents.append(bounds(points))
        for body in area["water"]:
            if body and body[0]:
                m.waters.append(body)
                m.extents.append(bounds(body[0]))
    n0, n1 = len(region["roads"]), len(old["roads"])
    flags = defaultdict(list)
    if extra:
        check(access["start"] == n0 and access["end"] == n0+n1, "通行限制的底图范围异常")
        check(len(meta) == len(extra["roads"]), "region5 道路与属性数量不一致")
        for name in ("ban", "trunk", "raised"):
            for idx in access[name]:
                flags[idx].append(name)
    for idx, row in enumerate(region["roads"] + old["roads"] + extra.get("roads", [])):
        width, a, b, ps = row
        fid = f"region:{idx}" if idx < n0 else f"base:{idx-n0}"
        data = {"points": ps, "width": width, "type": [a, b]}
        if flags.get(idx):
            data["policy"] = flags[idx]
        if idx >= n0+n1:
            r = meta[idx-n0-n1]
            check(r["baseIndex"] == idx-n0, "新增道路索引错位 " + fid)
            data.update(pick(r, "walkable layer tunnel bridge foot access highway roadId wayId"))
        m.put("base", fid, data, padded(bounds(ps), width/2))


def maps(s, extra):
    m = MapData()
    region = s.read("public/region.json")
    legacy = s.read("/v0.3/expansion/geo/base.json")
    more = s.read("expansion/region5/base.json") if extra else {}
    fixes = {}
    for patch in s.read(WORLD+"surfaceWater.json")["changes"]:
        idx = patch["index"]
        ring = legacy["water"][idx][0]
        check([len(ring), ring[0]] == patch["signature"], "旧水体修正与底图不符")
        fixes[idx] = patch["water"]
    legacy["water"] = [r for i, body in enumerate(legacy["water"]) for r in fixes.get(i, [body])]
    meta, access = [], {}
    if extra:
        est = s.read(WORLD+"estuary5.json")
        check(region["water"][0][0] == est["sourceRing"] and len(more["water"]) == est["regionWaterCount"],
              "河口岸线修正与当前底图不符")
        region["water"][0] = est["newRing"]
        meta = s.read("expansion/region5/roadMeta.json")
        access = s.read("src/roadRouterAccess.json")
    add_area(m, region, legacy, more, meta, access)
    m.stats["waters"] = len(m.waters)
    return m


def add_corridors(s, m, extra):
    attrs = {r["roadId"]: r for r in s.read("expansion/geo/street_attributes.json")}
    patches = {}
    for label in ("site", "corner", "water"):
        for d in s.read(WORLD+label+"Detours.json"):
            check(d["id"] not in patches, "重复绕行")
            patches[d["id"]] = d
    m.stats["detours"] = len(patches)
    no_index, new_towns = [], set()
    for group in (*GROUPS, *(["region5"] if extra else [])):
        prefix = "expansion/"+group+"/"
        if group != "region5":
            for place in s.read(prefix+"places.json"):
                x, z = xz(place["lon"], place["lat"])
                data = pick(place, "door radius yaw")
                data["center"] = [x,z]
                m.put("place", place["id"], data, padded((x,z,x,z), place["radius"]))
        else:
            new_towns = {(d["district"],d["town"]) for d in s.read(prefix+"towns.json")}
            table = {r["roadId"]: r for r in s.read(prefix+"streets.json")}
        for row in s.read(prefix+"corridors.json"):
            c = corrected(row, patches.pop(row["id"], None))
            label = c["district"], c["town"]
            data = pick(c, ROAD_FIELDS)
            refs = []
            if group == "region5":
                check(label in new_towns, "未登记新增镇街 " + "/".join(label))
                check(c["roadId"] in table, "新增道路元数据缺失 " + c["roadId"])
                data["axis"] = pick(table[c["roadId"]], ROAD_FIELDS)
                if c["baseIndex"] >= 0:
                    target = "base:" + str(c["baseIndex"])
                    check(("base",target) in m.objects, "找不到道路 " + target)
                    refs.append(("base",target))
                else:
                    no_index.append(c["id"])
            elif c["roadId"] in attrs:
                data["accessInfo"] = pick(attrs[c["roadId"]], ROAD_FIELDS)
            box = padded(bounds([*c["points"], c["entry"]]), c["width"]/2)
            m.put("street", c["id"], data, box, refs)
            m.towns[c["id"]] = (*label, c["name"])
            for b in c["buildings"]:
                r = math.hypot(b["w"], b["d"])/2
                ps = [[b["x"], b["z"]]]
                ps.extend(b[k] for k in ("door", "roadPoint") if b.get(k))
                d = pick(b, FRONT_FIELDS)
                d["streetId"] = c["id"]
                m.put("front", b["id"], d, padded(bounds(ps),r),
                      [("street", c["id"]), ("door", b["id"])])
    check(not patches, "未生效绕行 " + str(list(patches)[:5]))
    town_keys = {tuple(t[:2]) for t in m.towns.values()}
    if extra:
        check(new_towns <= town_keys, "镇街已登记但没有加载街段")
        recommended = s.read("src/roadRouterTowns.json")
        check(set(recommended) == {"/".join(t) for t in town_keys}
              and all(i in m.towns and "/".join(m.towns[i][:2]) == k for k,i in recommended.items()),
              "镇街导航目录与实装街段不一致")
    m.stats.update(town_count=len(town_keys), without_base_index=len(no_index))


def add_links(s, m, extra):
    for row in s.read("src/roadRouterLinks.json"):
        d = pick(row,"points width streetIds separated structureId")
        # Legacy streetIds can also refer to a building or a named site.
        refs = [next(((kind,k) for kind in ("street","building","place")
                      if (kind,k) in m.objects), ("unresolved",k)) for k in row["streetIds"]]
        m.put("router",row["id"], d, padded(bounds(row["points"]), row["width"]/2),refs)
    doors = s.read(WORLD+"buildingLinks.json")
    if extra:
        doors.extend(s.read("src/sceneLinks5.json"))
    for row in doors:
        d = pick(row,"path roadId streetId sceneRoadId")
        refs = [("building",row["id"])]
        if d.get("sceneRoadId"):
            refs.append(("road",d["sceneRoadId"]))
        if d.get("streetId"):
            check(d["streetId"] in m.towns, "接线关联街段不存在 " + row["id"])
            refs.append(("street", d["streetId"]))
        m.put("door",row["id"],d,bounds(d["path"]),refs)
    for r in s.read(WORLD+"waterCrossings.json"):
        m.put("crossing",r["id"],r,bounds(r["points"]), [("road",r["roadId"])])
    for fn in (["waterCuts", "waterCuts5"] if extra else ["waterCuts"]):
        groups = defaultdict(list)
        for r in s.read(WORLD+fn+".json"):
            groups[r["roadId"]].append(r)
        for road, rows in groups.items():
            ps = [p[k] for r in rows for p in r["parts"] for k in ("a","b")]
            m.put("cut",fn+":"+road,{"records": sorted(rows, key=encode)},bounds(ps),[("road",road)])
    if extra:
        for r in s.read(WORLD+"layers5.json"):
            h = pick(r, "deck heights ramp rise start end structureId streetIds kind width roadId wayId")
            m.put("structure",f"{r['structureId']}@{r['start']}..{r['end']}", h,
                  bounds(h["deck"]), [("road",r["id"])])
        for r in s.read("src/roadRouterFerries.json"):
            d = pick(r, "main island water streetIds")
            m.put("ferry", r["id"], d, bounds([r["main"],r["island"],*r["water"]]),
                  [("street",k) for k in r["streetIds"]])


def load_map(source):
    extra = registration(source)
    m = maps(source, extra)
    add_corridors(source, m, extra)
    group_scene(source.read(WORLD+"sceneGeometry.json"), m)
    add_links(source, m, extra)
    m.stats["bounds"] = m.coverage()
    m.stats["corridor_vertices"] = sum(len(v.data["points"]) for v in m.objects.values()
                                       if v.kind == "street")
    return m
