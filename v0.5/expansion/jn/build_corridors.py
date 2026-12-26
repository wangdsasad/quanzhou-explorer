#!/usr/bin/env python3
"""Build JN street corridors from the committed v0.4 geo inventory.

The script reads geo files only. It does not fetch video or map data, and it
does not modify any other group's files. Video sourceIds stay empty until a
time-coded frame can be tied to the specific street or building.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from collections import defaultdict
from pathlib import Path
from statistics import median
from typing import Any

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree


ROOT = Path(__file__).resolve().parents[3]
OWN = Path(__file__).resolve().parent
GEO = ROOT / "v0.4" / "expansion" / "geo"
STREETS_PATH = GEO / "streets.json"
STREET_ATTRS_PATH = GEO / "street_attributes.json"
FOOTPRINTS_PATH = GEO / "footprints.json"
FOOTPRINT_ATTRS_PATH = GEO / "footprint_attributes.json"
GEO_BASE_PATH = GEO / "base.json"
LEGACY_REGION_PATH = ROOT / "v0.3" / "public" / "region.json"
PLACES_PATH = OWN / "places.json"
CORRIDORS_PATH = OWN / "corridors.json"
REPORT_PATH = OWN / "corridor_audit.json"
RENDER_AUDIT_SNAPSHOT_PATH = OWN / "render_audit_snapshot.json"
LANDING_EXCLUSIONS_PATH = OWN / "landing_exclusions.json"
BOUNDARY_EXCLUSIONS_PATH = OWN / "boundary_exclusions.json"
EVIDENCE_MATCH_AUDIT_PATH = OWN / "evidence_match_audit.json"

TOWNS = [
    ("qingyang", "青阳街道"),
    ("xiyuan", "西园街道"),
    ("luoshan", "罗山街道"),
    ("xintang", "新塘街道"),
    ("lingyuan", "灵源街道"),
    ("chidian", "池店镇"),
    ("xibin", "西滨镇"),
    ("zimao", "紫帽镇"),
]
TOWN_SLUG = {town: slug for slug, town in TOWNS}
LOCAL_CLASSES = {
    "residential", "service", "unclassified", "living_street",
    "footway", "path", "pedestrian", "tertiary",
}
CLASS_LABEL = {
    "residential": "住宅道路",
    "service": "服务道路",
    "unclassified": "未分类道路",
    "living_street": "生活街道",
    "footway": "步道",
    "path": "小径",
    "pedestrian": "步行街",
    "tertiary": "三级道路",
}
CLASS_RANK = {
    "living_street": 0,
    "residential": 1,
    "service": 2,
    "unclassified": 3,
    "footway": 4,
    "path": 5,
    "pedestrian": 5,
    "tertiary": 6,
}
FRAME_DISTANCE_M = 45.0
LONG_SEGMENT_M = 420.0
BASE_SEGMENT_M = 380.0
INFERRED_FRONTAGE_TARGET_ROADS = 2
INFERRED_FRONTAGE_MIN_BUILDINGS = 5


def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, value: Any) -> None:
    path.write_text(
        json.dumps(value, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def polyline_length(points: list[list[float]]) -> float:
    return sum(math.dist(points[i], points[i + 1]) for i in range(len(points) - 1))


def area_and_water() -> tuple[dict[str, Any], list[Any]]:
    """Load the same administrative and water geometry used by the QA audit."""
    base = read_json(GEO_BASE_PATH)
    areas = {
        row["name"]: unary_union([Polygon(ring).buffer(0) for ring in row.get("rings", [])])
        for row in base.get("boundaries", [])
        if row.get("name") in {town for _slug, town in TOWNS}
    }
    water_rows = list(base.get("water", []))
    if LEGACY_REGION_PATH.exists():
        water_rows.extend(read_json(LEGACY_REGION_PATH).get("water", []))
    water = []
    for rings in water_rows:
        if rings and len(rings[0]) >= 4:
            try:
                polygon = Polygon(rings[0], rings[1:]).buffer(0)
                if not polygon.is_empty:
                    water.append(polygon)
            except Exception:
                continue
    return areas, water


def shared_evidence() -> list[dict[str, Any]]:
    """Read shared public frame observations without copying them into JN."""
    rows: list[dict[str, Any]] = []
    target_towns = {town for _slug, town in TOWNS}
    for path in (ROOT / "v0.4" / "expansion" / "media" / "evidence.json",
                 ROOT / "v0.4" / "expansion" / "broadcast" / "evidence.json"):
        if path.exists():
            rows.extend(row for row in read_json(path) if isinstance(row, dict) and row.get("town") in target_towns)
    return rows


def boundary_overlap_ratio(footprint: dict[str, Any], area: Any) -> tuple[float, float]:
    polygon = Polygon(footprint.get("ring", [])).buffer(0)
    if polygon.is_empty or polygon.area <= 0:
        return 0.0, 0.0
    overlap = polygon.intersection(area).area
    return overlap, overlap / polygon.area


def building_box(building: dict[str, Any]) -> Any:
    c, s = math.cos(float(building["yaw"])), math.sin(float(building["yaw"]))
    x, z = float(building["x"]), float(building["z"])
    w, d = float(building["w"]), float(building["d"])
    return Polygon([
        (x - w / 2 * c - d / 2 * s, z + w / 2 * s - d / 2 * c),
        (x + w / 2 * c - d / 2 * s, z - w / 2 * s - d / 2 * c),
        (x + w / 2 * c + d / 2 * s, z - w / 2 * s + d / 2 * c),
        (x - w / 2 * c + d / 2 * s, z + w / 2 * s + d / 2 * c),
    ])


def runtime_boxes_overlap(left: dict[str, Any], right: dict[str, Any], pad: float = 0.08) -> bool:
    """Match the shared renderer's oriented-box building collision test."""
    dx = float(right["x"]) - float(left["x"])
    dz = float(right["z"]) - float(left["z"])
    # Legacy Area lots store Box.a directly. Corridor rows store Three.js yaw,
    # converted by county.ts to Box.a = -yaw before collision checks.
    left_angle = float(left.get("runtimeA", -float(left["yaw"])))
    right_angle = float(right.get("runtimeA", -float(right["yaw"])))
    for angle in (left_angle, right_angle):
        c, s = math.cos(angle), math.sin(angle)
        u, v = abs(dx * c + dz * s), abs(dz * c - dx * s)
        left_u = float(left["w"]) / 2 * abs(math.cos(left_angle - angle)) + float(left["d"]) / 2 * abs(math.sin(left_angle - angle))
        right_u = float(right["w"]) / 2 * abs(math.cos(right_angle - angle)) + float(right["d"]) / 2 * abs(math.sin(right_angle - angle))
        if u > left_u + right_u + pad:
            return False
        left_v = float(left["w"]) / 2 * abs(math.sin(left_angle - angle)) + float(left["d"]) / 2 * abs(math.cos(left_angle - angle))
        right_v = float(right["w"]) / 2 * abs(math.sin(right_angle - angle)) + float(right["d"]) / 2 * abs(math.cos(right_angle - angle))
        if v > left_v + right_v + pad:
            return False
    return True


def runtime_segment_hits_box(first: tuple[float, float], second: tuple[float, float], box: dict[str, Any], pad: float) -> bool:
    """Port county.ts segmentHitsBox so routed buildings survive its road test."""
    x, z = float(box["x"]), float(box["z"])
    width, depth = float(box["w"]), float(box["d"])
    yaw = float(box.get("runtimeA", -float(box["yaw"])))
    c, s = math.cos(yaw), math.sin(yaw)
    half_width, half_depth = width / 2 + pad, depth / 2 + pad

    def to_local(point: tuple[float, float]) -> tuple[float, float]:
        dx, dz = point[0] - x, point[1] - z
        return dx * c + dz * s, dz * c - dx * s

    p, q = to_local(first), to_local(second)
    inside = lambda value: abs(value[0]) <= half_width and abs(value[1]) <= half_depth
    if inside(p) or inside(q):
        return True

    def orient(a: tuple[float, float], b: tuple[float, float], point: tuple[float, float]) -> float:
        return (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0])

    def crosses(a: tuple[float, float], b: tuple[float, float], c0: tuple[float, float], d0: tuple[float, float]) -> bool:
        a1, a2 = orient(a, b, c0), orient(a, b, d0)
        b1, b2 = orient(c0, d0, a), orient(c0, d0, b)
        return a1 * a2 <= 0 and b1 * b2 <= 0

    edges = [((-half_width, -half_depth), (half_width, -half_depth)),
             ((half_width, -half_depth), (half_width, half_depth)),
             ((half_width, half_depth), (-half_width, half_depth)),
             ((-half_width, half_depth), (-half_width, -half_depth))]
    return any(crosses(p, q, edge_a, edge_b) for edge_a, edge_b in edges)


def runtime_road_index(road_rows: list[Any]) -> tuple[dict[tuple[int, int], list[int]], list[tuple[tuple[float, float], tuple[float, float], float]]]:
    """Index the same legacy plus incremental road rows loaded by county.ts."""
    grid: dict[tuple[int, int], list[int]] = defaultdict(list)
    segments: list[tuple[tuple[float, float], tuple[float, float], float]] = []
    for row in road_rows:
        if not isinstance(row, list) or len(row) < 4:
            continue
        width = float(row[0])
        points = row[3]
        if not isinstance(points, list):
            continue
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


def runtime_road_clear(box: dict[str, Any], grid: dict[tuple[int, int], list[int]], segments: list[tuple[tuple[float, float], tuple[float, float], float]]) -> bool:
    x, z, width, depth = float(box["x"]), float(box["z"]), float(box["w"]), float(box["d"])
    reach = math.hypot(width, depth) / 2 + 18.0
    seen: set[int] = set()
    for i in range(math.floor((x - reach) / 64.0), math.floor((x + reach) / 64.0) + 1):
        for j in range(math.floor((z - reach) / 64.0), math.floor((z + reach) / 64.0) + 1):
            seen.update(grid.get((i, j), []))
    return not any(runtime_segment_hits_box(a, b, box, road_width / 2 + 0.18) for index in seen for a, b, road_width in [segments[index]])


def local_heading(points: list[list[float]], distance: float) -> float:
    cumulative = cumulative_lengths(points)
    if not cumulative or cumulative[-1] <= 0:
        return route_heading(points)
    distance = max(0.0, min(cumulative[-1] - 1e-6, distance))
    for i in range(len(points) - 1):
        if cumulative[i + 1] < distance:
            continue
        dx = points[i + 1][0] - points[i][0]
        dz = points[i + 1][1] - points[i][1]
        if math.hypot(dx, dz) > 1e-6:
            return math.atan2(dx, dz)
    return route_heading(points)


