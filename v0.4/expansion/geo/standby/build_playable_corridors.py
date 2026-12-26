#!/usr/bin/env python3
"""Build collision-screened fz/js corridors for the v0.4 world street interface.

Only local v0.4 geo files and already-recorded local evidence are read. The two
group corridors.json files are the only files written outside geo/standby.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

from shapely import wkb
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, unary_union
from shapely.strtree import STRtree

GEO = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent
EXPANSION = GEO.parent
GROUPS = {
    "fz": {"district": "丰泽区", "towns": ["丰泽街道", "泉秀街道", "东湖街道", "北峰街道", "华大街道", "城东街道", "临海街道"]},
    "js": {"district": "晋江市", "towns": ["磁灶镇", "内坑镇", "东石镇", "永和镇", "英林镇", "龙湖镇"]},
}
WALK_HIGHWAYS = {"residential", "living_street", "unclassified", "tertiary", "tertiary_link", "service", "pedestrian", "footway", "path", "steps"}
DENIED_ACCESS = {"private", "no", "permit", "agricultural", "forestry", "customers", "delivery"}
DENIED_SERVICE = {"driveway", "parking_aisle", "emergency_access", "private"}
MAX_ASSIGN_DISTANCE_M = 75.0
ROAD_BUFFER_CONFLICT_M2 = 5.0
WATER_CONFLICT_M2 = 0.25

# Named public footage is linked only to the OSM source roads that can be
# geographically supported.  Secondary roads are included below only for the
# explicitly named Tongyuan night-market footage, with the pedestrian-side
# interpretation kept explicit in each record.
TONGYUAN_ROADS = {
    "osm-road-fz-530cd2738232e5f3",
    "osm-road-fz-73b65eb3dd867f22",
    "osm-road-fz-7b7c99ae11ceb3e5",
}
ROUTE_EVIDENCE_IDS = {
    **{road_id: ["fz-chengdong-20261117-0615", "fz-chengdong-20261117-0630"] for road_id in TONGYUAN_ROADS},
    "osm-road-js-5178c270a15616b0": [
        "jn-yinglin-20250830-0080", "jn-yinglin-20250830-0120",
        "jn-yinglin-20250830-0140", "jn-yinglin-20250830-0160",
    ],
    "osm-road-js-fe124fd1116799f9": ["jn-yinglin-20250917-0080"],
    "osm-road-js-26a711a293f811b0": ["jn-longhu-20231124-0100", "jn-longhu-20231124-0120", "jn-longhu-20231124-0140"],
}
TOWN_CONTEXT_ONLY_EVIDENCE_IDS = {"jn-dongshi-20251121-0040", "jn-dongshi-20251121-0080"}

# Exact centerline probes from the current local runtime. Roads remain in the
# OSM index, while their pedestrian extent is limited to the proved dry entry
# because the five QA samples mostly fall in the one-sided OSM coastline band.
CENTERLINE_GROUND_GAPS = {
    "fz-r2-99fe732c483e5c": {"groundSamples": 0, "coastlineWaterMaskSamples": 5},
    "fz-r2-53a956b04af57d": {"groundSamples": 0, "coastlineWaterMaskSamples": 5},
    "fz-r2-d943d30559d095": {"groundSamples": 0, "coastlineWaterMaskSamples": 5},
    "fz-r2-3d60ff47adbfb3": {"groundSamples": 0, "coastlineWaterMaskSamples": 5},
    "fz-r2-0c742cd9b00984": {"groundSamples": 1, "coastlineWaterMaskSamples": 4},
    "fz-r2-c0a435e5bd1947": {"groundSamples": 1, "coastlineWaterMaskSamples": 4},
    "fz-r2-adad4095e382f8": {"groundSamples": 1, "coastlineWaterMaskSamples": 4},
    "js-r2-1acbc6182ab17f": {"groundSamples": 1, "coastlineWaterMaskSamples": 4},
}


def world_point(lon: float, lat: float) -> Point:
    return Point((lon - 118.5865803) * 101020.0, (24.9153194 - lat) * 110770.0)


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def parts(geom, kind: str):
    if geom is None or geom.is_empty:
        return []
    if geom.geom_type == kind:
        return [geom]
    if hasattr(geom, "geoms"):
        result = []
        for child in geom.geoms:
            result.extend(parts(child, kind))
        return result
    return []


def ring_polygon(row: dict, attrs: dict) -> Polygon:
    return Polygon(row["ring"], attrs.get("innerRings", []))


def corridor_line(row: dict) -> LineString:
    return LineString(row["points"])


def hash_id(prefix: str, value: str, size: int = 14) -> str:
    return f"{prefix}{hashlib.sha1(value.encode('utf-8')).hexdigest()[:size]}"


def dry_entry(line: LineString, water, model_buildings: list[Polygon], model_tree, width: float,
              preferred_anchor=None, side_offset: float = 0.0, town_geom=None, avoid_points=()):
    """Choose a dry approach point and, when requested, use its frontage side."""
    if line.length <= 0:
        return None
    stations = [line.length * i / 60 for i in range(61)]
    if preferred_anchor is None:
        stations.sort(key=lambda station: (abs(station - line.length / 2), station))
    else:
        stations.sort(key=lambda station: (line.interpolate(station).distance(preferred_anchor), station))
    for station in stations:
        point = line.interpolate(station)
        eps = min(2.0, max(0.1, line.length / 10))
        before = line.interpolate(max(0.0, station - eps))
        after = line.interpolate(min(line.length, station + eps))
        dx, dz = after.x - before.x, after.y - before.y
        tangent_length = math.hypot(dx, dz) or 1.0
        nx, nz = -dz / tangent_length, dx / tangent_length
        candidates = [(point, width / 2 + 1.25)]
        if preferred_anchor is not None and side_offset > 0:
            side = 1.0 if (preferred_anchor.x - point.x) * nx + (preferred_anchor.y - point.y) * nz >= 0 else -1.0
            candidates = [
                (Point(point.x + nx * side * side_offset, point.y + nz * side * side_offset), 0.8),
                (Point(point.x + nx * side * max(0.0, side_offset - 1.0), point.y + nz * side * max(0.0, side_offset - 1.0)), 0.8),
                (point, width / 2 + 1.25),
            ]
        for candidate, clearance in candidates:
            if town_geom is not None and not town_geom.buffer(0.02).covers(candidate):
                continue
            if not water.is_empty and water.covers(candidate):
                continue
            if any(candidate.distance(other) < 8.0 for other in avoid_points):
                continue
            if model_tree is not None:
                nearby_indices = model_tree.query(candidate.buffer(clearance))
                if any(model_buildings[int(idx)].distance(candidate) < clearance for idx in nearby_indices):
                    continue
            heading = math.atan2(dx, dz) if preferred_anchor is None else math.atan2(preferred_anchor.x - candidate.x, preferred_anchor.y - candidate.y)
            return [round(candidate.x, 2), round(candidate.y, 2)], round(heading, 6), round(station, 2)
    return None


def shoreline_water_bands(lines):
    """Mirror the runtime's 260 m one-sided water bands from coastline ways."""
    bands = []
    shore_width, shore_step = 260.0, 150.0
    for line in lines:
        for left, right in zip(line, line[1:]):
            dx, dz = float(right[0]) - float(left[0]), float(right[1]) - float(left[1])
            length = math.hypot(dx, dz)
            if length < 0.1:
                continue
            pieces = max(1, math.ceil(length / shore_step))
            for piece in range(pieces):
                f0, f1 = piece / pieces, (piece + 1) / pieces
                ax, az = float(left[0]) + dx * f0, float(left[1]) + dz * f0
                bx, bz = float(left[0]) + dx * f1, float(left[1]) + dz * f1
                part = math.hypot(bx - ax, bz - az) or 1.0
                nx, nz = -(bz - az) / part, (bx - ax) / part
                ring = [(ax, az), (bx, bz), (bx + nx * shore_width, bz + nz * shore_width),
                        (ax + nx * shore_width, az + nz * shore_width), (ax, az)]
                polygon = Polygon(ring)
                if not polygon.is_empty and polygon.is_valid:
                    bands.append(polygon)
    return unary_union(bands) if bands else Polygon()


def dimension_polygon(x, z, w, d, yaw):
    c, s = math.cos(yaw), math.sin(yaw)
    corners = []
    for u, v in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)):
        corners.append((x + u*c + v*s, z - u*s + v*c))
    corners.append(corners[0])
    return Polygon(corners)


def build_runtime_road_grid(road_rows):
    """Mirror src/county.ts roadGrid, including its exact segment test input."""
    grid = defaultdict(list)
    segments = []
    for width, _lanes, _bridge, points in road_rows:
        width = float(width)
        for left, right in zip(points, points[1:]):
            dx, dz = float(right[0]) - float(left[0]), float(right[1]) - float(left[1])
            length = math.hypot(dx, dz)
            if length < 0.1:
                continue
            pieces = max(1, math.ceil(length / 80.0))
            for piece in range(pieces):
                f0, f1 = piece / pieces, (piece + 1) / pieces
                a = (float(left[0]) + dx * f0, float(left[1]) + dz * f0)
                b = (float(left[0]) + dx * f1, float(left[1]) + dz * f1)
                index = len(segments)
                segments.append((a, b, width))
                pad = width / 2 + 1.0
                for i in range(math.floor((min(a[0], b[0]) - pad) / 64.0), math.floor((max(a[0], b[0]) + pad) / 64.0) + 1):
                    for j in range(math.floor((min(a[1], b[1]) - pad) / 64.0), math.floor((max(a[1], b[1]) + pad) / 64.0) + 1):
                        grid[(i, j)].append(index)
    return grid, segments


