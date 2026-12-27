"""Propose terrain-following elevations, never claim survey-level heights or access."""
from __future__ import annotations

from math import dist
from statistics import median

from .common import densify, lonlat
from .elevation import rc

TRIGGERS = {
    "water": "附近水面格，核对岸线、桥台或码头",
    "nonpositive": "原始高程含零或负值，不能直接判水",
    "steep": "地表剖面局部坡度超过筛查值，复核切坡与台阶",
    "separate": "桥隧或异层，地表只作参考",
    "structure": "原始局部高差已保留，复核净空与两端标高",
    "ferry": "保留渡运、航线和独立水位",
    "cut": "保留涉水裁切",
    "crossing": "复核过水位置",
    "steps": "台阶需保留局部高差",
    "base_spread": "基础采样高差较大，复核台基与门槛",
    "unknown_route": "路网关联编号须另核",
}


def separated(d):
    return (d.get("bridge") or d.get("tunnel") or "raised" in d.get("policy",[])
            or d.get("separated") or str(d.get("layer",0)) not in ("0","0.0","","None"))


class Profile:
    def __init__(self, grid):
        self.grid = grid
        self.alerts = set()

    def point(self, pt):
        x,z = pt
        cm, wet = self.grid.sample(x,z)
        if wet:
            self.alerts.add("water")
        return [x,z,cm]

    def line(self, ps, heights=None):
        if heights is not None:
            # Preserve the given vertical curve relative to the grade between landings.
            self.alerts.add("structure")
            a,b = self.point(ps[0])[2],self.point(ps[-1])[2]
            s = [0.]
            for p,q in zip(ps, ps[1:]):
                s.append(s[-1]+dist(p,q))
            return [[x,z,round(a+(b-a)*u/max(s[-1],1e-9)+100*h)]
                    for (x,z),u,h in zip(ps,s,heights)]
        nodes = [self.point(p) for p in densify(ps)]
        for p,q in zip(nodes,nodes[1:]):
            run = dist(p[:2],q[:2])
            if run >= 5 and abs(q[2]-p[2])>25*run:
                self.alerts.add("steep")
                break
        return nodes

    def street(self, d):
        line = self.line(d["points"])
        # Also retain raw DSM diagnostics separately from filtered ground.
        raw = self.grid.dem
        east = east_zero = zero = negative = 0
        values = []
        for x,z,_ in line:
            i,j = rc(x,z)
            h = float(raw.raw[round(i)-raw.row0,round(j)-raw.col0])
            values.append(h)
            if lonlat(x,z)[0] >= 119:
                east += 1
                east_zero += h == 0
            zero += h == 0
            negative += h < 0
        if zero or negative:
            self.alerts.add("nonpositive")
        x,z = d["entry"]
        i,j = rc(x,z)
        ent = float(raw.raw[round(i)-raw.row0,round(j)-raw.col0])
        return {"line":line, "entry":self.point(d["entry"]), "raw_entry_m":round(ent,4),
                "raw_min_m":round(min(values),4), "raw_max_m":round(max(values),4),
                "zeros":zero, "negative":negative, "east":east, "east_zero":east_zero}


def propose(m, grid, item):
    p = Profile(grid)
    d,k,fid = item.data,item.kind,item.fid
    if separated(d) or separated(d.get("accessInfo",{})) or any(
            r in m.objects and r[0]=="base" and separated(m.objects[r].data) for r in item.refs):
        p.alerts.add("separate")
    if d.get("highway") == "steps":
        p.alerts.add("steps")
    if k=="street":
        result = p.street(d)
    elif k=="road":
        result = {"parts":[{"line":p.line(row["points"],row.get("heights")),
                             "width":row["width"],"kind":row.get("kind","ground"),
                             "structure":row.get("structureId")}
                           for row in d["parts"]]}
    elif k in ("building","front"):
        if k=="building":
            rings = [r["ring"] for r in d["parts"]]
        else:
            rings = [[(d["x"],d["z"])]]
        ps = [p.point(a) for ring in rings for a in ring]
        y = [pt[2] for pt in ps]
        link = m.objects.get(("door",fid))
        landing = link.data["path"][-1] if link else d.get("roadPoint")
        pad = p.point(landing)[2] if landing else round(median(y))
        if max(y+[pad])-min(y+[pad]) > 150:
            p.alerts.add("base_spread")
        result = {"pad_cm":pad, "anchor":"road" if landing else "surface",
                  "low_cm":min(y),"high_cm":max(y),"rings":len(rings)}
    elif k=="door":
        line = p.line(d["path"])
        result = {"line":line,"pad_cm":line[-1][2],"road":d.get("sceneRoadId",d["roadId"])}
    elif k=="structure":
        result = {"line":p.line(d["deck"],d["heights"]), "relative_m":d["heights"],
                  "kind":d["kind"],"structure":d["structureId"]}
    elif k=="ferry":
        p.alerts.add("ferry")
        result = {"shore_points":[p.point(d["main"]),p.point(d["island"])],
                  "waterline":d["water"],"water_level_cm":None}
    elif k=="cut":
        p.alerts.add("cut")
        result = {"intervals":d["records"]}
    elif k=="place":
        result = {"center":p.point(d["center"]), "local_door":d.get("door")}
    else:
        if k=="crossing":
            p.alerts.add("crossing")
        if k=="router" and any(ref not in m.objects for ref in item.refs):
            p.alerts.add("unknown_route")
        result = {"line":p.line(d["points"])}
    return result,sorted(p.alerts)