def choose_safe_entry(
    corridor: dict[str, Any],
    area: Any,
    blockers: Any,
    used_entries: list[tuple[float, float]],
) -> tuple[list[float], float, float, float]:
    """Choose a dry, in-bound, non-building landing point on the actual road."""
    points = corridor["points"]
    line = LineString(points)
    length = float(line.length)
    if length < 1:
        raise ValueError(f"{corridor['id']} has no usable entry line")

    # Search from the middle toward the ends so coincident OSM junction endpoints
    # do not become duplicate player spawn points.
    step = max(10.0, min(25.0, length / 32.0))
    distances = [min(length - 1.0, max(1.0, d)) for d in range(int(step / 2), int(length), max(1, int(step)))]
    distances.extend([length * 0.5, min(length - 1.0, 10.0), max(1.0, length - 10.0)])
    distances = sorted(set(round(max(0.5, min(length - 0.5, d)), 3) for d in distances), key=lambda d: (abs(d - length * 0.5), d))
    max_side = min(1.8, max(0.0, float(corridor.get("width", 4.0)) * 0.32))
    candidates: list[tuple[float, float, float, float]] = []
    for along in distances:
        center = line.interpolate(along)
        heading = local_heading(points, along)
        # Heading is atan2(dx,dz), so this normal is a one-metre step to the
        # pedestrian's right-hand side in the local X/Z plane.
        nx, nz = math.cos(heading), -math.sin(heading)
        offsets = [0.0]
        side = 0.75
        while side <= max_side + 1e-6:
            offsets.extend([side, -side])
            side += 0.75
        for lateral in offsets:
            p = Point(center.x + nx * lateral, center.y + nz * lateral)
            if not area.covers(p) or blockers.intersects(p):
                continue
            separation = min((p.distance(Point(x, z)) for x, z in used_entries), default=1e9)
            candidates.append((separation, along, lateral, heading))

    if not candidates:
        raise ValueError(f"{corridor['id']} has no dry in-bound landing within the mapped road width")
    well_spaced = [candidate for candidate in candidates if candidate[0] >= 5.0]
    chosen = well_spaced[0] if well_spaced else max(candidates, key=lambda candidate: (candidate[0], -abs(candidate[1] - length * 0.5)))
    separation, along, lateral, heading = chosen
    center = line.interpolate(along)
    nx, nz = math.cos(heading), -math.sin(heading)
    point = [round(center.x + nx * lateral, 3), round(center.y + nz * lateral, 3)]
    if any(math.dist(point, old) < 0.2 for old in used_entries):
        raise ValueError(f"{corridor['id']} could not obtain a unique entry point")
    return point, round(heading, 6), round(along, 2), round(abs(lateral), 2)


def cumulative_lengths(points: list[list[float]]) -> list[float]:
    values = [0.0]
    for i in range(len(points) - 1):
        values.append(values[-1] + math.dist(points[i], points[i + 1]))
    return values


def project_to_polyline(
    x: float, z: float, points: list[list[float]], cumulative: list[float]
) -> tuple[float, float]:
    best_distance = float("inf")
    best_along = 0.0
    for i in range(len(points) - 1):
        ax, az = points[i]
        bx, bz = points[i + 1]
        dx, dz = bx - ax, bz - az
        squared = dx * dx + dz * dz
        t = 0.0 if squared == 0 else max(
            0.0, min(1.0, ((x - ax) * dx + (z - az) * dz) / squared)
        )
        qx, qz = ax + t * dx, az + t * dz
        distance = math.hypot(x - qx, z - qz)
        if distance < best_distance:
            segment_length = math.sqrt(squared)
            best_distance = distance
            best_along = cumulative[i] + t * segment_length
    return best_distance, best_along


def point_at(points: list[list[float]], cumulative: list[float], along: float) -> list[float]:
    total = cumulative[-1]
    along = max(0.0, min(total, along))
    for i in range(len(points) - 1):
        segment_length = cumulative[i + 1] - cumulative[i]
        if along <= cumulative[i + 1] or i == len(points) - 2:
            if segment_length == 0:
                return [float(points[i][0]), float(points[i][1])]
            t = (along - cumulative[i]) / segment_length
            return [
                float(points[i][0] + t * (points[i + 1][0] - points[i][0])),
                float(points[i][1] + t * (points[i + 1][1] - points[i][1])),
            ]
    return [float(points[-1][0]), float(points[-1][1])]


def slice_polyline(
    points: list[list[float]], cumulative: list[float], start: float, end: float
) -> list[list[float]]:
    start = max(0.0, min(cumulative[-1], start))
    end = max(start, min(cumulative[-1], end))
    sliced = [point_at(points, cumulative, start)]
    for index, along in enumerate(cumulative):
        if start + 1e-6 < along < end - 1e-6:
            point = [float(points[index][0]), float(points[index][1])]
            if math.dist(point, sliced[-1]) > 1e-6:
                sliced.append(point)
    endpoint = point_at(points, cumulative, end)
    if math.dist(endpoint, sliced[-1]) > 1e-6:
        sliced.append(endpoint)
    if len(sliced) == 1:
        sliced.append(sliced[0].copy())
    return sliced


def clipped_route(
    road: dict[str, Any], center: float, requested_length: float
) -> tuple[list[list[float]], float]:
    points = road["points"]
    cumulative = cumulative_lengths(points)
    total = cumulative[-1]
    if total <= requested_length:
        return [[float(x), float(z)] for x, z in points], total
    used = min(requested_length, total)
    start = max(0.0, min(total - used, center - used / 2))
    end = start + used
    return slice_polyline(points, cumulative, start, end), used


def route_midpoint(points: list[list[float]]) -> list[float]:
    lengths = cumulative_lengths(points)
    return point_at(points, lengths, lengths[-1] / 2)


def route_heading(points: list[list[float]]) -> float:
    for first, second in zip(points, points[1:]):
        dx, dz = second[0] - first[0], second[1] - first[1]
        if math.hypot(dx, dz) > 1e-6:
            return math.atan2(dx, dz)
    return 0.0


def parse_number(value: Any) -> float | None:
    if isinstance(value, (int, float)) and math.isfinite(float(value)):
        return float(value)
    if isinstance(value, str):
        match = re.search(r"\d+(?:\.\d+)?", value)
        if match:
            return float(match.group(0))
    return None


def point_segment_distance(point: list[float], first: list[float], second: list[float]) -> float:
    dx, dz = second[0] - first[0], second[1] - first[1]
    squared = dx * dx + dz * dz
    t = 0.0 if squared == 0 else max(
        0.0, min(1.0, ((point[0] - first[0]) * dx + (point[1] - first[1]) * dz) / squared)
    )
    return math.hypot(point[0] - first[0] - t * dx, point[1] - first[1] - t * dz)


def orientation(a: list[float], b: list[float], c: list[float]) -> float:
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def segments_intersect(a: list[float], b: list[float], c: list[float], d: list[float]) -> bool:
    o1, o2, o3, o4 = orientation(a, b, c), orientation(a, b, d), orientation(c, d, a), orientation(c, d, b)
    epsilon = 1e-8
    if ((o1 > epsilon and o2 < -epsilon) or (o1 < -epsilon and o2 > epsilon)) and ((o3 > epsilon and o4 < -epsilon) or (o3 < -epsilon and o4 > epsilon)):
        return True
    return (
        (abs(o1) <= epsilon and min(a[0], b[0]) - epsilon <= c[0] <= max(a[0], b[0]) + epsilon and min(a[1], b[1]) - epsilon <= c[1] <= max(a[1], b[1]) + epsilon)
        or (abs(o2) <= epsilon and min(a[0], b[0]) - epsilon <= d[0] <= max(a[0], b[0]) + epsilon and min(a[1], b[1]) - epsilon <= d[1] <= max(a[1], b[1]) + epsilon)
        or (abs(o3) <= epsilon and min(c[0], d[0]) - epsilon <= a[0] <= max(c[0], d[0]) + epsilon and min(c[1], d[1]) - epsilon <= a[1] <= max(c[1], d[1]) + epsilon)
        or (abs(o4) <= epsilon and min(c[0], d[0]) - epsilon <= b[0] <= max(c[0], d[0]) + epsilon and min(c[1], d[1]) - epsilon <= b[1] <= max(c[1], d[1]) + epsilon)
    )


def segment_distance(a: list[float], b: list[float], c: list[float], d: list[float]) -> float:
    if segments_intersect(a, b, c, d):
        return 0.0
    return min(
        point_segment_distance(a, c, d),
        point_segment_distance(b, c, d),
        point_segment_distance(c, a, b),
        point_segment_distance(d, a, b),
    )


def polygon_line_distance(ring: list[list[float]], line: list[list[float]]) -> float:
    if len(ring) < 3 or len(line) < 2:
        return float("inf")
    best = float("inf")
    for i in range(len(line) - 1):
        for j in range(len(ring) - 1):
            best = min(best, segment_distance(line[i], line[i + 1], ring[j], ring[j + 1]))
            if best <= 1e-7:
                return 0.0
    return best


def polyline_distance(first: list[list[float]], second: list[list[float]]) -> float:
    if len(first) < 2 or len(second) < 2:
        return float("inf")
    best = float("inf")
    for i in range(len(first) - 1):
        for j in range(len(second) - 1):
            best = min(best, segment_distance(first[i], first[i + 1], second[j], second[j + 1]))
            if best <= 1e-7:
                return 0.0
    return best


def footprint_building(footprint: dict[str, Any], attributes: dict[str, Any]) -> dict[str, Any]:
    building_kind = attributes.get("building") or "yes"
    height = float(footprint["h"])
    tagged_levels = parse_number(attributes.get("levels"))
    floors = int(round(tagged_levels)) if tagged_levels else max(1, int(round(height / 3.05)))
    floors = max(1, min(45, floors))
    width = float(footprint["w"])
    bays = max(1, min(20, int(round(width / 4.5))))
    industrial = building_kind in {"industrial", "warehouse", "manufacture"}
    wall = "#d4d6d4" if industrial else "#d7d3cb"
    roof = "#939a9b" if industrial else "#97938c"
    return {
        "id": "jn-r2-building-" + re.sub(r"[^a-zA-Z0-9-]", "-", footprint["buildingId"]),
        "x": float(footprint["x"]),
        "z": float(footprint["z"]),
        "w": width,
        "d": float(footprint["d"]),
        "yaw": float(footprint["yaw"]),
        "h": height,
        "floors": floors,
        "kind": str(building_kind),
        "wall": wall,
        "roof": roof,
        "roofType": "flat",
        "bays": bays,
        "style": (
            "唯一建筑轮廓来自 geo/footprints.json。楼层在 OSM levels 可用时按标签，"
            "否则按估算高度折算。开间数和灰色材质仅为可编辑占位，未由影像确认。"
        ),
        "basis": "footprint",
        "sourceIds": [],
        "footprintId": footprint["buildingId"],
        "osmObject": attributes.get("osmObject", footprint.get("source", "")),
        "heightSource": attributes.get("heightSource", "not recorded"),
        "levelsSource": "OSM levels tag" if tagged_levels else "derived from estimated/recorded height",
        "baysSource": "placeholder derived from footprint width, not observed",
        "facadeEvidence": "none",
        **({
            "footprintRing": footprint.get("ring", []),
            "footprintAreaM2": round(Polygon(footprint.get("ring", [])).buffer(0).area, 2),
            "orientedBoxAreaM2": round(width * float(footprint["d"]), 2),
            "footprintFillRatio": round(
                Polygon(footprint.get("ring", [])).buffer(0).area / max(width * float(footprint["d"]), 1.0), 4
            ),
            "collisionReview": "Concave OSM outline is much smaller than its oriented box. Keep the source ring and verify collisions against the outline before excluding the building.",
        } if footprint["buildingId"] == "osm-way-166256045-p01-jn" else {}),
    }