def runtime_segment_hits_box(a, b, box, pad):
    """Reproduce the current runtime predicate so output buildings survive it."""
    x, z, width, depth, yaw = box
    c, s = math.cos(yaw), math.sin(yaw)

    def to_local(point):
        dx, dz = point[0] - x, point[1] - z
        return dx * c + dz * s, dz * c - dx * s

    half_width, half_depth = width / 2 + pad, depth / 2 + pad
    p, q = to_local(a), to_local(b)
    inside = lambda value: abs(value[0]) <= half_width and abs(value[1]) <= half_depth
    if inside(p) or inside(q):
        return True

    def orient(r, t, u):
        return (t[0] - r[0]) * (u[1] - r[1]) - (t[1] - r[1]) * (u[0] - r[0])

    def crosses(r, t, u, v):
        a1, a2 = orient(r, t, u), orient(r, t, v)
        b1, b2 = orient(u, v, r), orient(u, v, t)
        return a1 * a2 <= 0 and b1 * b2 <= 0

    edges = [((-half_width, -half_depth), (half_width, -half_depth)),
             ((half_width, -half_depth), (half_width, half_depth)),
             ((half_width, half_depth), (-half_width, half_depth)),
             ((-half_width, half_depth), (-half_width, -half_depth))]
    return any(crosses(p, q, u, v) for u, v in edges)


def runtime_road_clear(box, road_grid, road_segments):
    x, z, width, depth, yaw = box
    # The world passes safeStreetBox, whose collision angle is -building.yaw.
    box = (x, z, width, depth, -yaw)
    reach = math.hypot(width, depth) / 2 + 18.0
    seen = set()
    for i in range(math.floor((x - reach) / 64.0), math.floor((x + reach) / 64.0) + 1):
        for j in range(math.floor((z - reach) / 64.0), math.floor((z + reach) / 64.0) + 1):
            seen.update(road_grid.get((i, j), ()))
    for index in seen:
        a, b, road_width = road_segments[index]
        if runtime_segment_hits_box(a, b, box, road_width / 2 + 0.18):
            return False
    return True


def runtime_boxes_overlap(left, right, pad=0.0):
    """Match the engine's oriented-box SAT check for mapped and accepted buildings."""
    ax, az, aw, ad, aa = left
    bx, bz, bw, bd, ba = right
    dx, dz = bx - ax, bz - az
    for angle in (aa, ba):
        c, s = math.cos(angle), math.sin(angle)
        u, v = abs(dx * c + dz * s), abs(dz * c - dx * s)
        ra = aw / 2 * abs(math.cos(aa - angle)) + ad / 2 * abs(math.sin(aa - angle))
        rb = bw / 2 * abs(math.cos(ba - angle)) + bd / 2 * abs(math.sin(ba - angle))
        if u > ra + rb + pad:
            return False
        ru = aw / 2 * abs(math.sin(aa - angle)) + ad / 2 * abs(math.cos(aa - angle))
        rv = bw / 2 * abs(math.sin(ba - angle)) + bd / 2 * abs(math.cos(ba - angle))
        if v > ru + rv + pad:
            return False
    return True


def runtime_pair_conflict(candidate, other, pad=0.08):
    """Match the fixed runtime's a=-building.yaw XZ collision boxes."""
    x, z, width, depth, yaw = candidate
    other_x, other_z, other_width, other_depth, other_yaw = other
    candidate_runtime = (x, z, width, depth, -yaw)
    other_runtime = (other_x, other_z, other_width, other_depth, -other_yaw)
    return runtime_boxes_overlap(candidate_runtime, other_runtime, pad)


def runtime_model_conflict(candidate, existing_boxes, pad=0.08):
    """Reject any model pair the live signed-angle checks could block."""
    return any(runtime_pair_conflict(candidate, other, pad) for other in existing_boxes)


def build_runtime_obstacle_trees(base, legacy_path):
    lot_rows = list(base.get("lots", []))
    tree_rows = list(base.get("trees", []))
    if legacy_path.is_file():
        legacy = read_json(legacy_path)
        lot_rows.extend(legacy.get("lots", []))
        tree_rows.extend(legacy.get("trees", []))
    lot_polys = []
    lot_boxes = []
    for row in lot_rows:
        if len(row) >= 5 and all(math.isfinite(float(value)) for value in row[:5]):
            box = tuple(float(value) for value in row[:5])
            lot_boxes.append(box)
            lot_polys.append(dimension_polygon(box[0], box[1], box[2], box[3], box[4]))
    tree_points = []
    for row in tree_rows:
        if len(row) >= 2 and math.isfinite(float(row[0])) and math.isfinite(float(row[1])):
            tree_points.append(Point(float(row[0]), float(row[1])))
    largest_lot_radius = max((math.hypot(box[2], box[3]) / 2 for box in lot_boxes), default=0.0)
    return lot_polys, tree_points, STRtree(lot_polys) if lot_polys else None, STRtree(tree_points) if tree_points else None, lot_boxes, largest_lot_radius


def runtime_house_conflict(box, poly, lot_tree, lot_boxes, largest_lot_radius):
    if lot_tree is None:
        return False
    # The runtime's house grid compares centres within the full mapped-lot radius.
    query = poly.buffer(largest_lot_radius + 0.1, join_style="mitre")
    x, z, width, depth, yaw = box
    runtime_box = (x, z, width, depth, -yaw)
    return any(runtime_boxes_overlap(runtime_box, lot_boxes[int(index)], 0.08) for index in lot_tree.query(query))


def runtime_tree_conflict(x, z, width, depth, tree_tree):
    if tree_tree is None:
        return False
    reach = math.hypot(width, depth) / 2 + 7.3
    search = Point(x, z).buffer(reach)
    return any(Point(tree_tree.geometries[int(index)]).distance(Point(x, z)) < reach for index in tree_tree.query(search))


def rectangle_overlap_ratio(left: Polygon, right: Polygon) -> float:
    smaller = min(float(left.area), float(right.area))
    if smaller <= 0:
        return 0.0
    return float(left.intersection(right).area) / smaller


def rectangle_overlap_summary(buildings: list[dict]) -> tuple[float, int]:
    polygons = [dimension_polygon(row["x"], row["z"], row["w"], row["d"], row["yaw"]) for row in buildings]
    if not polygons:
        return 0.0, 0
    tree = STRtree(polygons)
    maximum, severe_count = 0.0, 0
    for index, poly in enumerate(polygons):
        for other_value in tree.query(poly):
            other_index = int(other_value)
            if other_index <= index:
                continue
            ratio = rectangle_overlap_ratio(poly, polygons[other_index])
            maximum = max(maximum, ratio)
            if ratio > 0.35:
                severe_count += 1
    return maximum, severe_count


def evidence_rows():
    paths = [EXPANSION / "fz" / "evidence.json", EXPANSION / "js" / "evidence.json", EXPANSION / "media" / "evidence.json", EXPANSION / "broadcast" / "evidence.json"]
    rows = []
    for path in paths:
        if path.is_file():
            try:
                parsed = read_json(path)
                if isinstance(parsed, list):
                    rows.extend(row for row in parsed if isinstance(row, dict) and isinstance(row.get("id"), str))
            except Exception:
                pass
    return rows


def choose_kind(meta: dict, town: str, highway: str, width: float, road_name: str):
    tags = meta.get("meaningTags", {})
    building = tags.get("building", "")
    specific = building and building != "yes"
    if specific:
        return building, "osm-building-tag"
    for key in ("industrial", "shop", "office", "amenity", "healthcare", "craft", "tourism"):
        value = tags.get(key)
        if value:
            return f"{key}:{value}", "osm-use-tag"
    text = (road_name + " " + str(tags.get("name", ""))).lower()
    if any(word in text for word in ("工业", "企业", "产业", "厂", "园区")) or width >= 24:
        return "industrial-or-warehouse-frontage", "inferred-from-road-and-footprint"
    if town in {"英林镇", "龙湖镇", "东石镇", "永和镇", "磁灶镇", "内坑镇"} and highway in {"residential", "unclassified", "living_street"}:
        return "rural-mixed-use-house", "inferred-from-town-and-local-road"
    if highway in {"residential", "living_street", "unclassified", "service"}:
        return "mixed-use-streetfront", "inferred-from-local-road"
    return "streetfront-building", "inferred-from-road-and-footprint"


def style_for(kind: str, town: str, group: str, ordinal: int):
    if kind.startswith("industrial") or kind in {"warehouse", "factory"}:
        walls = ["#b9b8b1", "#c1bfb7", "#aaaead", "#c7c3b9"]
        roofs = ["#6f7679", "#777b7a", "#666d70"]
        return walls[ordinal % len(walls)], roofs[ordinal % len(roofs)], "flat", "低层厂房或库房占位，体量按街段估算"
    if group == "js" and kind in {"rural-mixed-use-house", "house", "detached", "residential", "mixed-use-streetfront"}:
        walls = ["#d2c3a5", "#c7b694", "#e0d3bc", "#bfae92", "#d7c9b2"]
        roofs = ["#995f4c", "#825848", "#9c725b", "#725d52"]
        return walls[ordinal % len(walls)], roofs[(ordinal * 3) % len(roofs)], "minnan", "闽南低层店屋/民居类型占位，造型为区域推断"
    if kind in {"house", "detached", "terrace", "rural-mixed-use-house"}:
        walls = ["#d5c7ab", "#c6b9a4", "#ded4c1", "#beb6aa"]
        roofs = ["#8e6254", "#777873", "#a16c57", "#6a6d6e"]
        roof_type = "pitched" if ordinal % 3 else "flat"
        return walls[ordinal % len(walls)], roofs[(ordinal + 1) % len(roofs)], roof_type, "沿街民居外观占位，材质与屋面为推断"
    walls = ["#d0c7b8", "#c4c7c5", "#d7d0c4", "#bdbcb5", "#d9cbb3"]
    roofs = ["#74787a", "#81807b", "#6e7274", "#8c6d5b"]
    return walls[ordinal % len(walls)], roofs[(ordinal * 2 + 1) % len(roofs)], "flat", "城市混合沿街立面占位，材质与屋面为推断"


