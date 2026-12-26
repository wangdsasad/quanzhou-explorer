#!/usr/bin/env python3
"""Build local fz/js corridor baselines from v0.4 geodata only."""
from __future__ import annotations

import hashlib
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

GEO = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent
GROUPS = {
    "fz": {"district": "丰泽区", "towns": {"丰泽街道", "泉秀街道", "东湖街道", "北峰街道", "华大街道", "城东街道", "临海街道"}},
    "js": {"district": "晋江市", "towns": {"磁灶镇", "内坑镇", "东石镇", "永和镇", "英林镇", "龙湖镇"}},
}


def load(name: str):
    return json.loads((GEO / name).read_text(encoding="utf-8"))


def dump(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def parse_levels(value: str):
    if not value:
        return None
    try:
        n = float(value.replace(",", ".").split(";")[0].strip())
    except ValueError:
        return None
    return round(n, 1) if 1 <= n <= 70 else None


def colors_for(kind: str):
    # Neutral placeholder styles are explicitly inferred, with no video evidence.
    if kind in {"house", "detached", "residential", "terrace"}:
        return "#cbb99d", "#8f6556", "pitched"
    if kind in {"industrial", "warehouse", "factory"}:
        return "#b8b8b0", "#73787b", "flat"
    if kind in {"commercial", "retail", "office", "apartments"}:
        return "#c8c6bf", "#72777a", "flat"
    if kind in {"temple", "church", "mosque"}:
        return "#c9b294", "#955542", "pitched"
    return "#c4c3bc", "#777a7a", "flat"


def line_mid_heading(line: LineString, water, bridge: bool):
    mid_distance = line.length / 2
    station = mid_distance
    if not bridge and not water.is_empty and water.covers(line.interpolate(station)):
        safe = [line.length * i / 40 for i in range(41) if not water.covers(line.interpolate(line.length * i / 40))]
        if safe:
            station = min(safe, key=lambda value: (abs(value - mid_distance), value))
    epsilon = min(3.0, max(0.1, line.length / 4))
    before = line.interpolate(max(0.0, station - epsilon))
    after = line.interpolate(min(line.length, station + epsilon))
    dx, dz = after.x - before.x, after.y - before.y
    point = line.interpolate(station)
    return [round(point.x, 2), round(point.y, 2)], round(math.atan2(dx, dz), 6), bool(not bridge and not water.is_empty and water.covers(point))


def footprint_polygon(row: dict, attrs: dict) -> Polygon:
    return Polygon(row["ring"], attrs.get("innerRings", []))


def main():
    roads = load("streets.json")
    road_attrs = {row["roadId"]: row for row in load("street_attributes.json")}
    footprints = load("footprints.json")
    footprint_attrs = {row["buildingId"]: row for row in load("footprint_attributes.json")}
    base = load("base.json")
    water_geoms = []
    water_sources = [("v0.4/expansion/geo/base.json", base.get("water", []))]
    legacy_path = GEO.parents[2] / "v0.2" / "public" / "region.json"
    if legacy_path.is_file():
        legacy = json.loads(legacy_path.read_text(encoding="utf-8"))
        water_sources.append(("v0.2/public/region.json", legacy.get("water", [])))
    for _source, features in water_sources:
        for rings in features:
            if rings and len(rings[0]) >= 4:
                try:
                    water_geoms.append(Polygon(rings[0], rings[1:]))
                except Exception:
                    pass
    water = unary_union(water_geoms) if water_geoms else Polygon()

    all_corridors = {}
    all_audits = {}
    for group, spec in GROUPS.items():
        town_set = spec["towns"]
        group_roads = [row for row in roads if row["town"] in town_set]
        group_buildings = [row for row in footprints if row["town"] in town_set]
        per_town_roads: dict[str, list[dict]] = defaultdict(list)
        per_town_buildings: dict[str, list[dict]] = defaultdict(list)
        for row in group_roads:
            points = row["points"]
            if len(points) >= 2:
                item = dict(row)
                item["line"] = LineString(points)
                per_town_roads[row["town"]].append(item)
        for row in group_buildings:
            per_town_buildings[row["town"]].append(row)

        assigned: dict[str, list[tuple[dict, float]]] = defaultdict(list)
        nearest_distances = {}
        for town, town_buildings in per_town_buildings.items():
            candidates = per_town_roads.get(town, [])
            if not candidates:
                continue
            for building in town_buildings:
                meta = footprint_attrs[building["buildingId"]]
                poly = footprint_polygon(building, meta)
                distances = [(float(poly.distance(road["line"])), road["roadId"], road) for road in candidates]
                distance, _road_id, nearest = min(distances, key=lambda item: (item[0], item[1]))
                assigned[nearest["roadId"]].append((building, distance))
                nearest_distances[building["buildingId"]] = distance

        corridors = []
        source_to_corridor = {}
        by_id = {}
        for road in group_roads:
            attr = road_attrs[road["roadId"]]
            line = LineString(road["points"])
            entry, heading, entry_water_conflict = line_mid_heading(line, water, bool(attr["bridge"]))
            items = sorted(assigned.get(road["roadId"], []), key=lambda row: row[0]["buildingId"])
            corridor_id = f"{group}-r2-{hashlib.sha1(road['roadId'].encode('utf-8')).hexdigest()[:14]}"
            source_to_corridor[road["roadId"]] = corridor_id
            building_rows = []
            for footprint, distance in items:
                meta = footprint_attrs[footprint["buildingId"]]
                kind = meta.get("building") or "unknown"
                wall, roof, roof_type = colors_for(kind)
                floors = parse_levels(meta.get("levels", ""))
                floor_estimate = floors if floors is not None else max(1, round((float(footprint["h"]) - 0.8) / 3.1))
                width = float(footprint["w"])
                bay_estimate = max(1, min(12, round(width / 4.0)))
                building_id = f"{group}-r2-b-{hashlib.sha1(footprint['buildingId'].encode('utf-8')).hexdigest()[:16]}"
                poly = footprint_polygon(footprint, meta)
                road_overlap_area = float(poly.intersection(line.buffer(float(road["width"]) / 2, cap_style="flat")).area)
                water_overlap_area = float(poly.intersection(water).area) if not water.is_empty else 0.0
                building_rows.append({
                    "id": building_id, "x": footprint["x"], "z": footprint["z"],
                    "w": footprint["w"], "d": footprint["d"], "yaw": footprint["yaw"], "h": footprint["h"],
                    "floors": floors, "floorEstimate": floor_estimate, "kind": kind,
                    "wall": wall, "roof": roof, "roofType": roof_type, "bays": bay_estimate,
                    "style": "中性外观占位；颜色、屋顶与开间均为推断，未由视频或现场画面核实",
                    "basis": "footprint", "styleBasis": "inferred", "heightBasis": meta.get("heightSource", "unknown"),
                    "sourceIds": [], "footprintId": footprint["buildingId"],
                    "roadDistanceM": round(distance, 2),
                    "frontageStatus": "near-road" if distance <= 30.0 else "remote-reference-over-30m",
                    "roadOverlapM2": round(road_overlap_area, 2), "roadConflict": road_overlap_area > 0.25,
                    "waterOverlapM2": round(water_overlap_area, 2), "waterConflict": water_overlap_area > 0.25,
                })
            display_name = road.get("name") or f"未命名街段 {road['roadId'][-6:]}"
            near_30 = sum(distance <= 30.0 for _, distance in items)
            summary = f"OSM路段基线。附近30米内有{near_30}栋已定位OSM建筑轮廓，已分配轮廓{len(items)}栋。无画面证据，未扩写无轮廓街段的建筑。"
            corridor = {
                "id": corridor_id, "district": spec["district"], "town": road["town"],
                "name": display_name, "roadId": road["roadId"], "points": road["points"],
                "width": road["width"], "entry": entry, "heading": heading,
                "summary": summary, "sourceIds": [], "buildings": building_rows,
                "highway": attr["highway"], "walkRole": attr["walkRole"], "bridge": attr["bridge"],
                "tunnel": attr["tunnel"], "layer": attr["layer"], "access": attr["access"],
                "sourceWayIds": attr["sourceWayIds"], "entryWaterConflict": entry_water_conflict,
            }
            corridors.append(corridor)
            by_id[corridor_id] = corridor

        road_overlap = []
        water_overlap = []
        road_water_crossings = []
        pair_overlap = []
        entry_in_water = []
        for corridor in corridors:
            line = LineString(corridor["points"])
            if not water.is_empty:
                water_line_overlap = line.intersection(water)
                if float(water_line_overlap.length) > 4.0:
                    road_water_crossings.append({"corridorId": corridor["id"], "roadId": corridor["roadId"], "overlapLengthM": round(float(water_line_overlap.length), 2), "bridge": corridor["bridge"], "walkRole": corridor["walkRole"]})
            buffered = line.buffer(float(corridor["width"]) / 2.0, cap_style="flat")
            for building in corridor["buildings"]:
                footprint = next(row for row in group_buildings if row["buildingId"] == building["footprintId"])
                poly = footprint_polygon(footprint, footprint_attrs[footprint["buildingId"]])
                intersection = float(poly.intersection(buffered).area)
                if intersection > 0.25:
                    road_overlap.append({"corridorId": corridor["id"], "buildingId": building["id"], "footprintId": building["footprintId"], "roadOverlapM2": round(intersection, 2), "bridge": corridor["bridge"]})
                if not water.is_empty:
                    area = float(poly.intersection(water).area)
                    if area > 0.25:
                        water_overlap.append({"corridorId": corridor["id"], "footprintId": building["footprintId"], "waterOverlapM2": round(area, 2)})
            if not water.is_empty and water.covers(Point(corridor["entry"])):
                entry_in_water.append({"corridorId": corridor["id"], "roadId": corridor["roadId"], "bridge": corridor["bridge"]})

        # Pairwise footprint overlap is checked per town and deduplicated by ordered IDs.
        colliding_footprint_ids = set()
        for town, rows in per_town_buildings.items():
            polys = [footprint_polygon(row, footprint_attrs[row["buildingId"]]) for row in rows]
            tree = STRtree(polys)
            for i, poly in enumerate(polys):
                for jv in tree.query(poly):
                    j = int(jv)
                    if j <= i:
                        continue
                    area = float(poly.intersection(polys[j]).area)
                    if area > 1.0:
                        pair_overlap.append({"town": town, "footprintIds": [rows[i]["buildingId"], rows[j]["buildingId"]], "overlapM2": round(area, 2)})
                        colliding_footprint_ids.update((rows[i]["buildingId"], rows[j]["buildingId"]))
        for corridor in corridors:
            for building in corridor["buildings"]:
                building["footprintOverlapWarning"] = building["footprintId"] in colliding_footprint_ids

        towns = []
        for town in sorted(town_set):
            town_corridors = [row for row in corridors if row["town"] == town]
            town_buildings = [b for row in town_corridors for b in row["buildings"]]
            towns.append({
                "town": town, "corridorCount": len(town_corridors),
                "roadLengthKm": round(sum(sum(math.dist(a, b) for a, b in zip(row["points"], row["points"][1:])) for row in town_corridors) / 1000, 2),
                "assignedFootprints": len(town_buildings),
                "nearRoadFootprints30m": sum(b["roadDistanceM"] <= 30 for b in town_buildings),
                "remoteFootprintsOver30m": sum(b["roadDistanceM"] > 30 for b in town_buildings),
                "uncoveredMappedFootprints": max(0, len(per_town_buildings[town]) - len(town_buildings)),
                "corridorsWithoutFootprints": sum(not row["buildings"] for row in town_corridors),
            })

        assigned_ids = [b["footprintId"] for row in corridors for b in row["buildings"]]
        source_count = Counter(row["town"] for row in corridors)
        checks = {
            "allExpectedTownsPresent": {row["town"] for row in towns} == town_set,
            "corridorIdsUnique": len({row["id"] for row in corridors}) == len(corridors),
            "everyRoadIdResolvesToGeoStreets": all(row["roadId"] in road_attrs for row in corridors),
            "everyAssignedFootprintResolves": all(b["footprintId"] in footprint_attrs for row in corridors for b in row["buildings"]),
            "eachMappedFootprintAssignedAtMostOnce": len(assigned_ids) == len(set(assigned_ids)),
            "sourceIdsAreArrays": all(isinstance(row["sourceIds"], list) and all(isinstance(x, str) for x in row["sourceIds"]) for row in corridors),
            "corridorRoadGeometryHasTwoPoints": all(len(row["points"]) >= 2 for row in corridors),
            "noFootprintGeometryWasRecreated": all(b["basis"] == "footprint" and b["footprintId"] for row in corridors for b in row["buildings"]),
        }
        group_audit = {
            "passed": all(checks.values()), "checks": checks,
            "towns": towns, "corridors": len(corridors), "assignedFootprints": len(assigned_ids),
            "unassignedFootprints": sorted(set(row["buildingId"] for row in group_buildings) - set(assigned_ids)),
            "roadBufferOverlapCount": len(road_overlap), "roadBufferOverlaps": road_overlap[:500],
            "roadWaterCrossingCountOver4m": len(road_water_crossings), "roadWaterCrossingsOver4m": road_water_crossings[:500],
            "roadWaterCrossingsWithoutBridgeTag": sum(not row["bridge"] for row in road_water_crossings),
            "waterFootprintOverlapCount": len(water_overlap), "waterFootprintOverlaps": water_overlap[:500],
            "buildingPairOverlapCount": len(pair_overlap), "buildingPairOverlaps": pair_overlap[:500],
            "entryInsideMappedWaterCount": len(entry_in_water), "entryInsideMappedWater": entry_in_water[:500],
            "waterSourcesChecked": [source for source, _features in water_sources],
            "sourceIdsEmptyBecauseNoMediaEvidenceWasUsed": True,
            "styleBasis": "all wall/roof/roofType/bays values are inferred neutral placeholders, not visual evidence",
        }
        dump(OUT / group / "corridors.json", corridors)
        dump(OUT / group / "audit.json", group_audit)
        all_corridors[group] = len(corridors)
        all_audits[group] = group_audit

    dump(OUT / "corridor_summary.json", {"groups": all_audits, "allCorridors": all_corridors, "sourceFiles": ["streets.json", "street_attributes.json", "footprints.json", "footprint_attributes.json", "base.json"]})
    print(json.dumps({"fz": {"corridors": all_corridors["fz"], "footprints": all_audits["fz"]["assignedFootprints"], "roadOverlaps": all_audits["fz"]["roadBufferOverlapCount"], "waterOverlaps": all_audits["fz"]["waterFootprintOverlapCount"], "pairOverlaps": all_audits["fz"]["buildingPairOverlapCount"]}, "js": {"corridors": all_corridors["js"], "footprints": all_audits["js"]["assignedFootprints"], "roadOverlaps": all_audits["js"]["roadBufferOverlapCount"], "waterOverlaps": all_audits["js"]["waterFootprintOverlapCount"], "pairOverlaps": all_audits["js"]["buildingPairOverlapCount"]}}, ensure_ascii=False), flush=True)
    if not all(item["passed"] for item in all_audits.values()):
        raise SystemExit("Standby corridor audit failed")


if __name__ == "__main__":
    main()