def ring_polygon(row: dict[str, Any]) -> Polygon:
    ring = row.get("ring", [])
    if not isinstance(ring, list) or len(ring) < 4:
        return Polygon()
    try:
        polygon = Polygon(ring).buffer(0)
    except Exception:
        return Polygon()
    return polygon if not polygon.is_empty else Polygon()


def footprint_class(row: dict[str, Any], attributes: dict[str, Any]) -> str:
    tags = attributes.get("meaningTags", {})
    return str(attributes.get("building") or tags.get("building") or "")


def frontage_style(town: str, road_class: str, industrial_context: bool, ordinal: int) -> dict[str, Any]:
    """Return modest, explicitly inferred geometry and palette values.

    These values are meant to read as a locally plausible street wall. They are
    not copied from a nearby place or presented as measurements of a real lot.
    """
    if industrial_context:
        width = [11.0, 13.5, 16.0, 10.5, 14.0][ordinal % 5]
        depth = [14.0, 16.5, 19.0, 13.5, 17.0][(ordinal // 2) % 5]
        floors = [1, 2, 2, 1, 3][(ordinal // 3) % 5]
        wall = ["#bfc2bf", "#c8c8c2", "#d0c9bd"][ordinal % 3]
        roof = ["#687176", "#777a78", "#666d70"][(ordinal // 2) % 3]
        kind, roof_type = "低层厂房或仓储建筑（推估）", "flat"
        description = "按相邻底图用途与本地道路类型推估的低层厂房或仓储体量"
    else:
        width = [6.4, 7.2, 8.1, 9.0, 6.8, 8.6, 7.6][ordinal % 7]
        depth = [8.8, 10.2, 9.5, 11.4, 8.2, 12.0, 10.8][(ordinal // 2) % 7]
        if town == "青阳街道":
            floors = [3, 4, 5, 3, 4, 6, 2][(ordinal // 3) % 7]
        elif town in {"罗山街道", "新塘街道", "池店镇"}:
            floors = [3, 4, 5, 2, 4, 3, 6][(ordinal // 4) % 7]
        else:
            floors = [2, 3, 4, 2, 3, 5, 3][(ordinal // 4) % 7]
        wall = ["#d8d4ca", "#c9d0ce", "#e0d9ca", "#c8c7c1", "#d1c8ba"][ordinal % 5]
        roof = ["#707878", "#78675b", "#686e70", "#8a6a55"][((ordinal * 3) // 5) % 4]
        kind = "沿街住宅与店面（推估）"
        roof_type = "pitched" if ordinal % 5 == 0 else "flat"
        description = "根据本路 highway 类别、片区道路网和底图建筑分布推估的社区沿街住宅/店面"
    height = round(floors * 3.1 + 0.7, 1)
    return {
        "w": round(width, 1), "d": round(depth, 1), "floors": floors,
        "h": height, "wall": wall, "roof": roof, "kind": kind,
        "roofType": roof_type, "description": description,
    }


def local_tangent(line: LineString, station: float) -> tuple[float, float] | None:
    step = min(2.0, max(0.5, line.length / 100.0))
    before = line.interpolate(max(0.0, station - step))
    after = line.interpolate(min(line.length, station + step))
    dx, dz = after.x - before.x, after.y - before.y
    length = math.hypot(dx, dz)
    if length < 1e-5:
        return None
    return dx / length, dz / length


def inferred_frontage_candidate_rows(
    output: list[dict[str, Any]],
    roads: list[dict[str, Any]],
    street_attrs: dict[str, dict[str, Any]],
    footprints: list[dict[str, Any]],
    footprint_attrs: dict[str, dict[str, Any]],
    areas: dict[str, Any],
    water_parts: list[Any],
) -> tuple[dict[str, Any], dict[str, list[Any]]]:
    """Add collision-screened, source-labelled-inferred frontage models.

    A residential OSM way is treated as settlement context. An unclassified,
    service, or tertiary road needs mapped building or local-road-network
    support. Candidate boxes are screened against mapped lots, exact footprints,
    water, parks, roads, trees, town boundaries, and already placed models.
    """
    base = read_json(GEO_BASE_PATH)
    legacy = read_json(LEGACY_REGION_PATH) if LEGACY_REGION_PATH.exists() else {}
    park_parts: list[Any] = []
    for rings in [*legacy.get("parks", []), *base.get("parks", [])]:
        if rings and len(rings[0]) >= 4:
            try:
                park = Polygon(rings[0], rings[1:]).buffer(0)
                if not park.is_empty:
                    park_parts.append(park)
            except Exception:
                continue
    water_geom = unary_union(water_parts) if water_parts else Polygon()
    park_geom = unary_union(park_parts) if park_parts else Polygon()
    runtime_grid, runtime_segments = runtime_road_index([*legacy.get("roads", []), *base.get("roads", [])])

    road_by_id = {row["roadId"]: row for row in roads}
    line_by_id = {row["roadId"]: LineString(row["points"]) for row in roads if len(row.get("points", [])) >= 2}
    all_roads_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for road in roads:
        if road.get("town") in TOWN_SLUG and road["roadId"] in line_by_id:
            all_roads_by_town[road["town"]].append(road)

    footprints_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    footprint_polys_by_town: dict[str, list[tuple[dict[str, Any], Polygon]]] = defaultdict(list)
    for footprint in footprints:
        town = footprint.get("town")
        if town not in TOWN_SLUG:
            continue
        poly = ring_polygon(footprint)
        if not poly.is_empty:
            footprints_by_town[town].append(footprint)
            footprint_polys_by_town[town].append((footprint, poly))

    legacy_boxes_by_town: dict[str, list[Polygon]] = defaultdict(list)
    legacy_models_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for lot in [*legacy.get("lots", []), *base.get("lots", [])]:
        if not isinstance(lot, list) or len(lot) < 5:
            continue
        x, z, width, depth, yaw = map(float, lot[:5])
        center = Point(x, z)
        for town, area in areas.items():
            if area.covers(center):
                row = {"x": x, "z": z, "w": width, "d": depth, "yaw": yaw, "runtimeA": yaw}
                legacy_boxes_by_town[town].append(building_box({**row, "yaw": -yaw}))
                legacy_models_by_town[town].append(row)
                break
    legacy_tree_by_town = {
        town: STRtree(legacy_boxes_by_town[town])
        for town in areas if legacy_boxes_by_town.get(town)
    }

    trees_by_town: dict[str, list[Point]] = defaultdict(list)
    for tree in [*legacy.get("trees", []), *base.get("trees", [])]:
        if not isinstance(tree, list) or len(tree) < 2:
            continue
        point = Point(float(tree[0]), float(tree[1]))
        for town, area in areas.items():
            if area.covers(point):
                trees_by_town[town].append(point)
                break
    tree_index_by_town = {
        town: STRtree(points)
        for town, points in trees_by_town.items() if points
    }

    exact_boxes_by_town: dict[str, list[Polygon]] = defaultdict(list)
    exact_models_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    exact_count_by_corridor: dict[str, int] = defaultdict(int)
    for corridor in output:
        town = corridor["town"]
        line = LineString(corridor["points"])
        for building in corridor.get("buildings", []):
            if building.get("basis") != "footprint":
                continue
            box = building_box(building)
            exact_boxes_by_town[town].append(box)
            # The corrected world renderer indexes street models using the same
            # Box.a = -Three.js yaw convention used by safeStreetBox.
            exact_models_by_town[town].append({**building, "runtimeA": -float(building["yaw"])})
            if box.distance(line) <= 28.0:
                exact_count_by_corridor[corridor["id"]] += 1

    # Runtime validates all groups' corridor models in one ordered scene. Keep
    # the other groups read-only and include their accepted/existing model boxes
    # in this group's inference collision screen, including shared edges.
    runtime_prior_models: list[dict[str, Any]] = [
        model for town_models in exact_models_by_town.values() for model in town_models
    ]
    for group in ("fz", "lc", "js"):
        sibling_path = ROOT / "v0.4" / "expansion" / group / "corridors.json"
        if not sibling_path.exists():
            continue
        for sibling_corridor in read_json(sibling_path):
            for sibling_building in sibling_corridor.get("buildings", []):
                if not all(key in sibling_building for key in ("x", "z", "w", "d", "yaw")):
                    continue
                runtime_prior_models.append({**sibling_building, "runtimeA": -float(sibling_building["yaw"])})

    all_exact_ring_polys = {
        town: [poly for _fp, poly in footprint_polys_by_town.get(town, [])]
        for town in areas
    }
    placed_boxes_by_town: dict[str, list[Polygon]] = defaultdict(list)
    placed_models_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    selected_midpoints: dict[str, list[Point]] = defaultdict(list)
    used_ids = {building["id"] for corridor in output for building in corridor.get("buildings", [])}
    report: dict[str, Any] = {
        "rule": "Only OSM residential/living_street corridors or roads with mapped building/local-road support are eligible. Every added row is basis=inferred with empty sourceIds and footprintId=null. No single-building evidence is claimed.",
        "targetQualifyingRoadsPerTown": INFERRED_FRONTAGE_TARGET_ROADS,
        "minimumBuildingsPerQualifyingRoad": INFERRED_FRONTAGE_MIN_BUILDINGS,
        "candidateRoads": 0,
        "inferredBuildings": 0,
        "qualifyingRoads": 0,
        "byTown": {},
        "roads": [],
    }
    places_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for place in read_json(PLACES_PATH):
        if place.get("town") in TOWN_SLUG:
            places_by_town[place["town"]].append(place)

    def overlaps_place(box: dict[str, Any], place: dict[str, Any]) -> bool:
        yaw = float(place.get("yaw", 0.0))
        place_x = float(place.get("x", (float(place["lon"]) - 118.5865803) * 101020.0))
        place_z = float(place.get("z", (24.9153194 - float(place["lat"])) * 110770.0))
        dx, dz = float(box["x"]) - place_x, float(box["z"]) - place_z
        c, s = math.cos(yaw), math.sin(yaw)
        u, v = dx * c - dz * s, dx * s + dz * c
        angle = float(box["yaw"]) - yaw
        ca, sa = math.cos(angle), math.sin(angle)
        lu, lv = u * ca + v * sa, -u * sa + v * ca
        edge_x = max(0.0, abs(lu) - float(box["w"]) / 2.0)
        edge_z = max(0.0, abs(lv) - float(box["d"]) / 2.0)
        exclusion = max(2.5, float(place.get("radius", 0.0)) * 0.72)
        return edge_x * edge_x + edge_z * edge_z <= exclusion * exclusion

    def road_context(corridor: dict[str, Any]) -> dict[str, Any]:
        line = LineString(corridor["points"])
        town = corridor["town"]
        attr = street_attrs.get(corridor["roadId"], {})
        highway = str(attr.get("highway", corridor.get("highway", "")))
        nearby_footprints = [
            (fp, poly.distance(line))
            for fp, poly in footprint_polys_by_town.get(town, [])
            if poly.distance(line) <= 120.0
        ]
        local_classes = {"residential", "living_street", "unclassified", "service", "tertiary"}
        nearby_local = []
        for other in all_roads_by_town.get(town, []):
            if other["roadId"] == corridor["roadId"]:
                continue
            other_attr = street_attrs.get(other["roadId"], {})
            if str(other_attr.get("highway", "")) not in local_classes:
                continue
            other_line = line_by_id[other["roadId"]]
            gap = other_line.distance(line)
            if gap <= 85.0 and other_line.length >= 35.0:
                nearby_local.append((other, gap))
        class_rank = {"living_street": 6, "residential": 5, "unclassified": 3, "service": 2, "tertiary": 1}
        support_count = len(nearby_footprints)
        network_count = len(nearby_local)
        if highway in {"residential", "living_street"}:
            eligible = network_count >= 1 or support_count >= 1
        elif highway == "unclassified":
            eligible = support_count >= 2 or network_count >= 3
        elif highway == "service":
            eligible = support_count >= 2 and network_count >= 2
        elif highway == "tertiary":
            eligible = support_count >= 3 and network_count >= 2
        else:
            eligible = False
        score = class_rank.get(highway, 0) * 100 + min(support_count, 8) * 10 + min(network_count, 8) * 3
        if corridor.get("osmRoadNameStatus") == "named":
            score += 4
        return {
            "line": line, "highway": highway, "eligible": eligible,
            "nearbyFootprintCount120m": support_count,
            "nearestFootprintDistanceM": round(min((distance for _fp, distance in nearby_footprints), default=math.inf), 2) if nearby_footprints else None,
            "nearbyLocalRoadCount85m": network_count,
            "nearbyFootprints": nearby_footprints,
            "score": score,
        }

    def candidate_cluster(corridor: dict[str, Any], context: dict[str, Any], need: int, seed: str) -> tuple[list[dict[str, Any]], list[Polygon], dict[str, Any]] | None:
        town = corridor["town"]
        line: LineString = context["line"]
        if line.length < 100.0 or need <= 0:
            return None
        local_near = context["nearbyFootprints"]
        industrial = any(
            footprint_class(fp, footprint_attrs.get(fp["buildingId"], {})).lower() in {"industrial", "warehouse", "factory", "manufacture"}
            for fp, distance in local_near if distance <= 100.0
        )
        width_cycle = [6.4, 7.2, 8.1, 9.0, 6.8, 8.6, 7.6, 7.1]
        gap_cycle = [0.65, 0.8, 0.55, 0.95, 0.7]
        attempts = []
        for fraction in (0.5, 0.34, 0.66, 0.22, 0.78):
            for side in (-1, 1):
                for outward in (0.0, 2.0, 5.0, 9.0, 14.0):
                    attempts.append((fraction, side, outward))
        # Stable variation avoids identical blocks while preserving reproducibility.
        offset_seed = int(hashlib.sha1(seed.encode("utf-8")).hexdigest()[:8], 16)
        for attempt_index, (fraction, side, outward) in enumerate(attempts):
            styles = [
                frontage_style(town, context["highway"], industrial, (offset_seed + attempt_index * 7 + i) % 97)
                for i in range(need)
            ]
            if industrial:
                styles = [frontage_style(town, context["highway"], True, (offset_seed + attempt_index * 7 + i) % 97) for i in range(need)]
            else:
                # Keep a compact shopfront rhythm along village and residential streets.
                for i, style in enumerate(styles):
                    style["w"] = width_cycle[(offset_seed + attempt_index + i) % len(width_cycle)]
                    style["d"] = [8.4, 9.7, 10.8, 9.1, 11.5][(offset_seed // 5 + i) % 5]
            gaps = [gap_cycle[(offset_seed + attempt_index + i) % len(gap_cycle)] for i in range(max(0, need - 1))]
            total = sum(style["w"] for style in styles) + sum(gaps)
            if total + 12.0 > line.length:
                continue
            center_station = line.length * fraction
            start = center_station - total / 2.0
            if start < 4.0 or start + total > line.length - 4.0:
                continue
            proposals: list[dict[str, Any]] = []
            polygons: list[Polygon] = []
            station = start
            blocked = False
            for unit_index, style in enumerate(styles):
                station += style["w"] / 2.0
                tangent = local_tangent(line, station)
                if tangent is None:
                    blocked = True
                    break
                dx, dz = tangent
                left = (-dz, dx)
                road_width = min(20.0, max(2.0, float(corridor.get("width", 5.0))))
                clearance_from_road_edge = 1.55
                offset = road_width / 2.0 + style["d"] / 2.0 + clearance_from_road_edge + outward
                center = line.interpolate(station)
                x = center.x + left[0] * side * offset
                z = center.y + left[1] * side * offset
                yaw = -math.atan2(dz, dx) + (math.pi if side > 0 else 0.0)
                yaw = math.atan2(math.sin(yaw), math.cos(yaw))
                polygon = building_box({"x": x, "z": z, "w": style["w"], "d": style["d"], "yaw": yaw})
                proposed = {"x": x, "z": z, "w": style["w"], "d": style["d"], "yaw": yaw,
                            "runtimeA": -yaw}
                area = areas.get(town)
                if not area or not area.covers(polygon):
                    blocked = True
                    break
                if not water_geom.is_empty and polygon.intersection(water_geom).area > 0.1:
                    blocked = True
                    break
                if not park_geom.is_empty and polygon.intersection(park_geom).area > 0.1:
                    blocked = True
                    break
                lot_tree = legacy_tree_by_town.get(town)
                lot_blocked = False
                if lot_tree is not None:
                    padded = polygon.buffer(0.091, join_style="mitre")
                    lot_blocked = any(runtime_boxes_overlap(proposed, legacy_models_by_town[town][int(index)], 0.09) for index in lot_tree.query(padded))
                if lot_blocked:
                    blocked = True
                    break
                if any(polygon.intersection(obstacle).area > 0.2 for obstacle in all_exact_ring_polys.get(town, [])):
                    blocked = True
                    break
                if any(runtime_boxes_overlap(proposed, obstacle, 0.09) for obstacle in runtime_prior_models):
                    blocked = True
                    break
                if any(runtime_boxes_overlap(proposed, {**obstacle, "runtimeA": -float(obstacle["yaw"])}, 0.09)
                       for town_models in placed_models_by_town.values() for obstacle in town_models):
                    blocked = True
                    break
                if any(runtime_boxes_overlap(proposed, {**prior, "runtimeA": -float(prior["yaw"])}, 0.09)
                       for prior in proposals):
                    blocked = True
                    break
                if any(polygon.intersection(other).area > 0.2 for other in polygons):
                    blocked = True
                    break
                # The complete street inventory is checked, including routes not exported as corridors.
                if not runtime_road_clear(proposed, runtime_grid, runtime_segments):
                    blocked = True
                    break
                if any(overlaps_place(proposed, place) for place in places_by_town.get(town, [])):
                    blocked = True
                    break
                tree_tree = tree_index_by_town.get(town)
                if tree_tree is not None and len(tree_tree.query(polygon.buffer(2.31, join_style="mitre"))):
                    blocked = True
                    break
                ident = "jn-r2-inferred-" + hashlib.sha1(
                    f"{corridor['roadId']}|{side}|{fraction:.2f}|{unit_index}".encode("utf-8")
                ).hexdigest()[:16]
                if ident in used_ids:
                    blocked = True
                    break
                nearest = min((poly.distance(polygon) for _fp, poly in footprint_polys_by_town.get(town, [])), default=math.inf)
                support_text = (
                    f"依据 OSM highway={context['highway']} 道路类别，距该路 85 m 内有 {context['nearbyLocalRoadCount85m']} 条本地道路，"
                    f"120 m 内有 {context['nearbyFootprintCount120m']} 个独立映射建筑轮廓。"
                    if context["nearbyFootprintCount120m"] else
                    f"依据 OSM highway={context['highway']} 居住道路标记及 85 m 内 {context['nearbyLocalRoadCount85m']} 条相邻本地道路。"
                    "没有可对应的建筑轮廓或实拍单栋，故仅在连续街道场景内给出参数化推估。"
                )
                proposal = {
                    "id": ident, "x": round(x, 2), "z": round(z, 2),
                    "w": style["w"], "d": style["d"], "yaw": round(yaw, 6), "h": style["h"],
                    "floors": style["floors"], "kind": style["kind"], "wall": style["wall"],
                    "roof": style["roof"], "roofType": style["roofType"],
                    "bays": max(1, min(8, round(style["w"] / 3.4))),
                    "style": f"{style['description']}；沿同一路段连续排布，墙色、层数、开间、进深和屋面均为示意估算。",
                    "basis": "inferred", "styleBasis": "inferred", "sourceIds": [], "footprintId": None,
                    "inferenceBasis": support_text,
                    "locationBasis": "按真实 OSM 道路折线偏置到路侧可放置区域；该位置不是已定位的真实单栋。",
                    "visualEvidenceScope": "未挂接片区或单栋时码；此模型只表示该路段周边可读的推估街墙。",
                    "footprintStatus": "推估占位，不对应 OSM buildingId",
                    "roadDistanceM": round(polygon.distance(line), 2),
                    "runtimeRoadClearanceSearchM": round(outward, 2),
                    "nearestMappedFootprintM": None if math.isinf(nearest) else round(nearest, 2),
                    "nearbyFootprintCount120m": context["nearbyFootprintCount120m"],
                    "nearbyLocalRoadCount85m": context["nearbyLocalRoadCount85m"],
                    "frontageClusterId": "jn-r2-frontage-" + hashlib.sha1(f"{corridor['roadId']}|{side}|{fraction:.2f}".encode("utf-8")).hexdigest()[:12],
                    "frontageOrder": unit_index + 1, "roadSide": "left" if side < 0 else "right",
                }
                proposals.append(proposal)
                polygons.append(polygon)
                station += style["w"] / 2.0 + (gaps[unit_index] if unit_index < len(gaps) else 0.0)
            if not blocked and len(proposals) == need:
                return proposals, polygons, {
                    "fraction": fraction, "side": side, "industrialContext": industrial,
                    "nearbyFootprintCount120m": context["nearbyFootprintCount120m"],
                    "nearbyLocalRoadCount85m": context["nearbyLocalRoadCount85m"],
                }
        return None

    for slug, town in TOWNS:
        town_corridors = [row for row in output if row["town"] == town]
        candidates: list[tuple[int, dict[str, Any], dict[str, Any]]] = []
        for corridor in town_corridors:
            if polyline_length(corridor["points"]) < 100.0:
                continue
            context = road_context(corridor)
            if context["eligible"]:
                candidates.append((int(context["score"]), corridor, context))
        # world/streets.ts sorts all corridor IDs lexically before county.ts
        # inserts their models. Process inferred corridors in that same order so
        # the generator's placed-model collision screen predicts runtime order.
        candidates.sort(key=lambda item: item[1]["id"])
        report["candidateRoads"] += len(candidates)
        town_qualifying: list[str] = []
        town_rows: list[dict[str, Any]] = []
        chosen_road_ids: set[str] = set()
        chosen_midpoints: list[Point] = []

        # Existing close footprints can already satisfy a frontage count. Otherwise
        # append only enough inferred pieces to make a readable continuous block.
        for score, corridor, context in candidates:
            if corridor["roadId"] in chosen_road_ids:
                continue
            line: LineString = context["line"]
            midpoint = line.interpolate(line.length / 2.0)
            if any(midpoint.distance(other) < 65.0 for other in chosen_midpoints):
                continue
            exact_near = exact_count_by_corridor[corridor["id"]]
            need = max(0, INFERRED_FRONTAGE_MIN_BUILDINGS - exact_near)
            placement = candidate_cluster(corridor, context, need, corridor["roadId"]) if need else ([], [], {"existingNearRoadFootprints": exact_near})
            if placement is None:
                town_rows.append({
                    "corridorId": corridor["id"], "roadId": corridor["roadId"], "name": corridor["name"],
                    "highway": context["highway"], "lengthM": round(line.length, 2), "score": score,
                    "existingNearRoadFootprints": exact_near, "placedInferred": 0,
                    "status": "placement rejected by land/road/park/water/building/tree/boundary collision screen",
                    "nearbyFootprintCount120m": context["nearbyFootprintCount120m"],
                    "nearbyLocalRoadCount85m": context["nearbyLocalRoadCount85m"],
                })
                continue
            buildings, polygons, placement_meta = placement
            corridor["buildings"].extend(buildings)
            corridor["buildings"].sort(key=lambda row: row["id"])
            for building in buildings:
                used_ids.add(building["id"])
            placed_boxes_by_town[town].extend(polygons)
            placed_models_by_town[town].extend(buildings)
            total = exact_near + len(buildings)
            row_info = {
                "corridorId": corridor["id"], "roadId": corridor["roadId"], "name": corridor["name"],
                "highway": context["highway"], "lengthM": round(line.length, 2), "score": score,
                "existingNearRoadFootprints": exact_near, "placedInferred": len(buildings),
                "nearbyFootprintCount120m": context["nearbyFootprintCount120m"],
                "nearbyLocalRoadCount85m": context["nearbyLocalRoadCount85m"],
                "placement": placement_meta,
                "totalNearRoadModels": total,
                "status": "qualifies" if total >= INFERRED_FRONTAGE_MIN_BUILDINGS else "below minimum",
            }
            town_rows.append(row_info)
            if total >= INFERRED_FRONTAGE_MIN_BUILDINGS:
                town_qualifying.append(corridor["id"])
                chosen_road_ids.add(corridor["roadId"])
                chosen_midpoints.append(midpoint)
            report["inferredBuildings"] += len(buildings)
            # Keep searching after the first two so the output covers additional
            # distinct, well-supported local streets when collision checks allow.
            if len(town_qualifying) >= INFERRED_FRONTAGE_TARGET_ROADS + 1:
                break

        report["qualifyingRoads"] += len(town_qualifying)
        report["byTown"][town] = {
            "qualifyingRoads": len(town_qualifying), "corridorIds": town_qualifying,
            "inferredBuildings": sum(row["placedInferred"] for row in town_rows),
            "reviewedCandidates": len(town_rows),
        }
        report["roads"].extend(town_rows)
    return report, placed_boxes_by_town


def corridor_record(
    slug: str,
    town: str,
    index: int,
    road: dict[str, Any],
    road_attr: dict[str, Any],
    points: list[list[float]],
    buildings: list[dict[str, Any]],
    route_kind: str,
) -> dict[str, Any]:
    road_id = road["roadId"]
    highway = road_attr.get("highway", "unknown")
    real_name = road.get("name", "")
    if real_name == "无":
        real_name = ""
    readable_name = real_name or f"未命名{CLASS_LABEL.get(highway, '道路')}段·{road_id[-8:]}"
    route_length = polyline_length(points)
    named_status = "OSM 记录的路名" if real_name else "仅为可读索引名，不是当地道路名称"
    return {
        "id": f"jn-r2-{slug}-{index:03d}",
        "district": "晋江市",
        "town": town,
        "name": readable_name,
        "roadId": road_id,
        "points": [[round(float(x), 3), round(float(z), 3)] for x, z in points],
        "width": round(max(1.2, min(60.0, float(road.get("width", 6.0)))), 2),
        "entry": [round(points[0][0], 3), round(points[0][1], 3)],
        "heading": round(route_heading(points), 6),
        "summary": (
            f"路段几何和宽度来自 v0.4/expansion/geo/streets.json，{named_status}。"
            f"OSM highway={highway}，步行界面和路侧门面未实地确认。"
            f"本段长度约 {route_length:.0f} m，附 {len(buildings)} 个距中心线不超过 {FRAME_DISTANCE_M:.0f} m 的真实轮廓。"
            "未挂接无法定位到本路段的视频帧。"
        ),
        "sourceIds": [],
        "buildings": buildings,
        "geometrySource": "v0.4/expansion/geo/streets.json",
        "sourceWayIds": road_attr.get("sourceWayIds", []),
        "highway": highway,
        "walkRole": road_attr.get("walkRole", "not recorded"),
        "walkabilityStatus": "OSM class only; sidewalk and public access not independently verified",
        "widthSource": road_attr.get("widthSource", "not recorded"),
        "construction": route_kind,
        "osmRoadNameStatus": "named" if real_name else "unnamed",
        "lengthM": round(route_length, 2),
    }


def generate() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    streets = read_json(STREETS_PATH)
    street_attrs_rows = read_json(STREET_ATTRS_PATH)
    footprints = read_json(FOOTPRINTS_PATH)
    footprint_attrs_rows = read_json(FOOTPRINT_ATTRS_PATH)
    places = read_json(PLACES_PATH)
    street_attrs = {row["roadId"]: row for row in street_attrs_rows}
    footprint_attrs = {row["buildingId"]: row for row in footprint_attrs_rows}
    roads_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for road in streets:
        if road.get("town") in TOWN_SLUG:
            roads_by_town[road["town"]].append(road)
    footprints_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for footprint in footprints:
        if footprint.get("town") in TOWN_SLUG:
            footprints_by_town[footprint["town"]].append(footprint)
    place_by_town = {place["town"]: place for place in places if place.get("town") in TOWN_SLUG}

    output: list[dict[str, Any]] = []
    stats_by_town: dict[str, Any] = {}
    assigned_ids: set[str] = set()
    all_road_ids: set[str] = set()

    def eligible(road: dict[str, Any]) -> bool:
        attr = street_attrs.get(road["roadId"], {})
        return (
            attr.get("highway") in LOCAL_CLASSES
            and attr.get("walkRole") not in {"expressway-or-ramp", "grade-separated-road-see-structure-tags"}
            and attr.get("access") not in {"no", "private"}
            and len(road.get("points", [])) >= 2
        )

    for slug, town in TOWNS:
        town_roads = [road for road in roads_by_town[town] if eligible(road)]
        town_footprints = footprints_by_town[town]
        assigned_to_road: dict[str, list[tuple[dict[str, Any], float]]] = defaultdict(list)
        road_by_id = {road["roadId"]: road for road in town_roads}
        for footprint in town_footprints:
            choices: list[tuple[float, str, float]] = []
            for road in town_roads:
                cumulative = cumulative_lengths(road["points"])
                distance, along = project_to_polyline(
                    float(footprint["x"]), float(footprint["z"]), road["points"], cumulative
                )
                if distance <= FRAME_DISTANCE_M:
                    choices.append((distance, road["roadId"], along))
            if choices:
                distance, road_id, along = min(choices)
                assigned_to_road[road_id].append((footprint, along))

        town_corridors: list[dict[str, Any]] = []
        used_road_ids: set[str] = set()
        for road_id in sorted(assigned_to_road):
            road = road_by_id[road_id]
            attr = street_attrs.get(road_id, {})
            items = sorted(assigned_to_road[road_id], key=lambda item: item[1])
            clusters: list[list[tuple[dict[str, Any], float]]] = []
            current: list[tuple[dict[str, Any], float]] = []
            for item in items:
                if current and item[1] - current[-1][1] > 300.0:
                    clusters.append(current)
                    current = []
                current.append(item)
            if current:
                clusters.append(current)
            cumulative = cumulative_lengths(road["points"])
            for cluster in clusters:
                center = median(item[1] for item in cluster)
                points, _ = clipped_route(road, center, LONG_SEGMENT_M)
                building_rows: list[dict[str, Any]] = []
                for footprint, _along in cluster:
                    distance, _ = project_to_polyline(
                        float(footprint["x"]), float(footprint["z"]), points,
                        cumulative_lengths(points),
                    )
                    if distance <= FRAME_DISTANCE_M and footprint["buildingId"] not in assigned_ids:
                        building_rows.append(footprint_building(
                            footprint, footprint_attrs.get(footprint["buildingId"], {})
                        ))
                        assigned_ids.add(footprint["buildingId"])
                record = corridor_record(
                    slug, town, 0, road, attr, points, building_rows, "footprint-associated geo segment"
                )
                town_corridors.append(record)
                used_road_ids.add(road_id)

        # Ensure three distinct local roads per town, keeping the route near its
        # existing v0.3 town anchor when a usable local road is present.
        place = place_by_town.get(town)
        anchor: tuple[float, float] | None = None
        if place:
            anchor = (
                (float(place["lon"]) - 118.5865803) * 101020.0,
                (24.9153194 - float(place["lat"])) * 110770.0,
            )
        route_midpoints = [route_midpoint(row["points"]) for row in town_corridors]
        while len({row["roadId"] for row in town_corridors if row["lengthM"] >= 299.0}) < 3:
            options: list[tuple[float, float, dict[str, Any], list[list[float]]]] = []
            for road in town_roads:
                road_id = road["roadId"]
                if road_id in used_road_ids:
                    continue
                road_length = polyline_length(road["points"])
                if road_length < 300.0:
                    continue
                attr = street_attrs.get(road_id, {})
                cumulative = cumulative_lengths(road["points"])
                if anchor:
                    anchor_distance, center = project_to_polyline(anchor[0], anchor[1], road["points"], cumulative)
                else:
                    anchor_distance, center = 0.0, road_length / 2
                points, _ = clipped_route(road, center, BASE_SEGMENT_M)
                midpoint = route_midpoint(points)
                separation = min((math.dist(midpoint, old) for old in route_midpoints), default=10000.0)
                class_penalty = CLASS_RANK.get(attr.get("highway", ""), 10) * 1000.0
                name_penalty = 0 if road.get("name") not in {None, "", "无"} else 70.0
                distance_penalty = min(anchor_distance, 5000.0)
                shortness_penalty = abs(road_length - BASE_SEGMENT_M) * 0.025
                proximity_penalty = max(0.0, 180.0 - separation) * 1.5
                score = class_penalty + name_penalty + distance_penalty + shortness_penalty + proximity_penalty
                options.append((score, anchor_distance, road, points))
            if not options:
                raise RuntimeError(f"could not find three local roads for {town}")
            _score, _distance, road, points = min(options, key=lambda row: row[0])
            road_id = road["roadId"]
            attr = street_attrs.get(road_id, {})
            record = corridor_record(
                slug, town, 0, road, attr, points, [], "geo-only coverage segment"
            )
            town_corridors.append(record)
            used_road_ids.add(road_id)
            route_midpoints.append(route_midpoint(points))

        town_corridors.sort(key=lambda row: (row["roadId"], row["entry"][0], row["entry"][1]))
        for index, row in enumerate(town_corridors, start=1):
            row["id"] = f"jn-r2-{slug}-{index:03d}"
            output.append(row)
            all_road_ids.add(row["roadId"])

        attached = sum(len(row["buildings"]) for row in town_corridors)
        stats_by_town[town] = {
            "corridors": len(town_corridors),
            "longDistinctRoads300mPlus": len({row["roadId"] for row in town_corridors if row["lengthM"] >= 299.0}),
            "geoFootprints": len(town_footprints),
            "attachedFootprints": attached,
            "unattachedFootprints": len(town_footprints) - attached,
            "namedRoadCorridors": sum(row["osmRoadNameStatus"] == "named" for row in town_corridors),
            "unnamedRoadCorridors": sum(row["osmRoadNameStatus"] == "unnamed" for row in town_corridors),
            "minLengthM": round(min(row["lengthM"] for row in town_corridors), 2),
            "roads": sorted({row["roadId"] for row in town_corridors}),
        }

    output.sort(key=lambda row: (row["town"], row["id"]))
    evidence = read_json(OWN / "evidence.json") if (OWN / "evidence.json").exists() else []
    evidence_ids = {row.get("id") for row in evidence if isinstance(row, dict)}
    missing_sources = 0
    building_count = 0
    duplicate_buildings: list[str] = []
    seen: set[str] = set()
    for row in output:
        if not row["sourceIds"]:
            missing_sources += 1
        for source_id in row["sourceIds"]:
            if source_id not in evidence_ids:
                duplicate_buildings.append(f"{row['id']}: unresolved sourceId {source_id}")
        for building in row["buildings"]:
            building_count += 1
            if building["id"] in seen:
                duplicate_buildings.append(f"duplicate building id {building['id']}")
            seen.add(building["id"])
            if not building["sourceIds"]:
                missing_sources += 1
            for source_id in building["sourceIds"]:
                if source_id not in evidence_ids:
                    duplicate_buildings.append(f"{building['id']}: unresolved sourceId {source_id}")

    report = {
        "scope": [town for _slug, town in TOWNS],
        "corridors": len(output),
        "footprintBuildings": building_count,
        "evidenceRows": len(evidence),
        "corridorsAndBuildingsWithoutTimecodedSource": missing_sources,
        "perTown": stats_by_town,
        "errors": duplicate_buildings,
        "worldAuditSourceRequirement": (
            "World audit currently requires a nonempty evidence sourceIds array on every corridor and building. "
            "No sourceIds were invented because available frames cannot be tied to specific JN street geometry."
        ),
    }
    return output, report


def generate_all() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Export the complete long-street network and every available footprint.

    Roads under 100 m are retained as connectedShortRoads when they touch a
    long local road, avoiding isolated 7–10 m corridor records while keeping
    their actual source geometry available to the integrator.
    """
    streets = read_json(STREETS_PATH)
    street_attrs_rows = read_json(STREET_ATTRS_PATH)
    footprints = read_json(FOOTPRINTS_PATH)
    footprint_attrs_rows = read_json(FOOTPRINT_ATTRS_PATH)
    areas, water = area_and_water()
    street_attrs = {row["roadId"]: row for row in street_attrs_rows}
    footprint_attrs = {row["buildingId"]: row for row in footprint_attrs_rows}
    target_towns = {town for _slug, town in TOWNS}
    roads_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    short_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    footprints_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    boundary_exclusions: list[dict[str, Any]] = []

    local_classes = LOCAL_CLASSES | {"primary", "secondary"}
    excluded_roles = {"expressway-or-ramp", "grade-separated-road-see-structure-tags"}
    for road in streets:
        town = road.get("town")
        if town not in target_towns or len(road.get("points", [])) < 2:
            continue
        attr = street_attrs.get(road["roadId"], {})
        if attr.get("highway") not in local_classes or attr.get("walkRole") in excluded_roles:
            continue
        if attr.get("access") in {"no", "private"}:
            continue
        if polyline_length(road["points"]) >= 100.0:
            roads_by_town[town].append(road)
        else:
            short_by_town[town].append(road)
    for footprint in footprints:
        if footprint.get("town") in target_towns:
            town = footprint["town"]
            area = areas.get(town)
            center_inside = bool(area and area.covers(Point(float(footprint["x"]), float(footprint["z"]))))
            overlap_area, overlap_ratio = boundary_overlap_ratio(footprint, area) if area else (0.0, 0.0)
            if area and not center_inside and overlap_ratio < 0.5:
                boundary_exclusions.append({
                    "buildingId": footprint["buildingId"],
                    "town": town,
                    "source": footprint.get("source", ""),
                    "center": [footprint["x"], footprint["z"]],
                    "footprintRing": footprint.get("ring", []),
                    "overlapAreaM2": round(overlap_area, 2),
                    "footprintAreaM2": round(Polygon(footprint.get("ring", [])).buffer(0).area, 2),
                    "overlapRatio": round(overlap_ratio, 4),
                    "reason": "centroid lies outside the town boundary and less than half of the footprint is inside; retain in geo source, do not move into JN",
                })
                continue
            footprints_by_town[town].append(footprint)

    output: list[dict[str, Any]] = []
    stats_by_town: dict[str, Any] = {}
    all_short_review: list[dict[str, Any]] = []
    assigned_ids: set[str] = set()
    for slug, town in TOWNS:
        town_roads = roads_by_town[town]
        town_short = short_by_town[town]
        town_footprints = footprints_by_town[town]
        assigned: dict[str, list[tuple[dict[str, Any], float]]] = defaultdict(list)

        # Each real OSM footprint is assigned once to its closest eligible
        # street line. The measured gap is kept so remote block context is not
        # presented as a frontage observation.
        for footprint in town_footprints:
            choices = []
            for road in town_roads:
                gap = polygon_line_distance(footprint["ring"], road["points"])
                choices.append((gap, road["roadId"], road))
            if choices:
                gap, road_id, _road = min(choices, key=lambda item: (item[0], item[1]))
                assigned[road_id].append((footprint, gap))

        attached_short: dict[str, list[dict[str, Any]]] = defaultdict(list)
        unattached_short: list[dict[str, Any]] = []
        for short_road in town_short:
            choices = [
                (polyline_distance(short_road["points"], road["points"]), road["roadId"], road)
                for road in town_roads
            ]
            if choices:
                gap, long_id, _road = min(choices, key=lambda item: (item[0], item[1]))
            else:
                gap, long_id = float("inf"), ""
            short_length = polyline_length(short_road["points"])
            if gap <= 3.0 and long_id:
                attached_short[long_id].append(short_road)
            else:
                unattached_short.append(short_road)
            if 7.0 <= short_length <= 10.5:
                all_short_review.append({
                    "town": town,
                    "roadId": short_road["roadId"],
                    "name": "" if short_road.get("name") == "无" else short_road.get("name", ""),
                    "lengthM": round(short_length, 2),
                    "nearestLongRoadId": long_id or None,
                    "endpointOrLineGapM": None if math.isinf(gap) else round(gap, 2),
                    "includedInNetworkSegments": bool(gap <= 3.0 and long_id),
                })

        town_corridors: list[dict[str, Any]] = []
        for road in town_roads:
            road_id = road["roadId"]
            attr = street_attrs.get(road_id, {})
            attached: list[dict[str, Any]] = []
            for footprint, gap in sorted(assigned.get(road_id, []), key=lambda item: item[0]["buildingId"]):
                building = footprint_building(
                    footprint, footprint_attrs.get(footprint["buildingId"], {})
                )
                building["roadDistanceM"] = round(gap, 2)
                building["frontageStatus"] = "near-road" if gap <= 30.0 else "remote-reference-over-30m"
                building["styleBasis"] = "inferred placeholder; no matching frame"
                building["footprintOverlapWarning"] = False
                attached.append(building)
                assigned_ids.add(footprint["buildingId"])

            corridor_id = "jn-r2-road-" + hashlib.sha1(road_id.encode("utf-8")).hexdigest()[:16]
            record = corridor_record(
                slug, town, 0, road, attr,
                [[float(x), float(z)] for x, z in road["points"]],
                attached, "full geo road segment",
            )
            record["id"] = corridor_id
            record["roadIds"] = [road_id]
            record["routable"] = attr.get("highway") not in {"primary", "secondary"}
            record["walkabilityStatus"] = (
                "pedestrian-class in OSM; local access still not independently verified"
                if attr.get("highway") in {"footway", "path", "pedestrian", "living_street"}
                else "local street class; sidewalk and access not independently verified"
                if attr.get("highway") in {"residential", "service", "unclassified", "tertiary"}
                else "display-only major road; do not treat as confirmed pedestrian route"
            )
            stubs = sorted(attached_short.get(road_id, []), key=lambda row: row["roadId"])
            record["connectedShortRoads"] = [
                {
                    "roadId": stub["roadId"],
                    "points": stub["points"],
                    "width": stub["width"],
                    "name": "" if stub.get("name") == "无" else stub.get("name", ""),
                    "highway": street_attrs.get(stub["roadId"], {}).get("highway", "unknown"),
                    "lengthM": round(polyline_length(stub["points"]), 2),
                }
                for stub in stubs
            ]
            record["sourceRoadIds"] = [road_id] + [stub["roadId"] for stub in stubs]
            record["networkSegments"] = [
                {
                    "roadId": road_id,
                    "points": road["points"],
                    "width": road["width"],
                    "name": "" if road.get("name") == "无" else road.get("name", ""),
                    "highway": attr.get("highway", "unknown"),
                    "primary": True,
                },
                *[
                    {
                        "roadId": stub["roadId"],
                        "points": stub["points"],
                        "width": stub["width"],
                        "name": "" if stub.get("name") == "无" else stub.get("name", ""),
                        "highway": street_attrs.get(stub["roadId"], {}).get("highway", "unknown"),
                        "primary": False,
                    }
                    for stub in stubs
                ],
            ]
            record["nearbyFootprintCount30m"] = sum(
                building.get("roadDistanceM", float("inf")) <= 30.0 for building in attached
            )
            record["nearbyFootprintCount100m"] = sum(
                building.get("roadDistanceM", float("inf")) <= 100.0 for building in attached
            )
            record["summary"] = (
                f"完整 OSM 道路段，长度约 {record['lengthM']:.0f} m，类别 {attr.get('highway', 'unknown')}。"
                f"有 {record['nearbyFootprintCount30m']} 栋轮廓距路边线 30 m 内，"
                f"另有 {max(0, len(attached) - record['nearbyFootprintCount30m'])} 栋为较远街区参照。"
                f"本段关联 {len(stubs)} 条相接的短路网片段。建筑墙面和屋顶为中性占位，未由实拍确认。"
            )
            town_corridors.append(record)

        town_corridors.sort(key=lambda row: (row["name"], row["roadId"]))
        output.extend(town_corridors)
        all_assigned = sum(len(row["buildings"]) for row in town_corridors)
        stats_by_town[town] = {
            "corridors100mPlus": len(town_corridors),
            "distinctRoads300mPlus": len({row["roadId"] for row in town_corridors if row["lengthM"] >= 299.0}),
            "namedRoadCorridors": sum(row["osmRoadNameStatus"] == "named" for row in town_corridors),
            "walkableClassOrLocalStreetCorridors": sum(row["highway"] not in {"primary", "secondary"} for row in town_corridors),
            "displayOnlyMajorRoadCorridors": sum(row["highway"] in {"primary", "secondary"} for row in town_corridors),
            "geoFootprints": len(town_footprints),
            "assignedFootprints": all_assigned,
            "nearRoadFootprints30m": sum(
                building.get("roadDistanceM", float("inf")) <= 30.0
                for row in town_corridors for building in row["buildings"]
            ),
            "nearRoadFootprints100m": sum(
                building.get("roadDistanceM", float("inf")) <= 100.0
                for row in town_corridors for building in row["buildings"]
            ),
            "unassignedFootprints": len(town_footprints) - all_assigned,
            "corridorsWith5AssignedFootprints": sum(len(row["buildings"]) >= 5 for row in town_corridors),
            "corridorsWith5FootprintsWithin100m": sum(row["nearbyFootprintCount100m"] >= 5 for row in town_corridors),
            "connectedShortRoads": sum(len(row["connectedShortRoads"]) for row in town_corridors),
            "unattachedShortRoads": len(unattached_short),
            "unattachedShortRoadIds": [row["roadId"] for row in unattached_short[:100]],
        }

    output.sort(key=lambda row: (row["town"], row["name"], row["roadId"]))

    # The old engine export is retained as an audit snapshot only. The world
    # team is revising collision handling, so this generator does not delete
    # rows merely because the previous engine version skipped them.
    used_entries: dict[str, list[tuple[float, float]]] = defaultdict(list)
    entry_stats: dict[str, Any] = {}
    safe_output: list[dict[str, Any]] = []
    landing_exclusions: list[dict[str, Any]] = []
    unsafe_rows_by_id: dict[str, dict[str, Any]] = {}
    for _slug, town in TOWNS:
        town_rows = [row for row in output if row["town"] == town]
        town_buildings = [building for row in town_rows for building in row["buildings"]]
        blockers = unary_union([*water, *[building_box(building) for building in town_buildings]])
        lateral_offsets: list[float] = []
        for row in town_rows:
            try:
                point, heading, along, lateral = choose_safe_entry(
                    row, areas[town], blockers, used_entries[town]
                )
            except ValueError as error:
                unsafe_rows_by_id[row["id"]] = row
                landing_exclusions.append({
                    "corridorId": row["id"], "town": town, "roadId": row["roadId"],
                    "name": row["name"], "lengthM": row["lengthM"],
                    "reason": str(error), "buildingIdsPreserved": [b["id"] for b in row["buildings"]],
                    "reviewStatus": "not exported as a landing until safe surface is verified",
                })
                continue
            row["entry"] = point
            row["heading"] = heading
            row["entryDistanceM"] = along
            row["entryOffsetM"] = lateral
            row["entrySource"] = "sampled from the source road polyline; a lateral offset is used only to avoid mapped water/building geometry"
            used_entries[town].append((point[0], point[1]))
            lateral_offsets.append(lateral)
            safe_output.append(row)
        entry_stats[town] = {
            "entries": len([row for row in safe_output if row["town"] == town]),
            "uniqueRoundedTo10cm": len({(round(row["entry"][0], 1), round(row["entry"][1], 1)) for row in safe_output if row["town"] == town}),
            "entriesWithLateralOffset": sum(value > 0.01 for value in lateral_offsets),
            "maxLateralOffsetM": round(max(lateral_offsets, default=0.0), 2),
        }
    output = safe_output

    # Keep a footprint attached to the closest safe source road when its
    # original road cannot provide a safe landing. This does not alter the
    # footprint geometry and is limited to a measured 30 m outline-to-road gap.
    footprints_by_id = {row["buildingId"]: row for row in footprints}
    reassignments: list[dict[str, Any]] = []
    for exclusion in landing_exclusions:
        unsafe = unsafe_rows_by_id.get(exclusion["corridorId"])
        if not unsafe:
            continue
        for building in unsafe.get("buildings", []):
            footprint = footprints_by_id.get(building.get("footprintId"))
            if not footprint:
                continue
            choices = []
            for candidate in output:
                if candidate["town"] != unsafe["town"]:
                    continue
                gap = polygon_line_distance(footprint["ring"], candidate["points"])
                choices.append((gap, candidate["id"], candidate))
            if not choices:
                continue
            gap, _target_id, target = min(choices, key=lambda item: (item[0], item[1]))
            if gap > 30.0:
                continue
            moved = dict(building)
            moved["roadDistanceM"] = round(gap, 2)
            moved["frontageStatus"] = "near-road" if gap <= 30.0 else "remote-reference-over-30m"
            moved["assignmentNote"] = (
                f"Reattached from {unsafe['id']} after its road had no safe landing; "
                f"the unchanged OSM footprint ring is {gap:.2f} m from this road."
            )
            target["buildings"].append(moved)
            target["buildings"].sort(key=lambda row: row["id"])
            target["nearbyFootprintCount30m"] = sum(row.get("roadDistanceM", float("inf")) <= 30.0 for row in target["buildings"])
            target["nearbyFootprintCount100m"] = sum(row.get("roadDistanceM", float("inf")) <= 100.0 for row in target["buildings"])
            reassignments.append({
                "buildingId": building["id"],
                "fromCorridorId": unsafe["id"],
                "toCorridorId": target["id"],
                "footprintId": footprint["buildingId"],
                "outlineToRoadM": round(gap, 2),
                "centerToRoadM": round(LineString(target["points"]).distance(Point(footprint["x"], footprint["z"])), 2),
            })
            exclusion.setdefault("reassignedBuildingIds", []).append(building["id"])

    frontage_report, _inferred_boxes = inferred_frontage_candidate_rows(
        output, streets, street_attrs, footprints, footprint_attrs, areas, water
    )

    for _slug, town in TOWNS:
        town_rows = [row for row in output if row["town"] == town]
        town_buildings = [building for row in town_rows for building in row["buildings"]]
        exact_buildings = [building for building in town_buildings if building.get("basis") == "footprint"]
        inferred_buildings = [building for building in town_buildings if building.get("basis") == "inferred"]
        eligible_footprints = footprints_by_town[town]
        stats = stats_by_town[town]
        stats.update({
            "corridors100mPlus": len(town_rows),
            "distinctRoads300mPlus": len({row["roadId"] for row in town_rows if row["lengthM"] >= 299.0}),
            "namedRoadCorridors": sum(row.get("osmRoadNameStatus") == "named" for row in town_rows),
            "walkableClassOrLocalStreetCorridors": sum(row.get("highway") not in {"primary", "secondary"} for row in town_rows),
            "displayOnlyMajorRoadCorridors": sum(row.get("highway") in {"primary", "secondary"} for row in town_rows),
            "geoFootprints": len(eligible_footprints),
            "assignedFootprints": len(exact_buildings),
            "inferredFrontageModels": len(inferred_buildings),
            "nearRoadFootprints30m": sum(building.get("roadDistanceM", float("inf")) <= 30.0 for building in exact_buildings),
            "nearRoadFootprints100m": sum(building.get("roadDistanceM", float("inf")) <= 100.0 for building in exact_buildings),
            "unassignedFootprints": len(eligible_footprints) - len(exact_buildings),
            "corridorsWith5AssignedFootprints": sum(sum(building.get("basis") == "footprint" for building in row["buildings"]) >= 5 for row in town_rows),
            "corridorsWith5RenderedModels": sum(len(row["buildings"]) >= 5 for row in town_rows),
            "corridorsWith5NearRoadModels": sum(sum(building.get("roadDistanceM", float("inf")) <= 28.0 for building in row["buildings"]) >= 5 for row in town_rows),
            "inferredEvidenceLinks": sum(bool(building.get("sourceIds")) for building in inferred_buildings),
        })

    evidence = read_json(OWN / "evidence.json") if (OWN / "evidence.json").exists() else []
    shared = shared_evidence()
    evidence_ids = {row.get("id") for row in [*evidence, *shared] if isinstance(row, dict)}
    missing_sources = 0
    for row in output:
        if not row["sourceIds"]:
            missing_sources += 1
        for building in row["buildings"]:
            if not building["sourceIds"]:
                missing_sources += 1
    report = {
        "scope": [town for _slug, town in TOWNS],
        "corridors": len(output),
        "footprintBuildings": sum(building.get("basis") == "footprint" for row in output for building in row.get("buildings", [])),
        "inferredBuildings": sum(building.get("basis") == "inferred" for row in output for building in row.get("buildings", [])),
        "renderedBuildingRows": sum(len(row.get("buildings", [])) for row in output),
        "evidenceRows": len(evidence),
        "sharedEvidenceRows": len(shared),
        "approvedExactEvidenceLinks": 0,
        "corridorsAndBuildingsWithoutTimecodedSource": missing_sources,
        "perTown": stats_by_town,
        "entryAudit": entry_stats,
        "landingExclusions": landing_exclusions,
        "buildingReassignments": reassignments,
        "inferredFrontageAudit": frontage_report,
        "boundaryFootprintExclusions": boundary_exclusions,
        "shortRoadReview": {
            "count7To10m": len(all_short_review),
            "rows7To10m": all_short_review,
            "connectedRowsIncludedAsNetworkSegments": sum(row["includedInNetworkSegments"] for row in all_short_review),
            "unattachedRows": sum(not row["includedInNetworkSegments"] for row in all_short_review),
        },
        "worldAuditSourceRequirement": (
            "The global world audit may warn when a corridor or building has no timecoded source. Shared JN frames were inspected for exact geographic matches. "
            "No sourceIds are attached to inferred streetfronts because none of the available observations locates those individual models."
        ),
    }
    return output, report


def validate(corridors: list[dict[str, Any]], report: dict[str, Any]) -> list[str]:
    errors: list[str] = list(report.get("errors", []))
    roads = read_json(STREETS_PATH)
    footprints = read_json(FOOTPRINTS_PATH)
    street_attrs = {row["roadId"]: row for row in read_json(STREET_ATTRS_PATH)}
    base = read_json(GEO_BASE_PATH)
    areas, water = area_and_water()
    road_by_id = {road["roadId"]: road for road in roads}
    footprint_by_id = {footprint["buildingId"]: footprint for footprint in footprints}
    corridor_ids: set[str] = set()
    building_ids: set[str] = set()
    counts = defaultdict(int)
    entries_by_town: dict[str, list[tuple[float, float]]] = defaultdict(list)
    town_buildings: dict[str, list[dict[str, Any]]] = defaultdict(list)
    town_corridors: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for corridor in corridors:
        town_buildings[corridor.get("town", "")].extend(corridor.get("buildings", []))
        town_corridors[corridor.get("town", "")].append(corridor)
    blockers_by_town = {
        town: unary_union([*water, *[building_box(building) for building in buildings]])
        for town, buildings in town_buildings.items()
    }
    evidence_ids = {row.get("id") for row in [
        *(read_json(OWN / "evidence.json") if (OWN / "evidence.json").exists() else []),
        *shared_evidence(),
    ] if isinstance(row, dict)}
    water_union = unary_union(water) if water else Polygon()
    park_polys: list[Any] = []
    for rings in base.get("parks", []):
        if rings and len(rings[0]) >= 4:
            try:
                poly = Polygon(rings[0], rings[1:]).buffer(0)
                if not poly.is_empty:
                    park_polys.append(poly)
            except Exception:
                continue
    park_union = unary_union(park_polys) if park_polys else Polygon()
    town_road_lines: dict[str, list[tuple[LineString, float]]] = defaultdict(list)
    for road in roads:
        if len(road.get("points", [])) >= 2:
            town_road_lines[road["town"]].append((LineString(road["points"]), float(road.get("width", 5.0))))
    legacy_lots_by_town: dict[str, list[Polygon]] = defaultdict(list)
    for lot in base.get("lots", []):
        if not isinstance(lot, list) or len(lot) < 5:
            continue
        x, z, width, depth, yaw = map(float, lot[:5])
        center = Point(x, z)
        for town, area in areas.items():
            if area.covers(center):
                legacy_lots_by_town[town].append(building_box({"x": x, "z": z, "w": width, "d": depth, "yaw": yaw}))
                break
    for row in corridors:
        if row["id"] in corridor_ids:
            errors.append(f"duplicate corridor id {row['id']}")
        corridor_ids.add(row["id"])
        counts[row["town"]] += 1
        source_road = road_by_id.get(row["roadId"])
        if not source_road:
            errors.append(f"{row['id']} references unknown road {row['roadId']}")
            continue
        if source_road["town"] != row["town"]:
            errors.append(f"{row['id']} crosses town ownership")
        measured_length = polyline_length(row.get("points", [])) if len(row.get("points", [])) >= 2 else 0.0
        if abs(measured_length - float(row.get("lengthM", 0))) > 0.03:
            errors.append(f"{row['id']} lengthM does not match its geometry")
        if not 1.2 <= row["width"] <= 60:
            errors.append(f"{row['id']} has invalid width")
        if any(source_id not in evidence_ids for source_id in row.get("sourceIds", [])):
            errors.append(f"{row['id']} references unavailable evidence")
        if not row.get("points") or len(row["points"]) < 2:
            errors.append(f"{row['id']} has invalid points")
        entry = row.get("entry")
        if isinstance(entry, list) and len(entry) == 2 and all(isinstance(value, (int, float)) for value in entry):
            landing = Point(float(entry[0]), float(entry[1]))
            entries_by_town[row["town"]].append((float(entry[0]), float(entry[1])))
            if row["town"] not in areas or not areas[row["town"]].covers(landing):
                errors.append(f"{row['id']} entry is outside its town boundary")
            if blockers_by_town.get(row["town"]) and blockers_by_town[row["town"]].intersects(landing):
                errors.append(f"{row['id']} entry is in mapped water or a modeled building")
            if source_road and LineString(source_road["points"]).distance(landing) > max(12.0, float(row["width"])):
                errors.append(f"{row['id']} entry is detached from the source road")
        for point in row.get("points", []):
            distance, _ = project_to_polyline(point[0], point[1], source_road["points"], cumulative_lengths(source_road["points"]))
            if distance > 0.02:
                errors.append(f"{row['id']} point deviates from source road by {distance:.3f} m")
                break
        for building in row.get("buildings", []):
            if building["id"] in building_ids:
                errors.append(f"building assigned to multiple segments: {building['id']}")
            building_ids.add(building["id"])
            footprint = footprint_by_id.get(building.get("footprintId"))
            basis = building.get("basis")
            if basis == "footprint":
                if not footprint:
                    errors.append(f"{building['id']} has missing footprintId")
                    continue
                for key in ("x", "z", "w", "d", "yaw", "h"):
                    if abs(float(building[key]) - float(footprint[key])) > 1e-6:
                        errors.append(f"{building['id']} does not preserve footprint {key}")
                        break
            elif basis == "inferred":
                if building.get("footprintId") not in (None, ""):
                    errors.append(f"{building['id']} inferred model must not claim a footprintId")
                if building.get("sourceIds"):
                    errors.append(f"{building['id']} inferred model has unsupported evidence sourceIds")
                if not isinstance(building.get("inferenceBasis"), str) or not building["inferenceBasis"].strip():
                    errors.append(f"{building['id']} inferred model is missing its context basis")
                if not isinstance(building.get("roadDistanceM"), (int, float)) or float(building["roadDistanceM"]) > 25.0:
                    errors.append(f"{building['id']} inferred model is detached from its road edge")
                polygon = building_box(building)
                if not areas.get(row["town"]) or not areas[row["town"]].covers(polygon):
                    errors.append(f"{building['id']} inferred geometry crosses its town boundary")
                if not water_union.is_empty and polygon.intersection(water_union).area > 0.1:
                    errors.append(f"{building['id']} inferred geometry overlaps mapped water")
                if not park_union.is_empty and polygon.intersection(park_union).area > 0.1:
                    errors.append(f"{building['id']} inferred geometry overlaps mapped park")
                if any(polygon.intersection(obstacle).area > 0.2 for obstacle in legacy_lots_by_town.get(row["town"], [])):
                    errors.append(f"{building['id']} inferred geometry overlaps a legacy mapped building lot")
                if any(polygon.distance(road_line) < road_width / 2.0 + 0.35 for road_line, road_width in town_road_lines.get(row["town"], [])):
                    errors.append(f"{building['id']} inferred geometry overlaps a mapped road buffer")
            else:
                errors.append(f"{building['id']} has unsupported model basis {basis}")
            if any(source_id not in evidence_ids for source_id in building.get("sourceIds", [])):
                errors.append(f"{building['id']} references unavailable evidence")
            if not re.fullmatch(r"#[0-9a-fA-F]{6}", building.get("wall", "")):
                errors.append(f"{building['id']} has invalid wall color")
            if not re.fullmatch(r"#[0-9a-fA-F]{6}", building.get("roof", "")):
                errors.append(f"{building['id']} has invalid roof color")
    for town, building_rows in town_buildings.items():
        inferred = [building for building in building_rows if building.get("basis") == "inferred"]
        exact = [building for building in building_rows if building.get("basis") == "footprint"]
        inferred_polys = [(building["id"], building_box(building)) for building in inferred]
        exact_polys = [(building["id"], building_box(building)) for building in exact]
        for index, (left_id, left) in enumerate(inferred_polys):
            for right_id, right in inferred_polys[index + 1:]:
                if left.intersection(right).area > 0.2:
                    errors.append(f"inferred models overlap: {left_id} and {right_id}")
            for right_id, right in exact_polys:
                if left.intersection(right).area > 0.2:
                    errors.append(f"inferred model overlaps mapped model: {left_id} and {right_id}")
    for town, entries in entries_by_town.items():
        rounded = [(round(x, 1), round(z, 1)) for x, z in entries]
        if len(rounded) != len(set(rounded)):
            errors.append(f"{town} has duplicate entry coordinates")
    for _slug, town in TOWNS:
        long_roads = {row["roadId"] for row in corridors if row["town"] == town and row.get("lengthM", 0) >= 299.0}
        if counts[town] < 3:
            errors.append(f"fewer than three corridors for {town}")
        if len(long_roads) < 3:
            errors.append(f"fewer than three distinct 300m roads for {town}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="validate the current output without rewriting it")
    args = parser.parse_args()
    if args.check:
        corridors = read_json(CORRIDORS_PATH)
        report = read_json(REPORT_PATH)
        errors = validate(corridors, report)
    else:
        corridors, report = generate_all()
        errors = validate(corridors, report)
        report["errors"] = errors
        write_json(CORRIDORS_PATH, corridors)
        write_json(REPORT_PATH, report)
        write_json(LANDING_EXCLUSIONS_PATH, report.get("landingExclusions", []))
        write_json(BOUNDARY_EXCLUSIONS_PATH, report.get("boundaryFootprintExclusions", []))
    if errors:
        print(json.dumps({"ok": False, "errors": errors[:100], "errorCount": len(errors)}, ensure_ascii=False, indent=2))
        return 1
    print(json.dumps({
        "ok": True,
        "corridors": len(corridors),
        "buildingRows": sum(len(row.get("buildings", [])) for row in corridors),
        "towns": len(TOWNS),
        "perTown": report.get("perTown", {}),
        "worldAuditSourceRequirement": report.get("worldAuditSourceRequirement"),
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