def parse_levels(value: str):
    try:
        number = float(value.replace(",", ".").split(";")[0])
    except (ValueError, AttributeError):
        return None
    return number if 1 <= number <= 45 else None


def create_footprint_building(group, corridor_id, corridor_name, road_type, footprint, meta, distance):
    kind, kind_basis = choose_kind(meta, footprint["town"], road_type, footprint["w"], corridor_name)
    walls, roof, roof_type, style_note = style_for(kind, footprint["town"], group, int(hashlib.sha1(footprint["buildingId"].encode()).hexdigest()[:4], 16))
    exact_floors = parse_levels(meta.get("levels", ""))
    floors = exact_floors if exact_floors is not None else max(1, min(45, round((float(footprint["h"]) - 0.8) / 3.1)))
    floor_basis = "OSM building:levels" if exact_floors is not None else "estimated from OSM height or building use"
    return {
        "id": hash_id(f"{group}-r2-b-", footprint["buildingId"], 16),
        "x": footprint["x"], "z": footprint["z"], "w": footprint["w"], "d": footprint["d"],
        "yaw": footprint["yaw"], "h": footprint["h"], "floors": floors,
        "kind": kind, "wall": walls, "roof": roof, "roofType": roof_type,
        "bays": max(1, min(30, round(float(footprint["w"]) / 4.0))),
        "style": style_note, "basis": "footprint", "kindBasis": kind_basis,
        "styleBasis": "inferred", "floorBasis": floor_basis,
        "heightBasis": meta.get("heightSource", "unknown"), "sourceIds": [],
        "footprintId": footprint["buildingId"], "roadDistanceM": round(distance, 2),
    }


def group_routes(safe_rows, road_attrs, existing_by_town, model_by_town, model_tree_by_town,
                 water, dry_exclusion, shoreline_mask, unusable):
    """Create one corridor per source OSM road row so roadId traces its exact points."""
    routes = []
    for row in sorted(safe_rows, key=lambda item: (item["town"], item["roadId"])):
        town, name, road_id = row["town"], row.get("name", ""), row["roadId"]
        attr = road_attrs[road_id]
        line = corridor_line(row)
        width = round(float(row["width"]), 1)
        if line.length < 20.0:
            unusable.append({"town": town, "name": name, "reason": "short-fragment-under-20m", "lengthM": round(line.length, 2), "roadIds": [road_id]})
            continue
        if not water.is_empty and line.intersection(water).length > 0.25:
            unusable.append({"town": town, "name": name, "reason": "line-crosses-mapped-water", "overlapLengthM": round(line.intersection(water).length, 2), "roadIds": [road_id]})
            continue
        if any(line.intersection(poly).length > 0.25 for poly in existing_by_town[town]):
            unusable.append({"town": town, "name": name, "reason": "road-centerline-cuts-building-footprint", "roadIds": [road_id]})
            continue
        entry_data = dry_entry(line, dry_exclusion, model_by_town[town], model_tree_by_town[town], width)
        if not entry_data:
            unusable.append({"town": town, "name": name,
                             "reason": "no-dry-entry-clear-of-model-rectangles-after-live-shoreline-mask",
                             "shorelineMaskLengthM": round(float(line.intersection(shoreline_mask).length), 2),
                             "roadIds": [road_id]})
            continue
        entry, heading, station = entry_data
        points = [list(point) for point in row["points"]]
        route_identity = json.dumps([town, road_id, points], ensure_ascii=False, separators=(",", ":"))
        route_id = hash_id(f"{GROUPS_FOR_TOWN[town]}-r2-", route_identity, 14)
        routes.append({
            "id": route_id, "district": "丰泽区" if GROUPS_FOR_TOWN[town] == "fz" else "晋江市",
            "town": town, "name": name or f"未命名道路段 {route_id[-6:]}",
            "nameBasis": "OSM-name" if name else "OSM-road-with-no-name",
            "roadId": road_id, "roadIds": [road_id],
            "sourceWayIds": sorted(attr.get("sourceWayIds", [])), "points": points, "line": line,
            "width": width, "entry": entry, "heading": heading, "entryStationM": station,
            "runtimeShorelineMaskedLengthM": round(float(line.intersection(shoreline_mask).length), 2),
            "highway": attr.get("highway", ""), "surface": attr.get("surface", ""), "access": attr.get("access", ""),
            "bridge": False, "tunnel": "", "layer": "0",
            "summary": "可步行类OSM道路基线，坐标逐点对应单一源路ID。道路、水域和建筑入口已做本地几何筛查。没有精确匹配画面的路段，逐栋外观保持推断。",
            "sourceIds": [], "buildings": [],
        })
    return routes


def infer_building_type(group, town, route, nearby_meta):
    class_tags = Counter()
    for meta in nearby_meta:
        tags = meta.get("meaningTags", {})
        for key in ("industrial", "shop", "office", "amenity", "craft"):
            if tags.get(key):
                class_tags[key] += 1
        if tags.get("building") not in (None, "", "yes"):
            class_tags["building:" + tags["building"]] += 1
    industrial_hint = any(token in route["name"] for token in ("工业", "产业", "企业", "厂", "园"))
    if class_tags["industrial"] + class_tags["building:industrial"] + class_tags["building:warehouse"] > 0 or industrial_hint:
        return "industrial-or-warehouse-frontage", "inferred-from-nearby-osm-use-and-road"
    if group == "js":
        return "rural-mixed-use-house", "inferred-from-town-context-and-local-road"
    return "mixed-use-streetfront", "inferred-from-urban-local-road"


def inferred_layout(group, town, route, route_index, existing_building_rows, existing_model_polys,
                    runtime_roads, runtime_lot_tree, runtime_lot_boxes, largest_lot_radius,
                    runtime_tree_tree, water, parks,
                    town_geom, inserted_polys, runtime_existing_boxes):
    line = route["line"]
    length = line.length
    if length < 150:
        return [], []
    block_centers = [0.5]
    if length >= 520:
        block_centers = [0.30, 0.70]
    if length >= 1100:
        block_centers = [0.20, 0.50, 0.80]
    result = []
    accepted_polys = []
    route_width = float(route["width"])
    nearby_metadata = []
    # Nearby OSM objects inform broad land-use assumptions but never become visual evidence.
    for row in existing_building_rows:
        if row["poly"].distance(line) <= 100:
            nearby_metadata.append(row["meta"])
    kind, kind_basis = infer_building_type(group, town, route, nearby_metadata)
    industrial = kind.startswith("industrial")
    for cluster_index, fraction in enumerate(block_centers):
        if len(block_centers) == 1:
            units_per_side = 5
        else:
            units_per_side = 4
        widths = [6.4, 8.2, 7.1, 9.3, 5.8, 8.8, 6.9, 10.0, 7.6, 6.1, 9.0, 7.3]
        depths = [10.5, 8.8, 12.0, 9.5, 11.2, 13.0, 8.2, 10.0, 14.0, 9.2, 11.8, 8.6]
        base = min(max(22.0, length * fraction - units_per_side * 8.0), max(0.0, length - units_per_side * 16.0))
        for side in (-1, 1):
            cursor = base
            for unit_index in range(units_per_side):
                ordinal = int(hashlib.sha1(f"{town}|{route['id']}|{cluster_index}|{side}|{unit_index}".encode()).hexdigest()[:6], 16)
                w = widths[ordinal % len(widths)]
                d = depths[(ordinal // 7) % len(depths)] if industrial else depths[(ordinal // 5) % len(depths)]
                if industrial:
                    w = [9.5, 12.0, 14.5, 8.8, 16.0][ordinal % 5]
                    d = [15.0, 18.0, 21.0, 13.5, 17.0][(ordinal // 5) % 5]
                    floors = [1, 1, 2, 2, 3][(ordinal // 11) % 5]
                elif group == "js":
                    floors = [1, 2, 2, 3, 3][(ordinal // 13) % 5]
                else:
                    floors = [2, 3, 3, 4, 5, 2, 4][(ordinal // 17) % 7]
                h = round(floors * 3.1 + 0.8, 1)
                gap = [1.2, 1.8, 2.4, 1.0][ordinal % 4]
                station = cursor + w / 2
                if station < 8 or station > length - 8:
                    cursor += w + gap
                    continue
                centerline_point = line.interpolate(station)
                before = line.interpolate(max(0, station - 1.5))
                after = line.interpolate(min(length, station + 1.5))
                dx, dz = after.x - before.x, after.y - before.y
                tangent_length = math.hypot(dx, dz)
                if tangent_length < 0.01:
                    cursor += w + gap
                    continue
                dx, dz = dx / tangent_length, dz / tangent_length
                left = (-dz, dx)
                axis_yaw = -math.atan2(dz, dx)
                yaw = axis_yaw + (math.pi if side > 0 else 0)
                yaw = math.atan2(math.sin(yaw), math.cos(yaw))
                cursor += w + gap
                sidewalk = 2.4 if route_width <= 8 else 3.2
                base_offset = route_width / 2 + sidewalk + d / 2
                placement = None
                # Search outward on the same frontage side when mapped lots,
                # street trees, or the runtime's road-grid guard occupy the
                # first nominal sidewalk position.
                for outward in (0.0, 2.0, 4.0, 6.0, 9.0, 13.0, 18.0):
                    offset = base_offset + outward
                    center_x = centerline_point.x + left[0] * side * offset
                    center_z = centerline_point.y + left[1] * side * offset
                    poly = dimension_polygon(center_x, center_z, w, d, yaw)
                    box = (center_x, center_z, w, d, yaw)
                    if not town_geom.buffer(0.05).covers(poly):
                        continue
                    if not water.is_empty and poly.intersection(water).area > WATER_CONFLICT_M2:
                        continue
                    if not parks.is_empty and poly.intersection(parks).area > WATER_CONFLICT_M2:
                        continue
                    if any(poly.intersection(row["poly"]).area > 0.25 for row in existing_building_rows):
                        continue
                    if runtime_house_conflict(box, poly, runtime_lot_tree, runtime_lot_boxes, largest_lot_radius):
                        continue
                    if runtime_model_conflict(box, runtime_existing_boxes):
                        continue
                    if runtime_tree_conflict(center_x, center_z, w, d, runtime_tree_tree):
                        continue
                    if any(poly.intersection(other).area > 0.25 for other in existing_model_polys):
                        continue
                    if any(poly.intersection(other).area > 0.25 for other in inserted_polys + accepted_polys):
                        continue
                    if not runtime_road_clear(box, *runtime_roads):
                        continue
                    placement = (center_x, center_z, poly)
                    break
                if placement is None:
                    continue
                center_x, center_z, poly = placement
                walls, roof, roof_type, style_note = style_for(kind, town, group, ordinal)
                building_id = hash_id(f"{group}-r2-i-", f"{route['id']}|{cluster_index}|{side}|{unit_index}", 16)
                result.append({
                    "id": building_id, "x": round(center_x, 2), "z": round(center_z, 2),
                    "w": round(w, 1), "d": round(d, 1), "yaw": round(yaw, 6), "h": h,
                    "floors": floors, "kind": kind, "wall": walls, "roof": roof, "roofType": roof_type,
                    "bays": max(1, min(30, round(w / 3.7))),
                    "style": f"{style_note}。连续街段第{cluster_index+1}组，开间、层数、色材均为参数化推断，不代表实测单栋。",
                    "basis": "inferred", "kindBasis": kind_basis, "styleBasis": "inferred",
                    "floorBasis": "estimated from town, road class, and inferred frontage type",
                    "sourceIds": [], "blockIndex": cluster_index + 1, "side": side,
                    "roadDistanceM": round(poly.distance(line), 2), "footprintId": None,
                })
                accepted_polys.append(poly)
                runtime_existing_boxes.append(box)
    return result, accepted_polys


def localized_scene_building(group, route, scene, anchor, town_geom, existing_building_rows,
                             existing_model_polys, runtime_roads, runtime_lot_tree, runtime_lot_boxes,
                             largest_lot_radius, runtime_tree_tree,
                             water, parks, inserted_polys, runtime_existing_boxes):
    """Place one evidence-informed but explicitly inferred building in a named area.

    The anchor is a public place label or a coarse mapped village envelope.  The
    frame identifies a place or style, not this individual footprint.  Candidate
    positions stay close to the reference road and are rejected against mapped
    roads, footprints, water, town boundaries and the already accepted models.
    """
    line = route["line"]
    if line.length < 20:
        return None
    width = float(scene["w"])
    depth = float(scene["d"])
    projected = float(line.project(anchor))
    along = sorted({max(4.0, min(line.length - 4.0, projected + offset))
                    for offset in (-180.0, -120.0, -60.0, -35.0, -15.0, 0.0,
                                   15.0, 35.0, 60.0, 120.0, 180.0)})
    candidates = []
    for station in along:
        centerline_point = line.interpolate(station)
        before = line.interpolate(max(0.0, station - 2.0))
        after = line.interpolate(min(line.length, station + 2.0))
        dx, dz = after.x - before.x, after.y - before.y
        tangent_length = math.hypot(dx, dz)
        if tangent_length < 0.01:
            continue
        dx, dz = dx / tangent_length, dz / tangent_length
        left = (-dz, dx)
        axis_yaw = -math.atan2(dz, dx)
        for side in (-1, 1):
            base_offset = float(route["width"]) / 2 + 2.0 + depth / 2 + 1.5
            for outward in (0.0, 2.0, 4.0, 7.0, 10.0, 14.0, 20.0):
                offset = base_offset + outward
                x = centerline_point.x + left[0] * side * offset
                z = centerline_point.y + left[1] * side * offset
                yaw = axis_yaw + (math.pi if side > 0 else 0.0)
                yaw = math.atan2(math.sin(yaw), math.cos(yaw))
                poly = dimension_polygon(x, z, width, depth, yaw)
                candidates.append((poly.distance(anchor), station, side, x, z, yaw, poly))
    preferred_center = scene.get("preferredCenter")
    if (isinstance(preferred_center, (list, tuple)) and len(preferred_center) == 2
            and all(math.isfinite(float(value)) for value in preferred_center)):
        preferred_x, preferred_z = map(float, preferred_center)
        preferred_yaw = float(scene.get("preferredYaw", 0.0))
        preferred_poly = dimension_polygon(preferred_x, preferred_z, width, depth, preferred_yaw)
        # Review the previously field-validated coordinate first, then apply
        # the same town, water, footprint, building, tree and road guards.
        candidates.append((-1.0, projected, 0, preferred_x, preferred_z, preferred_yaw, preferred_poly))
    candidates.sort(key=lambda item: (item[0], item[1], item[2]))
    for _anchor_distance, station, side, x, z, yaw, poly in candidates:
        if not town_geom.buffer(0.05).covers(poly):
            continue
        if not water.is_empty and poly.intersection(water).area > WATER_CONFLICT_M2:
            continue
        if not parks.is_empty and poly.intersection(parks).area > WATER_CONFLICT_M2:
            continue
        if any(poly.intersection(item["poly"]).area > 0.25 for item in existing_building_rows):
            continue
        if runtime_house_conflict((x, z, width, depth, yaw), poly, runtime_lot_tree,
                                  runtime_lot_boxes, largest_lot_radius):
            continue
        if runtime_model_conflict((x, z, width, depth, yaw), runtime_existing_boxes):
            continue
        if runtime_tree_conflict(x, z, width, depth, runtime_tree_tree):
            continue
        if any(poly.intersection(other).area > 0.25 for other in existing_model_polys + inserted_polys):
            continue
        if not runtime_road_clear((x, z, width, depth, yaw), *runtime_roads):
            continue
        floors = int(scene["floors"])
        height = float(scene.get("h", round(floors * 3.1 + 0.8, 1)))
        building = {
            "id": hash_id(f"{group}-r2-e-", f"{route['roadId']}|{scene['key']}", 16),
            "x": round(x, 2), "z": round(z, 2), "w": round(width, 1), "d": round(depth, 1),
            "yaw": round(yaw, 6), "h": round(height, 1), "floors": floors,
            "kind": scene["kind"], "wall": scene["wall"], "roof": scene["roof"],
            "roofType": scene["roofType"], "bays": max(1, min(30, int(scene.get("bays", round(width / 4.0))))),
            "style": scene["style"], "basis": "inferred", "kindBasis": scene["kindBasis"],
            "styleBasis": "located-area evidence informs style; individual building position and geometry inferred",
            "floorBasis": scene["floorBasis"], "sourceIds": list(scene.get("sourceIds", [])),
            "footprintId": None, "locationBasis": scene["locationBasis"],
            "roadDistanceM": round(poly.distance(line), 2), "blockIndex": "evidence-area-sample", "side": side,
        }
        return building, poly
    return None


def main():
    parser = argparse.ArgumentParser(description="Rebuild fz/js playable corridors from local OSM geometry")
    parser.add_argument("--group", choices=tuple(GROUPS), help="write only this group's corridors and audit")
    args = parser.parse_args()
    roads = read_json(GEO / "streets.json")
    roads_by_id = {row["roadId"]: row for row in roads}
    road_attrs = {row["roadId"]: row for row in read_json(GEO / "street_attributes.json")}
    footprint_rows = read_json(GEO / "footprints.json")
    footprint_attrs = {row["buildingId"]: row for row in read_json(GEO / "footprint_attributes.json")}
    base = read_json(GEO / "base.json")
    boundary_by_name = {row["name"]: row for row in base.get("boundaries", [])}
    town_geoms = {}
    for spec in GROUPS.values():
        for town in spec["towns"]:
            row = boundary_by_name[town]
            town_geoms[town] = unary_union([Polygon(ring) for ring in row.get("rings", []) if len(ring) >= 4])
    water_features = list(base.get("water", []))
    legacy_path = GEO.parents[2] / "v0.2" / "public" / "region.json"
    legacy_data = read_json(legacy_path) if legacy_path.is_file() else {}
    if legacy_path.is_file():
        water_features.extend(legacy_data.get("water", []))
    runtime_road_grid = build_runtime_road_grid(list(legacy_data.get("roads", [])) + list(base.get("roads", [])))
    runtime_lots, runtime_trees, runtime_lot_tree, runtime_tree_tree, runtime_lot_boxes, largest_lot_radius = build_runtime_obstacle_trees(base, legacy_path)
    water_geoms = []
    for rings in water_features:
        if rings and len(rings[0]) >= 4:
            try:
                poly = Polygon(rings[0], rings[1:])
                if not poly.is_valid:
                    poly = poly.buffer(0)
                if not poly.is_empty:
                    water_geoms.append(poly)
            except Exception:
                continue
    water = unary_union(water_geoms) if water_geoms else Polygon()
    shoreline_mask = shoreline_water_bands(base.get("shorelines", []))
    dry_exclusion = unary_union([water, shoreline_mask]) if not shoreline_mask.is_empty else water

    park_features = list(base.get("parks", [])) + list(legacy_data.get("parks", []))
    park_geoms = []
    for rings in park_features:
        if rings and len(rings[0]) >= 4:
            try:
                poly = Polygon(rings[0], rings[1:])
                if not poly.is_valid:
                    poly = poly.buffer(0)
                if not poly.is_empty:
                    park_geoms.append(poly)
            except Exception:
                continue
    parks = unary_union(park_geoms) if park_geoms else Polygon()

    footprint_polys = {}
    footprint_rows_by_town = defaultdict(list)
    footprint_model_polys_by_town = defaultdict(list)
    for row in footprint_rows:
        meta = footprint_attrs[row["buildingId"]]
        poly = ring_polygon(row, meta)
        footprint_polys[row["buildingId"]] = poly
        model_poly = dimension_polygon(float(row["x"]), float(row["z"]), float(row["w"]), float(row["d"]), float(row["yaw"]))
        footprint_rows_by_town[row["town"]].append({"row": row, "meta": meta, "poly": poly, "modelPoly": model_poly})
        footprint_model_polys_by_town[row["town"]].append(model_poly)
    existing_by_town = {town: [item["poly"] for item in footprint_rows_by_town[town]] for town in town_geoms}
    existing_model_by_town = {town: footprint_model_polys_by_town[town] for town in town_geoms}
    existing_model_tree_by_town = {town: STRtree(polys) if polys else None for town, polys in existing_model_by_town.items()}
    footprint_overlap_conflicts = defaultdict(list)
    for town, entries in footprint_rows_by_town.items():
        polys = [entry["poly"] for entry in entries]
        if not polys:
            continue
        tree = STRtree(polys)
        for i, poly in enumerate(polys):
            for j_value in tree.query(poly):
                j = int(j_value)
                if j <= i:
                    continue
                overlap_area = float(poly.intersection(polys[j]).area)
                if overlap_area > 1.0:
                    left_id = entries[i]["row"]["buildingId"]
                    right_id = entries[j]["row"]["buildingId"]
                    footprint_overlap_conflicts[left_id].append({"otherFootprintId": right_id, "overlapM2": round(overlap_area, 2)})
                    footprint_overlap_conflicts[right_id].append({"otherFootprintId": left_id, "overlapM2": round(overlap_area, 2)})
    roads_by_town = defaultdict(list)
    for row in roads:
        item = dict(row)
        item["line"] = corridor_line(row)
        roads_by_town[row["town"]].append(item)
    all_evidence = evidence_rows()

    group_audits = {}
    selected_groups = [args.group] if args.group else list(GROUPS)
    for group in selected_groups:
        spec = GROUPS[group]
        target_towns = set(spec["towns"])
        group_source_model_polys = [poly for town in spec["towns"] for poly in existing_model_by_town[town]]
        group_source_model_tree = STRtree(group_source_model_polys) if group_source_model_polys else None
        group_model_by_town = {town: group_source_model_polys for town in spec["towns"]}
        group_model_tree_by_town = {town: group_source_model_tree for town in spec["towns"]}
        unusable = []
        safe_rows = []
        reason_counts = Counter()
        for row in roads:
            if row["town"] not in target_towns:
                continue
            attr = road_attrs[row["roadId"]]
            reasons = []
            highway = attr.get("highway", "")
            if highway not in WALK_HIGHWAYS and row["roadId"] not in TONGYUAN_ROADS:
                reasons.append("not-walk-corridor-road-class")
            if attr.get("bridge"):
                reasons.append("bridge-separated")
            if attr.get("tunnel") not in ("", "no", "0") or attr.get("layer", "0") not in ("", "0"):
                reasons.append("tunnel-or-nonzero-layer")
            if attr.get("access", "").lower() in DENIED_ACCESS or attr.get("foot", "").lower() in DENIED_ACCESS or attr.get("foot") == "no":
                reasons.append("restricted-or-no-pedestrian-access")
            if highway == "service" and attr.get("service", "") in DENIED_SERVICE:
                reasons.append("driveway-or-parking-service")
            if not 1.2 <= float(row["width"]) <= 20.0:
                reasons.append("out-of-range-width")
            line = corridor_line(row)
            if not water.is_empty and line.intersection(water).length > 0.25:
                reasons.append("crosses-mapped-water")
            if reasons:
                reason_counts.update(reasons)
                unusable.append({"roadId": row["roadId"], "town": row["town"], "name": row.get("name", ""), "reasons": reasons, "highway": highway, "bridge": bool(attr.get("bridge")), "width": row["width"]})
                continue
            safe_rows.append(row)
        routes = group_routes(
            safe_rows, road_attrs, existing_by_town, group_model_by_town,
            group_model_tree_by_town, water, dry_exclusion, shoreline_mask, unusable,
        )
        route_by_road_id = {route["roadId"]: route for route in routes}
        if group == "fz":
            for road_id in sorted(TONGYUAN_ROADS):
                route = route_by_road_id.get(road_id)
                if route:
                    route["summary"] = (
                        "通源街夜市的15秒与30秒广播帧明确指向本街。OSM源路是secondary主路，"
                        "落地位置和步行面按临街人行侧处理，车行中心线本身不宣称为人行道。"
                        "画面只支持街段级店面、灯箱、树荫和夜间摊点样式，未定位单栋门牌，所有新增门面均为推估。"
                    )
                    route["sceneEvidenceScope"] = "通源街夜市街段级影像；画面无唯一门牌，不能作为单栋实测"
                    route["pedestrianAccessBasis"] = "secondary road; sidewalk-side access is inferred and must pass the runtime collision probe"
        if group == "js":
            route_context = {
                "osm-road-js-5178c270a15616b0": {
                    "name": "东埔村内道路参考（无名源路）",
                    "scope": "东埔村OSM place标签作村级锚点。最近道路跨水而被排除，所用居民路约424米外；影像未给出街名或精确楼栋，模型只代表村域样式参考，村界和具体巷道仍未核。",
                },
                "osm-road-js-fe124fd1116799f9": {
                    "name": "龙西村校址附近无名主路（地址级推估）",
                    "scope": "龙西小学公开地址为龙西村中路北88号。OSM未映射校址或校园轮廓，该源路距龙西居住区范围中心约109米，只作校址范围参考。",
                },
                "osm-road-js-26a711a293f811b0": {
                    "name": "福林村附近无名生活路（村级推估）",
                    "scope": "福林村OSM place标签与影像标题支持村级定位；本地没有相应建筑轮廓，所选生活路离村名点约256米，巷道和单体均未核。",
                },
                "osm-road-js-c984f57dfca55922": {
                    "name": "白沙村西侧滨水路段（港区道路未核）",
                    "scope": "OSM白沙村标签西侧约716米处的干燥居民路，离本地水面约97米；更近的候选路与水面相交而排除。广播确认白沙二级渔港位于村西海域，但未确认此路就是渔港通道，未绘制码头或防波堤实体。",
                },
            }
            for road_id, context in route_context.items():
                route = route_by_road_id.get(road_id)
                if route:
                    route["name"] = context["name"]
                    route["sceneEvidenceScope"] = context["scope"]
                    route["summary"] = context["scope"] + " 源路几何仍逐点匹配OSM，具体建筑和场地边界按推估标注。"
        routes_by_town = defaultdict(list)
        for route in routes:
            if route["district"] != spec["district"]:
                continue
            routes_by_town[route["town"]].append(route)
        for town in spec["towns"]:
            if not routes_by_town[town]:
                raise RuntimeError(f"No dry walkable OSM corridor for {group}/{town}")

        # Attach real mapped footprints once, only where they are near a safe route and clear of road/water geometry.
        attached = defaultdict(list)
        unfit_buildings = []
        accepted_real_model_polys = []
        for town in spec["towns"]:
            town_routes = routes_by_town[town]
            for entry in footprint_rows_by_town[town]:
                row, meta, poly, model_poly = entry["row"], entry["meta"], entry["poly"], entry["modelPoly"]
                if row["buildingId"] in footprint_overlap_conflicts:
                    unfit_buildings.append({"footprintId": row["buildingId"], "town": town, "reason": "overlaps-another-mapped-footprint", "overlaps": footprint_overlap_conflicts[row["buildingId"]]})
                    continue
                center = Point(float(row["x"]), float(row["z"]))
                if not town_geoms[town].covers(center):
                    unfit_buildings.append({"footprintId": row["buildingId"], "town": town, "reason": "model-center-outside-assigned-town", "center": [round(float(row["x"]), 2), round(float(row["z"]), 2)]})
                    continue
                if float(row["w"]) > 100 or float(row["d"]) > 100 or float(row["h"]) > 120:
                    unfit_buildings.append({"footprintId": row["buildingId"], "town": town, "reason": "outside-world-model-dimension-limit", "w": row["w"], "d": row["d"], "h": row["h"]})
                    continue
                overlaps = [(other_id, rectangle_overlap_ratio(model_poly, other_poly)) for other_id, other_poly in accepted_real_model_polys]
                severe_overlaps = [(other_id, ratio) for other_id, ratio in overlaps if ratio > 0.35]
                if severe_overlaps:
                    unfit_buildings.append({"footprintId": row["buildingId"], "town": town, "reason": "rendered-building-rectangle-overlap-over-35-percent", "overlaps": [{"otherFootprintId": other_id, "smallerRectangleOverlapRatio": round(ratio, 4)} for other_id, ratio in severe_overlaps]})
                    continue
                water_area = float(poly.intersection(dry_exclusion).area) if not dry_exclusion.is_empty else 0.0
                if water_area > WATER_CONFLICT_M2:
                    unfit_buildings.append({"footprintId": row["buildingId"], "town": town, "reason": "footprint-overlaps-mapped-water", "overlapM2": round(water_area, 2)})
                    continue
                candidates = []
                for route in town_routes:
                    distance = float(poly.distance(route["line"]))
                    if distance <= MAX_ASSIGN_DISTANCE_M:
                        overlap = float(poly.intersection(route["line"].buffer(route["width"] / 2, cap_style="flat")).area)
                        if overlap <= ROAD_BUFFER_CONFLICT_M2:
                            candidates.append((distance, route["id"], route, overlap))
                if not candidates:
                    distances = [(float(poly.distance(route["line"])), route) for route in town_routes]
                    nearest_distance, nearest_route = min(distances, key=lambda item: (item[0], item[1]["id"]))
                    unfit_buildings.append({"footprintId": row["buildingId"], "town": town, "reason": "no-nearby-safe-walkable-corridor", "nearestRoadId": nearest_route["roadId"], "nearestDistanceM": round(nearest_distance, 2)})
                    continue
                distance, _route_id, route, overlap = min(candidates, key=lambda item: (item[0], item[1]))
                building = create_footprint_building(group, route["id"], route["name"], route["highway"], row, meta, distance)
                building["roadOverlapM2"] = round(overlap, 2)
                attached[route["id"]].append((building, poly))
                accepted_real_model_polys.append((row["buildingId"], model_poly))

        # Add sparse, clearly inferred frontage blocks to a few long local routes per town.
        inferred_counts = Counter()
        inferred_conflicts = Counter()
        inserted = []
        # Keep accepted boxes in the live engine's corrected collision frame.
        runtime_existing_boxes = []
        for route in routes:
            for building, _source_poly in attached.get(route["id"], []):
                runtime_existing_boxes.append((
                    float(building["x"]), float(building["z"]), float(building["w"]),
                    float(building["d"]), float(building["yaw"]),
                ))
        for town in spec["towns"]:
            candidates = [route for route in routes_by_town[town] if route["line"].length >= 150 and route["highway"] in WALK_HIGHWAYS]
            candidates = [route for route in candidates if route["roadId"] not in ROUTE_EVIDENCE_IDS]
            named = [route for route in candidates if route["nameBasis"] == "OSM-name" and route["highway"] in {"residential", "living_street", "unclassified", "tertiary", "service"}]
            named.sort(key=lambda route: (-route["line"].length, route["name"], route["roadId"]))
            selected = named[:6]
            if len(selected) < 6:
                unnamed = [route for route in candidates if route["nameBasis"] != "OSM-name" and route not in selected and route["highway"] in {"residential", "living_street", "unclassified", "tertiary"}]
                unnamed.sort(key=lambda route: (-route["line"].length, route["id"]))
                selected.extend(unnamed[:6-len(selected)])
            if group == "fz":
                selected.extend(route for route in routes_by_town[town] if route["roadId"] in TONGYUAN_ROADS and route not in selected)
            for route_index, route in enumerate(selected):
                if len(attached[route["id"]]) >= 6:
                    continue
                inferred, inferred_polys = inferred_layout(
                    group, town, route, route_index,
                    footprint_rows_by_town_by_poly(footprint_rows_by_town[town]),
                    group_source_model_polys, runtime_road_grid, runtime_lot_tree,
                    runtime_lot_boxes, largest_lot_radius, runtime_tree_tree,
                    dry_exclusion, parks, town_geoms[town], inserted, runtime_existing_boxes,
                )
                if group == "fz" and route["roadId"] in TONGYUAN_ROADS:
                    for building in inferred:
                        building["kind"] = "retail-shopfront"
                        building["floors"] = 2
                        building["h"] = 6.8
                        building["wall"] = "#c8c2b7"
                        building["roof"] = "#505658"
                        building["roofType"] = "flat"
                        building["floorBasis"] = "2-level massing is a conservative estimate; broadcast frames show first-floor storefronts but do not confirm full building height"
                        building["style"] = (
                            "通源街夜市街段级样式推估。首层玻璃展示柜或开放门面，深色横向门头配白色发光字，"
                            "临街经营界面和夜间摊点连续；上部层数、单栋边界与真实店牌均未定位。"
                        )
                        building["styleEvidenceScope"] = "15秒和30秒帧只支持通源街夜市的总体样式，不指认此模型对应某个门面"
                route["buildings"].extend(inferred)
                attached[route["id"]].extend((row, poly) for row, poly in zip(inferred, inferred_polys))
                inserted.extend(inferred_polys)
                inferred_counts[town] += len(inferred)
                if not inferred:
                    inferred_conflicts[town] += 1

        # Place a small number of scene-specific inferred models near their
        # supported village/address anchors. Exact OSM footprints do not exist
        # for these photographed objects, so each placement carries an explicit
        # location-basis note and remains basis=inferred.
        scene_placement_failures = []
        preferred_entry_anchors = defaultdict(list)
        local_scene_specs = []
        if group == "js":
            dongpu_anchor = world_point(118.5409092, 24.6241861)  # OSM node 9804344791
            longxi_area_anchor = world_point((118.5547976 + 118.5678009) / 2, (24.6146258 + 24.6273832) / 2)  # OSM residential way 622478611 envelope centre
            fulin_anchor = world_point(118.5925671, 24.6922115)  # OSM node 10826939320
            local_scene_specs = [
                {
                    "roadId": "osm-road-js-5178c270a15616b0", "anchor": dongpu_anchor,
                    "key": "dongpu-curved-glass-community-building", "w": 28.0, "d": 15.0, "floors": 3, "h": 10.1,
                    "kind": "community-cultural-service-building", "kindBasis": "broadcast frame describes a village public/cultural building; exact use is unconfirmed",
                    "wall": "#c7b39c", "roof": "#76716b", "roofType": "flat", "bays": 6,
                    "sourceIds": ["jn-yinglin-20250830-0160"],
                    "style": "村内公共/文化服务类体量推估。画面有浅棕色立面、弧形转角、竖向玻璃窗带和前方圆形展示牌；3层为保守场景估值，单体坐标和用途未核。",
                    "floorBasis": "frame estimates 3–4 visible levels; model uses 3 levels because roof and complete boundaries are cropped",
                    "locationBasis": "OSM东埔村 place节点作村级锚点。最近候选路跨水，采用约424米外的居民路作干燥位置参考；画面未说明楼名或道路，具体村界与楼栋位置未核。",
                },
                {
                    "roadId": "osm-road-js-5178c270a15616b0", "anchor": dongpu_anchor,
                    "key": "dongpu-red-roof-residence-sample", "w": 11.5, "d": 9.5, "floors": 2, "h": 7.0,
                    "kind": "rural-mixed-use-house", "kindBasis": "village-level aerial shows grouped low-rise red-tile roofs; individual homes are not located",
                    "wall": "#d3c2a8", "roof": "#9b5b45", "roofType": "minnan", "bays": 3,
                    "sourceIds": ["jn-yinglin-20250830-0120"],
                    "style": "东埔村航拍中的成组低层红瓦屋顶住宅类型样本。仅一处参数化示意，房屋边界、屋脊和单栋位置均为推估。与弧形文化楼分开摆放以保持两种画面样式同时可见，此相对位置不代表实地相邻。",
                    "floorBasis": "one-to-two floor village form is inferred from a distant group aerial; this model uses two floors",
                    "locationBasis": "按OSM东埔村place标签约424米外的无名居民路定位到宽泛村域范围；航拍没有精确道路、地块或房屋坐标。使用已通过实机验收的(-4197.74,32204.75)样式摆位与弧形文化楼分开，二者实际邻接关系未核。",
                    "preferredCenter": [-4197.74, 32204.75], "preferredYaw": 1.125859,
                },
                {
                    "roadId": "osm-road-js-fe124fd1116799f9", "anchor": longxi_area_anchor,
                    "key": "longxi-school-teaching-building", "w": 32.0, "d": 17.0, "floors": 5, "h": 16.8,
                    "kind": "school-teaching-building", "kindBasis": "school identity comes from official address and report; individual campus wing is inferred",
                    "wall": "#d5a7a8", "roof": "#8a3c3f", "roofType": "flat", "bays": 8,
                    "sourceIds": ["jn-yinglin-20250917-0080"],
                    "style": "龙西小学教学楼样式推估。画面可见浅粉/浅黄墙面、深红横向檐带、中央蓝色竖向窗带和连廊；5层沿用画面级近似，模型不代表已定位的某一栋教学楼。",
                    "floorBasis": "broadcast frame visually estimates about five levels; campus wing boundaries and roof are incomplete",
                    "locationBasis": "晋江市政府公开地址为龙西村中路北88号。OSM未标注校园或建筑轮廓，使用龙西居住区 way 622478611的范围中心及距其约109米的源路作地址级位置估计。",
                },
                {
                    "roadId": "osm-road-js-26a711a293f811b0", "anchor": fulin_anchor,
                    "key": "fulin-red-brick-diaspora-house-sample", "w": 13.0, "d": 10.0, "floors": 2, "h": 7.0,
                    "kind": "rural-mixed-use-house", "kindBasis": "Fulin Village broadcast shows a red-brick overseas-Chinese house; no house is individually geolocated",
                    "wall": "#9f4a3a", "roof": "#4f8b67", "roofType": "flat", "bays": 4,
                    "sourceIds": ["jn-longhu-20231124-0100"],
                    "style": "福林村红砖侨乡洋楼类型样本。只画两排窗对应的两层，屋顶为绿色釉面镂空女儿墙装饰，不把女儿墙计为第三个完整楼层。楼栋位置为村域推估。",
                    "floorBasis": "01:00 frame shows two rows of windows; decorative parapet is not counted as a full third floor",
                    "locationBasis": "OSM福林村place标签作村级锚点；最近适用居民路约256米且无OSM建筑轮廓，巷道和单栋都未核，位置为300米范围内的场景示意。",
                },
            ]
        for scene in local_scene_specs:
            route = route_by_road_id.get(scene["roadId"])
            if not route:
                scene_placement_failures.append({"scene": scene["key"], "reason": "reference OSM road did not pass water/access/footprint filters", "roadId": scene["roadId"]})
                continue
            placement = localized_scene_building(
                group, route, scene, scene["anchor"], town_geoms[route["town"]],
                footprint_rows_by_town[route["town"]], group_source_model_polys,
                runtime_road_grid, runtime_lot_tree, runtime_lot_boxes, largest_lot_radius,
                runtime_tree_tree, dry_exclusion, parks, inserted, runtime_existing_boxes,
            )
            if not placement:
                scene_placement_failures.append({"scene": scene["key"], "reason": "no collision-free model slot near the public village/address anchor", "roadId": scene["roadId"]})
                continue
            building, poly = placement
            attached[route["id"]].append((building, poly))
            inserted.append(poly)
            runtime_existing_boxes.append((
                float(building["x"]), float(building["z"]), float(building["w"]),
                float(building["d"]), float(building["yaw"]),
            ))
            preferred_entry_anchors[route["roadId"]].append((Point(building["x"], building["z"]), building["id"]))
            inferred_counts[route["town"]] += 1
        for route in routes:
            anchors = preferred_entry_anchors.get(route["roadId"], [])
            if anchors:
                route["_preferredEntryAnchor"] = Point(
                    sum(point.x for point, _building_id in anchors) / len(anchors),
                    sum(point.y for point, _building_id in anchors) / len(anchors),
                )
                route["entryFocusBuildingIds"] = [building_id for _point, building_id in anchors]
            if group == "fz" and route["roadId"] in TONGYUAN_ROADS:
                retail_rows = [building for building, _poly in attached.get(route["id"], [])
                               if building.get("kind") == "retail-shopfront"]
                if retail_rows:
                    target = min(retail_rows, key=lambda building: (
                        route["line"].distance(Point(building["x"], building["z"])), building["id"]))
                    route["_preferredEntryAnchor"] = Point(target["x"], target["z"])
                    route["entryFocusBuildingIds"] = [target["id"]]
                    route["entryTargetBasis"] = "nearest existing retail-shopfront attached to this exact Tongyuan source road"

        # Use the same OSM road IDs and one-owner-per-footprint policy in the group outputs.
        output_corridors = []
        duplicate_building_ids = []
        seen_buildings = set()
        evidence_by_street = defaultdict(list)
        for item in all_evidence:
            if item.get("kind") in {"frame", "preview"} and isinstance(item.get("street"), str):
                evidence_by_street[(item.get("town"), item["street"].strip())].append(item.get("id"))
        attached_footprints = set()
        inferred_model_by_town = defaultdict(list)
        for route in routes:
            for building, _source_poly in attached.get(route["id"], []):
                if building.get("basis") == "inferred":
                    inferred_model_by_town[route["town"]].append(dimension_polygon(building["x"], building["z"], building["w"], building["d"], building["yaw"]))
        group_inferred_model_polys = [poly for town in spec["towns"] for poly in inferred_model_by_town[town]]
        final_group_model_polys = group_source_model_polys + group_inferred_model_polys
        final_group_model_tree = STRtree(final_group_model_polys) if final_group_model_polys else None
        final_model_by_town = {town: final_group_model_polys for town in spec["towns"]}
        final_model_tree_by_town = {town: final_group_model_tree for town in spec["towns"]}
        blocked_entries = []
        tongyuan_entries = []
        for route in routes:
            is_tongyuan = group == "fz" and route["roadId"] in TONGYUAN_ROADS
            entry_data = dry_entry(
                route["line"], dry_exclusion, final_model_by_town[route["town"]],
                final_model_tree_by_town[route["town"]], route["width"],
                route.get("_preferredEntryAnchor"),
                side_offset=route["width"] / 2 + 0.9 if is_tongyuan and route.get("_preferredEntryAnchor") else 0.0,
                town_geom=town_geoms[route["town"]],
                avoid_points=tongyuan_entries if is_tongyuan else (),
            )
            if not entry_data and is_tongyuan:
                entry_data = dry_entry(
                    route["line"], dry_exclusion, final_model_by_town[route["town"]],
                    final_model_tree_by_town[route["town"]], route["width"],
                    route.get("_preferredEntryAnchor"), town_geom=town_geoms[route["town"]],
                )
            if not entry_data:
                blocked_entries.append({"roadId": route["roadId"], "town": route["town"], "reason": "no-entry-clear-of-final-rendered-rectangles"})
                continue
            route["entry"], route["heading"], route["entryStationM"] = entry_data
            if is_tongyuan and route.get("_preferredEntryAnchor") is not None:
                entry_point = Point(route["entry"])
                centerline_point = route["line"].interpolate(route["line"].project(entry_point))
                side_offset = float(entry_point.distance(centerline_point))
                target_distance = float(entry_point.distance(route["_preferredEntryAnchor"]))
                route["entrySideOffsetM"] = round(side_offset, 2)
                route["entryDistanceToTargetM"] = round(target_distance, 2)
                route["entryPlacementBasis"] = "nearest attached retail-shopfront; dry same-side offset when runtime-safe, otherwise nearest clear centerline sample"
                if side_offset > 2.0:
                    route["pedestrianAccessBasis"] = (
                        "Observation entry is offset to the same side as its attached shopfront by "
                        f"{side_offset:.1f} m. This is a locally checked viewing point and does not turn the secondary road centerline into a pedestrian street."
                    )
                else:
                    route["pedestrianAccessBasis"] = (
                        "No dry collision-free sidewalk-side offset passed local geometry checks. "
                        "Entry remains at a nearby clear road-centerline point aimed at its attached shopfront."
                    )
                if all(entry_point.distance(other) >= 8.0 for other in tongyuan_entries):
                    tongyuan_entries.append(entry_point)
            buildings = [row for row, _poly in attached.get(route["id"], [])]
            for building in buildings:
                if building.get("footprintId"):
                    if building["footprintId"] in attached_footprints:
                        duplicate_building_ids.append(building["footprintId"])
                        continue
                    attached_footprints.add(building["footprintId"])
                if building["id"] in seen_buildings:
                    duplicate_building_ids.append(building["id"])
                    continue
                seen_buildings.add(building["id"])
            evidence_ids = list(dict.fromkeys(
                evidence_by_street.get((route["town"], route["name"]), [])
                + ROUTE_EVIDENCE_IDS.get(route["roadId"], [])
            ))
            evidence_ids = [source_id for source_id in evidence_ids if source_id not in TOWN_CONTEXT_ONLY_EVIDENCE_IDS]
            corridor = {key: value for key, value in route.items() if key not in {"line", "_preferredEntryAnchor"}}
            corridor["sourceIds"] = evidence_ids[:]
            corridor["buildings"] = buildings
            ground_gap = CENTERLINE_GROUND_GAPS.get(route["id"])
            if ground_gap:
                ground_samples = int(ground_gap["groundSamples"])
                mask_samples = int(ground_gap["coastlineWaterMaskSamples"])
                corridor["pedestrianCoverage"] = (
                    "localized-entry-only" if ground_samples == 0
                    else f"localized-entry-plus-{ground_samples}-of-5-ground-samples"
                )
                corridor["centerlineProbe"] = {
                    "method": "cumulative polyline samples at 10%, 30%, 50%, 70%, and 90% of route length",
                    "groundSamples": ground_samples, "missingGroundSamples": 5 - ground_samples,
                    "coastlineWaterSideMaskSamples": mask_samples,
                    "wallBlockedSamples": 0, "entryGroundVerified": True,
                    "scope": "local dry entry is valid; centerline does not pass a full-route walkability check",
                }
                corridor["pedestrianAccessBasis"] = (
                    "OSM natural=coastline one-sided water mask covers most centerline QA samples. "
                    "The 260 m band is a coarse nearshore water visualization and the exact road-to-shore relation is unverified. "
                    "Keep water collision enabled, retain the source road, and count only the verified dry entry as accessible."
                )
                corridor["summary"] += (
                    f" 另按全线10/30/50/70/90%探测，只有{ground_samples}/5个样点有地面，"
                    f"{mask_samples}/5个点位于OSM natural=coastline水侧260米示意带。保留源路及已验证干燥入口，"
                    "只标局部可进，不把整段计为可步行；未放开水面碰撞。"
                )
            if not evidence_ids:
                if route["roadId"] == "osm-road-js-c984f57dfca55922":
                    corridor["summary"] += " 白沙港画面仅作镇街资料展示，不直接对应此路，路段外观保持推断。"
                else:
                    corridor["summary"] += " 没有精确匹配的街段画面证据，所有外观细节保持推断。"
            corridor["corridorLengthM"] = round(route["line"].length, 2)
            corridor["modelledBuildingCount"] = len(buildings)
            output_corridors.append(corridor)
        output_corridors.sort(key=lambda row: (row["town"], row["name"], row["id"]))

        group_building_ids = [building["id"] for corridor in output_corridors for building in corridor["buildings"]]
        group_footprint_ids = [building["footprintId"] for corridor in output_corridors for building in corridor["buildings"] if building.get("footprintId")]
        group_buildings = [building for corridor in output_corridors for building in corridor["buildings"]]
        maximum_rectangle_overlap, severe_rectangle_overlap_count = rectangle_overlap_summary(group_buildings)
        if len(group_building_ids) != len(set(group_building_ids)) or duplicate_building_ids:
            raise RuntimeError(f"Duplicate building assignment in group {group}")
        output_stats = []
        for town in spec["towns"]:
            town_corridors = [row for row in output_corridors if row["town"] == town]
            town_buildings = [building for row in town_corridors for building in row["buildings"]]
            output_stats.append({
                "town": town, "corridors": len(town_corridors), "walkableRoadKm": round(sum(row["corridorLengthM"] for row in town_corridors) / 1000, 2),
                "namedRealStreetCorridors": sum(row["nameBasis"] == "OSM-name" for row in town_corridors),
                "unnamedStreetCorridors": sum(row["nameBasis"] != "OSM-name" for row in town_corridors),
                "buildings": len(town_buildings), "realFootprints": sum(building["basis"] == "footprint" for building in town_buildings),
                "inferredBuildings": sum(building["basis"] == "inferred" for building in town_buildings),
                "corridorsWithBuilding": sum(bool(row["buildings"]) for row in town_corridors),
                "corridorsWithoutBuilding": sum(not row["buildings"] for row in town_corridors),
            })
        evidence_used = {source_id for row in output_corridors for source_id in row["sourceIds"]}
        town_level_context_evidence = sorted({
            row["id"] for row in all_evidence
            if row.get("id") in TOWN_CONTEXT_ONLY_EVIDENCE_IDS and row.get("town") in target_towns
        })
        unmatched_evidence = [row["id"] for row in all_evidence if row.get("id") and row["id"] not in evidence_used and row.get("town") in target_towns and row["id"] not in TOWN_CONTEXT_ONLY_EVIDENCE_IDS]
        dongpu_visual_pair = None
        if group == "js":
            dongpu_corridor = next((row for row in output_corridors if row["id"] == "js-r2-d482e044b93e98"), None)
            if dongpu_corridor:
                pair = {building["id"]: building for building in dongpu_corridor["buildings"]
                        if building["id"] in {"js-r2-e-0c18e90b0f112c28", "js-r2-e-12f518082f371ec7"}}
                arc = pair.get("js-r2-e-0c18e90b0f112c28")
                red = pair.get("js-r2-e-12f518082f371ec7")
                if arc and red:
                    arc_poly = dimension_polygon(arc["x"], arc["z"], arc["w"], arc["d"], arc["yaw"])
                    red_poly = dimension_polygon(red["x"], red["z"], red["w"], red["d"], red["yaw"])
                    dongpu_visual_pair = {
                        "corridorId": dongpu_corridor["id"],
                        "arcBuildingId": arc["id"], "arcCenter": [arc["x"], arc["z"]],
                        "redRoofBuildingId": red["id"], "redRoofCenter": [red["x"], red["z"]],
                        "redRoofYaw": red["yaw"],
                        "centerDistanceM": round(math.hypot(red["x"] - arc["x"], red["z"] - arc["z"]), 2),
                        "renderedRectangleOverlapM2": round(float(arc_poly.intersection(red_poly).area), 4),
                        "renderedRectangleClearanceM": round(float(arc_poly.distance(red_poly)), 2),
                        "placementNote": "Red-roof sample uses the previously field-validated separate position. This is a viewability choice and does not assert real-world adjacency.",
                    }
        audit = {
            "passedLocalGeometryChecks": True,
            "towns": output_stats,
            "roadFilterReasonCounts": dict(reason_counts),
            "unusableRoadCount": len(unusable) + len(blocked_entries), "unusableRoads": unusable + blocked_entries,
            "unfitFootprintCount": len(unfit_buildings), "unfitFootprints": unfit_buildings,
            "corridors": len(output_corridors), "buildings": len(group_building_ids),
            "realFootprintsAttached": len(group_footprint_ids), "inferredBuildings": sum(inferred_counts.values()),
            "inferredBlocksFailedToFindDryCollisionFreePlacement": dict(inferred_conflicts),
            "unmatchedTargetEvidenceIds": unmatched_evidence,
            "townLevelContextOnlyEvidenceIds": town_level_context_evidence,
            "allCorridorEntriesDry": all(dry_exclusion.is_empty or not dry_exclusion.covers(Point(row["entry"])) for row in output_corridors),
            "allEntriesClearOfRenderedBuildingRectangles": all(
                all(poly.distance(Point(row["entry"])) >= (0.8 if row.get("entrySideOffsetM", 0) > 2.0 else row["width"] / 2 + 1.25)
                    for poly in final_model_by_town[row["town"]])
                for row in output_corridors
            ),
            "maximumRenderedRectangleOverlapRatio": round(maximum_rectangle_overlap, 6),
            "renderedRectangleOverlapPairsOver35Percent": severe_rectangle_overlap_count,
            "buildingCentersInsideAssignedTown": all(town_geoms[row["town"]].covers(Point(building["x"], building["z"])) for row in output_corridors for building in row["buildings"]),
            "corridorGeometryMatchesSingleSourceRoad": all(row["points"] == roads_by_id[row["roadId"]]["points"] and row["town"] == roads_by_id[row["roadId"]]["town"] for row in output_corridors),
            "scenePlacementFailures": scene_placement_failures,
            "dongpuVisualPair": dongpu_visual_pair,
            "centerlineGroundGapCorridors": [row["id"] for row in output_corridors if row.get("centerlineProbe")],
            "tongyuanObservationEntries": [
                {"corridorId": row["id"], "roadId": row["roadId"],
                 "targetBuildingId": (row.get("entryFocusBuildingIds") or [None])[0],
                 "entrySideOffsetM": row.get("entrySideOffsetM", 0),
                 "entryDistanceToTargetM": row.get("entryDistanceToTargetM"),
                 "heading": row["heading"]}
                for row in output_corridors if row["roadId"] in TONGYUAN_ROADS
            ],
            "targetEvidenceRoadsPresent": {road_id: road_id in {row["roadId"] for row in output_corridors} for road_id in ROUTE_EVIDENCE_IDS if GROUPS_FOR_TOWN.get(roads_by_id.get(road_id, {}).get("town")) == group},
            "allReferencedEvidenceIdsExist": all(source_id in {item.get("id") for item in all_evidence} for row in output_corridors for source_id in row["sourceIds"] + [source_id for building in row["buildings"] for source_id in building.get("sourceIds", [])]),
            "sourceIdsUseStreetOrDocumentedAreaScope": True,
            "worldAuditCaveat": "Street-level frames are attached to named street rows; village- or address-level footage is attached only to the documented nearby road reference and marked as an estimated area. No broad frame is spread across an entire town. Untagged school/house/port objects remain inferred, and the white-sand harbor is left without an invented wharf geometry because its exact frontage is not located.",
        }
        if group == "js":
            white_sand = next((row for row in output_corridors if row["roadId"] == "osm-road-js-c984f57dfca55922"), None)
            fulin_corridor = next((row for row in output_corridors if row["roadId"] == "osm-road-js-26a711a293f811b0"), None)
            fulin_building = next((building for row in output_corridors for building in row["buildings"] if building["id"] == "js-r2-e-5aa03c6f391de373"), None)
            audit["correctedEvidenceScopes"] = {
                "whiteSandResidentialRoad": {
                    "corridorId": white_sand["id"] if white_sand else None,
                    "roadId": white_sand["roadId"] if white_sand else None,
                    "corridorSourceIds": white_sand["sourceIds"] if white_sand else [],
                    "harborFramesScope": "town-level context only",
                },
                "fulinStyleBuilding": {
                    "buildingId": fulin_building["id"] if fulin_building else None,
                    "buildingSourceIds": fulin_building.get("sourceIds", []) if fulin_building else [],
                    "parentCorridorSourceIds": fulin_corridor["sourceIds"] if fulin_corridor else [],
                },
            }
        write_json(EXPANSION / group / "corridors.json", output_corridors)
        write_json(OUT / f"playable_audit_{group}.json", audit)
        group_audits[group] = audit

    print(json.dumps({group: {"corridors": audit["corridors"], "buildings": audit["buildings"], "real": audit["realFootprintsAttached"], "inferred": audit["inferredBuildings"], "unusableRoads": audit["unusableRoadCount"], "unfitFootprints": audit["unfitFootprintCount"], "entriesDry": audit["allCorridorEntriesDry"]} for group, audit in group_audits.items()}, ensure_ascii=False), flush=True)


def footprint_rows_by_town_by_poly(entries):
    return [{"row": entry["row"], "meta": entry["meta"], "poly": entry["poly"]} for entry in entries]


GROUPS_FOR_TOWN = {town: group for group, spec in GROUPS.items() for town in spec["towns"]}


if __name__ == "__main__":
    main()
