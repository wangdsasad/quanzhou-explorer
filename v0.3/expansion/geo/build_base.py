#!/usr/bin/env python3
"""Build the v0.3 Quanzhou three-district incremental OSM base.

Inputs are the Geofabrik Fujian PBF and three OSM administrative relation
full-downloads. OSM API XML is parsed in memory. Raw API responses, including
contributor metadata, are never written to disk.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import sys
import tempfile
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Iterable

try:
    import osmium
    from shapely import wkb
    from shapely.geometry import GeometryCollection, LineString, MultiLineString, MultiPolygon, Point, Polygon, box
    from shapely.ops import polygonize, transform, unary_union
except ImportError as exc:
    raise SystemExit("Install dependencies with: python -m pip install osmium shapely") from exc


ORIGIN = (118.5865803, 24.9153194)
SCALE_X = 101020.0
SCALE_Z = 110770.0
PBF_URL = "https://download.geofabrik.de/asia/china/fujian-latest.osm.pbf"
OSM_API = "https://api.openstreetmap.org/api/0.6/relation/{}/full"
ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
LEGACY_REGION = ROOT / "v0.2" / "public" / "region.json"
ROOTS = {"鲤城区": 4078786, "丰泽区": 4430443, "晋江市": 4430445}


TARGETS = [
    ("fz", "丰泽区", "丰泽街道"), ("fz", "丰泽区", "泉秀街道"),
    ("fz", "丰泽区", "东湖街道"), ("fz", "丰泽区", "清源街道"),
    ("fz", "丰泽区", "北峰街道"), ("fz", "丰泽区", "华大街道"),
    ("fz", "丰泽区", "城东街道"), ("fz", "丰泽区", "东海街道"),
    ("fz", "丰泽区", "临海街道"),
    ("lc", "鲤城区", "开元街道"), ("lc", "鲤城区", "鲤中街道"),
    ("lc", "鲤城区", "海滨街道"), ("lc", "鲤城区", "临江街道"),
    ("lc", "鲤城区", "江南街道"), ("lc", "鲤城区", "浮桥街道"),
    ("lc", "鲤城区", "金龙街道"), ("lc", "鲤城区", "常泰街道"),
    ("jn", "晋江市", "青阳街道"), ("jn", "晋江市", "梅岭街道"),
    ("jn", "晋江市", "西园街道"), ("jn", "晋江市", "罗山街道"),
    ("jn", "晋江市", "新塘街道"), ("jn", "晋江市", "灵源街道"),
    ("jn", "晋江市", "池店镇"), ("jn", "晋江市", "陈埭镇"),
    ("jn", "晋江市", "西滨镇"), ("jn", "晋江市", "紫帽镇"),
    ("js", "晋江市", "磁灶镇"), ("js", "晋江市", "内坑镇"),
    ("js", "晋江市", "安海镇"), ("js", "晋江市", "东石镇"),
    ("js", "晋江市", "永和镇"), ("js", "晋江市", "英林镇"),
    ("js", "晋江市", "龙湖镇"), ("js", "晋江市", "深沪镇"),
    ("js", "晋江市", "金井镇"),
]
EXTRA_AREAS = [("鲤城区", "清濛经济开发区"), ("晋江市", "安平开发区")]


def to_local(lon: float, lat: float) -> tuple[float, float]:
    return ((lon - ORIGIN[0]) * SCALE_X, (ORIGIN[1] - lat) * SCALE_Z)


def project_geom(geom):
    def project_xy(x, y, z=None):
        return ((x - ORIGIN[0]) * SCALE_X, (ORIGIN[1] - y) * SCALE_Z)
    return transform(project_xy, geom)


def load_wkb(factory_result: str | bytes):
    raw = bytes.fromhex(factory_result) if isinstance(factory_result, str) else factory_result
    return wkb.loads(raw)


def parts(geom, wanted: str) -> list:
    if geom is None or geom.is_empty:
        return []
    if geom.geom_type == wanted:
        return [geom]
    if hasattr(geom, "geoms"):
        out = []
        for sub in geom.geoms:
            out.extend(parts(sub, wanted))
        return out
    return []


def clean_polygon(geom):
    if geom is None or geom.is_empty:
        return GeometryCollection()
    if not geom.is_valid:
        geom = geom.buffer(0)
    polys = parts(geom, "Polygon")
    if not polys:
        return GeometryCollection()
    merged = unary_union(polys)
    return merged if merged.is_valid else merged.buffer(0)


def tags_of(element) -> dict[str, str]:
    return {tag.k: tag.v for tag in element.tags}


def fetch_xml(relation_id: int) -> bytes:
    request = urllib.request.Request(
        OSM_API.format(relation_id),
        headers={"User-Agent": "Quanzhou-v0.3-offline-map/0.3 (public OSM boundary extraction)"},
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def build_relation_polygon(rel: ET.Element, ways: dict[int, list[tuple[float, float]]]):
    outer_lines, inner_lines = [], []
    for member in rel.findall("member"):
        if member.attrib.get("type") != "way":
            continue
        coords = ways.get(int(member.attrib["ref"]))
        if not coords or len(coords) < 2:
            continue
        line = LineString(coords)
        role = member.attrib.get("role", "outer")
        (inner_lines if role == "inner" else outer_lines).append(line)
    if not outer_lines:
        return GeometryCollection()
    outer_polys = list(polygonize(unary_union(outer_lines)))
    if not outer_polys:
        return GeometryCollection()
    outer = unary_union(outer_polys)
    if inner_lines:
        holes = unary_union(list(polygonize(unary_union(inner_lines))))
        if not holes.is_empty:
            outer = outer.difference(holes)
    return clean_polygon(outer)


def read_relation_download(relation_id: int):
    """Return just boundary geometry/tags; discard XML and all user metadata."""
    xml = ET.fromstring(fetch_xml(relation_id))
    nodes: dict[int, tuple[float, float]] = {}
    for node in xml.findall("node"):
        nodes[int(node.attrib["id"])] = (float(node.attrib["lon"]), float(node.attrib["lat"]))
    ways: dict[int, list[tuple[float, float]]] = {}
    for way in xml.findall("way"):
        coords = [nodes[int(nd.attrib["ref"])] for nd in way.findall("nd") if int(nd.attrib["ref"]) in nodes]
        if len(coords) >= 2:
            ways[int(way.attrib["id"])] = coords
    relations: dict[int, dict[str, Any]] = {}
    for rel in xml.findall("relation"):
        tags = {tag.attrib["k"]: tag.attrib["v"] for tag in rel.findall("tag")}
        relations[int(rel.attrib["id"])] = {"element": rel, "tags": tags}
    root = relations.get(relation_id)
    if not root:
        raise RuntimeError(f"OSM relation download did not contain root relation {relation_id}")
    return ways, relations


def close_ring(coords: Iterable[tuple[float, float]]) -> list[list[float]]:
    # Millimetre output precision stays well below the source's local-metre
    # accuracy while avoiding extra quantisation kinks in narrow river bends.
    out = [[round(float(x), 3), round(float(z), 3)] for x, z in coords]
    if len(out) > 1 and out[0] != out[-1]:
        out.append(out[0][:])
    return out if len(out) >= 4 else []


def boundary_rings(geom) -> list[list[list[float]]]:
    out = []
    for poly in parts(geom, "Polygon"):
        # District and town geometries are already in the shared local X/Z frame.
        # Reprojecting these coordinates as if they were longitude/latitude would
        # move boundaries millions of metres away from the map.
        ring = close_ring(poly.exterior.coords)
        if ring:
            out.append(ring)
    return out


def polygon_rings(geom, repair_stats: dict[str, int] | None = None) -> list[list[list[list[float]]]]:
    stats = repair_stats if repair_stats is not None else {}
    stats.setdefault("inputPolygonComponents", 0)
    stats.setdefault("buffer0Repairs", 0)
    stats.setdefault("collapsedInteriorRingsDropped", 0)
    stats.setdefault("outputPolygonComponents", 0)
    out = []
    for poly in parts(geom, "Polygon"):
        stats["inputPolygonComponents"] += 1
        exterior = close_ring(poly.exterior.coords)
        if len(set(map(tuple, exterior))) < 4:
            continue
        outer = Polygon(exterior)
        if not outer.is_valid:
            stats["buffer0Repairs"] += 1
            outer = outer.buffer(0)
        holes = []
        for interior in poly.interiors:
            ring = close_ring(interior.coords)
            if len(set(map(tuple, ring))) < 4:
                stats["collapsedInteriorRingsDropped"] += 1
                continue
            hole_polygon = Polygon(ring)
            if not hole_polygon.is_valid:
                stats["buffer0Repairs"] += 1
                hole_polygon = hole_polygon.buffer(0)
            if hole_polygon.is_empty or hole_polygon.area < 0.000001:
                stats["collapsedInteriorRingsDropped"] += 1
                continue
            holes.append(ring)
            holes[-1] = hole_polygon

        quantised = outer.difference(unary_union(holes)) if holes else outer
        if not quantised.is_valid:
            stats["buffer0Repairs"] += 1
            quantised = quantised.buffer(0)
        for fixed in parts(quantised, "Polygon"):
            fixed_outer = close_ring(fixed.exterior.coords)
            fixed_holes = []
            for interior in fixed.interiors:
                ring = close_ring(interior.coords)
                if len(set(map(tuple, ring))) < 4:
                    stats["collapsedInteriorRingsDropped"] += 1
                    continue
                candidate_hole = Polygon(ring)
                if candidate_hole.is_valid and candidate_hole.area >= 0.000001:
                    fixed_holes.append(ring)
                else:
                    stats["collapsedInteriorRingsDropped"] += 1
            final = Polygon(fixed_outer, fixed_holes)
            if not final.is_valid:
                stats["buffer0Repairs"] += 1
                final = final.buffer(0)
            for final_poly in parts(final, "Polygon"):
                rings = [close_ring(final_poly.exterior.coords)]
                for interior in final_poly.interiors:
                    ring = close_ring(interior.coords)
                    if len(set(map(tuple, ring))) >= 4:
                        rings.append(ring)
                if rings and len(set(map(tuple, rings[0]))) >= 4:
                    out.append(rings)
                    stats["outputPolygonComponents"] += 1
    return out


def osm_height(tags: dict[str, str], building: str) -> tuple[float, str]:
    def number(value: str) -> float | None:
        m = re.search(r"-?\d+(?:\.\d+)?", value.replace(",", "."))
        if not m:
            return None
        result = float(m.group(0))
        if "ft" in value.lower() or "feet" in value.lower():
            result *= 0.3048
        return result

    h = number(tags.get("height", ""))
    if h is not None and 1 <= h <= 220:
        return round(h, 1), "OSM height tag"
    levels = number(tags.get("building:levels", ""))
    if levels is not None and 1 <= levels <= 70:
        return round(levels * 3.1 + 0.8, 1), "building:levels × 3.1m + 0.8m roof estimate"
    defaults = {
        "house": 6.8, "detached": 6.8, "residential": 9.3, "apartments": 15.5,
        "commercial": 10.0, "retail": 8.5, "industrial": 9.0, "warehouse": 8.5,
        "school": 10.0, "church": 12.0, "temple": 12.0, "hospital": 13.0,
    }
    return defaults.get(building, 7.2), "estimated by building use; no OSM height/levels tag"


def road_width(tags: dict[str, str]) -> tuple[float, str]:
    highway = tags.get("highway", "")
    default = {
        "motorway": 18.0, "motorway_link": 9.0, "trunk": 16.0, "trunk_link": 9.0,
        "primary": 13.0, "primary_link": 8.0, "secondary": 10.0, "secondary_link": 7.5,
        "tertiary": 8.0, "tertiary_link": 7.0, "unclassified": 6.0, "residential": 6.0,
        "living_street": 5.0, "service": 4.0, "pedestrian": 5.0, "footway": 2.0,
        "path": 2.0, "cycleway": 2.5, "track": 3.0, "steps": 2.0,
    }.get(highway, 4.0)
    tagged = tags.get("width") or tags.get("est_width")
    if tagged:
        m = re.search(r"\d+(?:[.,]\d+)?", tagged)
        if m:
            val = float(m.group(0).replace(",", "."))
            if "ft" in tagged.lower():
                val *= 0.3048
            if 1.0 <= val <= 60.0:
                return round(val, 1), "OSM width tag"
    lanes = re.search(r"\d+(?:\.\d+)?", tags.get("lanes", ""))
    if lanes:
        val = max(2.5, min(55.0, float(lanes.group(0)) * 3.25))
        return round(val, 1), "estimated from OSM lanes × 3.25m"
    return default, "estimated from OSM highway class"


def road_kind(highway: str) -> int:
    if highway in {"motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link"}:
        return 2
    if highway in {"secondary", "secondary_link", "tertiary", "tertiary_link"}:
        return 1
    return 0


def line_coordinates(line: LineString) -> list[list[float]]:
    return [[round(float(x), 2), round(float(y), 2)] for x, y in line.coords]


def bridge_tag(tags: dict[str, str]) -> int:
    return int(tags.get("bridge", "").lower() not in ("", "no", "0", "false") or tags.get("man_made") == "bridge")


def road_lines_from_legacy(legacy: dict[str, Any]) -> list[tuple[LineString, int]]:
    out = []
    for row in legacy.get("roads", []):
        if len(row) != 4 or len(row[3]) < 2:
            continue
        line = LineString(row[3])
        out.append((line, int(row[2])))
    return out


def oriented_lot(poly: Polygon, tags: dict[str, str]) -> tuple[float, float, float, float, float, float] | None:
    rect = poly.minimum_rotated_rectangle
    coords = list(rect.exterior.coords)[:-1]
    if len(coords) != 4:
        return None
    edges = []
    for i in range(4):
        a, b = coords[i], coords[(i + 1) % 4]
        dx, dz = b[0] - a[0], b[1] - a[1]
        edges.append((math.hypot(dx, dz), a, dx, dz))
    longest = max(edges, key=lambda row: row[0])
    width = longest[0]
    depth = max(0.1, min(edge[0] for edge in edges))
    if width < 2 or depth < 2 or width > 800 or depth > 800:
        return None
    yaw = -math.atan2(longest[3], longest[2])
    center = rect.centroid
    building = tags.get("building", "yes")
    h, _source = osm_height(tags, building)
    return (round(center.x, 2), round(center.y, 2), round(width, 1), round(depth, 1), round(yaw, 5), round(h, 1))


def download_pbf(destination: Path) -> tuple[Path, dict[str, str]]:
    destination.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(PBF_URL, headers={"User-Agent": "Quanzhou-v0.3-offline-map/0.3"})
    with urllib.request.urlopen(request, timeout=180) as response:
        last_modified = response.headers.get("Last-Modified", "not supplied")
        data = response.read()
    destination.write_bytes(data)
    return destination, {"httpLastModified": last_modified}


def parse_relation_specs() -> tuple[dict[str, Any], dict[str, Any], set[int]]:
    roots: dict[str, Any] = {}
    child_specs: dict[int, dict[str, Any]] = {}
    api_meta = []
    for district, relation_id in ROOTS.items():
        ways, relations = read_relation_download(relation_id)
        root_rec = relations[relation_id]
        root_geom_ll = build_relation_polygon(root_rec["element"], ways)
        if root_geom_ll.is_empty or not root_geom_ll.is_valid:
            raise RuntimeError(f"Could not assemble district boundary {district} relation {relation_id}")
        roots[district] = project_geom(root_geom_ll)
        child_count = 0
        for rid, rec in relations.items():
            tags = rec["tags"]
            if tags.get("boundary") != "administrative" or tags.get("admin_level") != "8":
                continue
            name = tags.get("name", "").strip()
            child_specs[int(rid)] = {
                "district": district, "name": name, "relationId": rid,
                "element": rec["element"], "tags": tags,
            }
            child_count += 1
        api_meta.append({
            "district": district, "relationId": relation_id,
            "url": OSM_API.format(relation_id), "completeChildAdmin8Relations": child_count,
        })
    member_way_ids = {
        int(member.attrib["ref"])
        for rec in child_specs.values()
        for member in rec["element"].findall("member")
        if member.attrib.get("type") == "way"
    }
    return roots, {"children": child_specs, "meta": {"relations": api_meta}}, member_way_ids


def build_town_boundaries(roots: dict[str, Any], specs: dict[str, Any], member_ways: dict[int, list[tuple[float, float]]]):
    child_records: list[dict[str, Any]] = []
    for rid, rec in specs["children"].items():
        geom_ll = build_relation_polygon(rec["element"], member_ways)
        if geom_ll.is_empty:
            continue
        geom = project_geom(geom_ll)
        if geom.is_empty or not geom.intersects(roots[rec["district"]]):
            continue
        child_records.append({**rec, "geometry": geom})

    # OSM's current Fengze child relation for Donghu has no name tag. Its location
    # and the one-to-one official nine-unit district roster identify the residual.
    expected_names = {town for _group, _district, town in TARGETS}
    known = {rec["name"] for rec in child_records if rec["name"]}
    missing = expected_names - known
    unnamed = [rec for rec in child_records if not rec["name"]]
    if missing == {"东湖街道"} and len(unnamed) == 1 and unnamed[0]["district"] == "丰泽区":
        unnamed[0]["name"] = "东湖街道"
        unnamed[0]["assignedFromRoster"] = True

    towns: list[dict[str, Any]] = []
    issues: list[str] = []
    for group, district, town in TARGETS:
        candidates = [rec for rec in child_records if rec["district"] == district and rec["name"] == town]
        if not candidates:
            issues.append(f"No OSM admin_level=8 boundary for {district} {town}")
            continue
        candidates.sort(key=lambda rec: (rec["geometry"].intersection(roots[district]).area, -rec["relationId"]), reverse=True)
        rec = candidates[0]
        town_geom = rec["geometry"].intersection(roots[district])
        if town_geom.is_empty or town_geom.area <= 0:
            issues.append(f"Empty clipped boundary for {district} {town} relation {rec['relationId']}")
            continue
        towns.append({
            "group": group, "district": district, "town": town,
            "relationId": rec["relationId"], "geometry": clean_polygon(town_geom),
            "nameTagWasMissing": bool(rec.get("assignedFromRoster")),
        })
    if issues:
        raise RuntimeError("Boundary validation failed: " + "; ".join(issues))
    if len(towns) != 36:
        raise RuntimeError(f"Expected 36 town/street boundaries, assembled {len(towns)}")

    extras = []
    for district, name in EXTRA_AREAS:
        matches = [rec for rec in child_records if rec["district"] == district and rec["name"] == name]
        if matches:
            rec = matches[0]
            extras.append({"district": district, "name": name, "relationId": rec["relationId"], "geometry": rec["geometry"]})
    meta = {**specs["meta"], "unmatchedExpectedNames": sorted(expected_names - {t["town"] for t in towns}), "unnamedRosterAssignment": [t["town"] for t in towns if t["nameTagWasMissing"]], "boundaryMemberWaysMissingFromPbf": sorted(set(specs["memberWayIds"]) - set(member_ways))}
    return roots, towns, {"meta": meta, "extras": extras}


class FeatureHandler(osmium.SimpleHandler):
    def __init__(self, add_mask, study_mask, boundary_way_ids: set[int]):
        super().__init__()
        self.add_mask = add_mask
        self.study_mask = study_mask
        self.factory = osmium.geom.WKBFactory()
        self.roads: list[dict[str, Any]] = []
        self.water_polys = []
        self.park_polys = []
        self.lots = []
        self.trees = []
        self.shorelines: list[LineString] = []
        self.boundary_way_ids = boundary_way_ids
        self.boundary_ways: dict[int, list[tuple[float, float]]] = {}
        self.counts = {
            "roadWaysSeen": 0, "roadFragments": 0, "waterwayWaysSeen": 0,
            "coastlineWaysSeen": 0, "waterAreasSeen": 0, "parkAreasSeen": 0,
            "buildingAreasSeen": 0, "treeNodesSeen": 0,
            "roadWidthBySource": {"tagged": 0, "lanes": 0, "estimated": 0},
            "buildingHeightBySource": {"heightTag": 0, "levels": 0, "estimated": 0},
        }

    def node(self, node):
        if node.tags.get("natural") != "tree" or not node.location.valid():
            return
        self.counts["treeNodesSeen"] += 1
        x, z = to_local(node.location.lon, node.location.lat)
        if self.add_mask.covers(Point(x, z)):
            height, source = osm_height(tags_of(node), "tree")
            self.trees.append([round(x, 2), round(z, 2), round(max(2.5, height), 1)])

    def way(self, way):
        if int(way.id) in self.boundary_way_ids:
            coords = []
            for node_ref in way.nodes:
                if node_ref.location.valid():
                    coords.append((float(node_ref.lon), float(node_ref.lat)))
            if len(coords) >= 2:
                self.boundary_ways[int(way.id)] = coords
        tags = tags_of(way)
        highway = tags.get("highway")
        waterway = tags.get("waterway")
        coastline = tags.get("natural") == "coastline"
        if not highway and waterway not in {"river", "canal", "stream", "ditch", "drain", "tidal_channel"} and not coastline:
            return
        if highway in {"construction", "proposed", "abandoned", "raceway", "corridor"} or tags.get("area") == "yes":
            highway = None
        if not highway and waterway not in {"river", "canal", "stream", "ditch", "drain", "tidal_channel"} and not coastline:
            return
        try:
            geom = project_geom(load_wkb(self.factory.create_linestring(way)))
        except Exception:
            return
        if not geom.intersects(self.add_mask):
            return
        if highway:
            self.counts["roadWaysSeen"] += 1
            clipped = geom.intersection(self.add_mask)
            width, width_src = road_width(tags)
            if width_src == "OSM width tag":
                self.counts["roadWidthBySource"]["tagged"] += 1
            elif width_src.startswith("estimated from OSM lanes"):
                self.counts["roadWidthBySource"]["lanes"] += 1
            else:
                self.counts["roadWidthBySource"]["estimated"] += 1
            for line in parts(clipped, "LineString"):
                if len(line.coords) < 2 or line.length < 1:
                    continue
                self.roads.append({
                    "wayId": int(way.id), "width": width, "class": road_kind(highway),
                    "highway": highway, "bridge": bridge_tag(tags), "line": line,
                })
                self.counts["roadFragments"] += 1
        if waterway in {"river", "canal", "stream", "ditch", "drain", "tidal_channel"}:
            self.counts["waterwayWaysSeen"] += 1
            width, _source = road_width({"highway": "path"})
            water_width_tag = tags.get("width") or tags.get("est_width")
            if water_width_tag:
                m = re.search(r"\d+(?:[.,]\d+)?", water_width_tag)
                width = float(m.group(0).replace(",", ".")) if m else width
            else:
                width = {"river": 18.0, "canal": 8.0, "tidal_channel": 12.0, "stream": 3.5, "ditch": 1.8, "drain": 1.5}[waterway]
            clipped = geom.intersection(self.add_mask)
            for line in parts(clipped, "LineString"):
                if line.length > 2:
                    self.water_polys.append(line.buffer(max(0.8, width / 2), cap_style="flat", join_style="round"))
        if coastline:
            self.counts["coastlineWaysSeen"] += 1
            clipped = geom.intersection(self.add_mask)
            for line in parts(clipped, "LineString"):
                if line.length < 5:
                    continue
                # Keep the measured shoreline as a line. OSM coastline direction
                # and a local city polygon are not enough to safely infer all sea
                # faces, so no broad open-sea fill is synthesized here.
                self.shorelines.append(line)

    def area(self, area):
        tags = tags_of(area)
        building = tags.get("building")
        natural = tags.get("natural")
        waterway = tags.get("waterway")
        landuse = tags.get("landuse")
        leisure = tags.get("leisure")
        is_building = building and building not in {"no", "roof", "construction"} and tags.get("building:part") != "yes"
        is_water = natural == "water" or waterway == "riverbank" or landuse in {"reservoir", "basin"} or tags.get("water") in {"lake", "reservoir", "river", "canal", "pond", "oxbow", "lagoon", "bay", "tidal_channel"}
        is_park = leisure in {"park", "garden", "playground", "recreation_ground", "nature_reserve"} or landuse in {"grass", "forest", "meadow", "recreation_ground", "orchard"} or natural in {"wood", "grassland", "heath"}
        if not (is_building or is_water or is_park):
            return
        try:
            geom = project_geom(load_wkb(self.factory.create_multipolygon(area)))
        except Exception:
            return
        if not geom.intersects(self.add_mask):
            return
        if is_building:
            self.counts["buildingAreasSeen"] += 1
            for poly in parts(geom, "Polygon"):
                if poly.centroid.is_empty or not self.add_mask.covers(poly.centroid):
                    continue
                lot = oriented_lot(poly, tags)
                if lot:
                    h_source = "height" if tags.get("height") else ("levels" if tags.get("building:levels") else "estimated")
                    self.counts["buildingHeightBySource"][{"height": "heightTag", "levels": "levels", "estimated": "estimated"}[h_source]] += 1
                    self.lots.append(list(lot))
        elif is_water:
            self.counts["waterAreasSeen"] += 1
            clipped = clean_polygon(geom.intersection(self.add_mask))
            if not clipped.is_empty:
                self.water_polys.append(clipped)
        elif is_park:
            self.counts["parkAreasSeen"] += 1
            clipped = clean_polygon(geom.intersection(self.add_mask))
            if not clipped.is_empty:
                self.park_polys.append(clipped)


def safe_geom_union(items: list):
    usable = [g for g in items if g is not None and not g.is_empty]
    if not usable:
        return GeometryCollection()
    out = unary_union(usable)
    return clean_polygon(out)


def legacy_water_polygons(legacy: dict[str, Any]) -> list:
    geoms = []
    for feature in legacy.get("water", []):
        try:
            rings = feature
            if not rings or len(rings[0]) < 4:
                continue
            geoms.append(Polygon(rings[0], rings[1:]))
        except Exception:
            continue
    return geoms


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pbf", type=Path, help="Use an already downloaded Geofabrik Fujian PBF")
    parser.add_argument("--snapshot-last-modified", default=None, help="Verified HTTP Last-Modified value for --pbf")
    parser.add_argument("--no-download", action="store_true", help="Fail if --pbf was not supplied")
    args = parser.parse_args()

    if len(TARGETS) != 36:
        raise SystemExit("Internal roster error. Expected 36 target towns/street areas")
    if not LEGACY_REGION.exists():
        raise SystemExit(f"Missing read-only baseline: {LEGACY_REGION}")
    legacy = json.loads(LEGACY_REGION.read_text(encoding="utf-8"))

    roots, relation_specs, boundary_way_ids = parse_relation_specs()
    relation_specs["memberWayIds"] = boundary_way_ids
    study_mask = clean_polygon(unary_union(list(roots.values())))
    study_buffer = study_mask.buffer(350.0)
    legacy_rect = box(-2380.0, -5650.0, 10800.0, 1250.0)
    add_mask = clean_polygon(study_buffer.difference(legacy_rect))
    if add_mask.is_empty:
        raise SystemExit("Incremental mask is empty after subtracting the conservative v0.2 legacy extent")
    min_x, min_z, max_x, max_z = study_buffer.bounds

    if args.pbf:
        pbf = args.pbf.resolve()
        pbf_http = {"httpLastModified": args.snapshot_last_modified or "provided local file; fetch date not asserted"}
    elif args.no_download:
        raise SystemExit("--no-download requires --pbf")
    else:
        pbf, pbf_http = download_pbf(Path(tempfile.gettempdir()) / "qz-osm" / "fujian-latest.osm.pbf")
    sha = hashlib.sha256(pbf.read_bytes()).hexdigest()

    handler = FeatureHandler(add_mask, study_mask, boundary_way_ids)
    handler.apply_file(str(pbf), locations=True, idx="flex_mem")
    roots, towns, boundary_info = build_town_boundaries(roots, relation_specs, handler.boundary_ways)

    water_union = safe_geom_union(handler.water_polys)
    water_precision_stats: dict[str, int] = {}
    water = polygon_rings(water_union, water_precision_stats)
    parks_union = safe_geom_union(handler.park_polys)
    park_precision_stats: dict[str, int] = {}
    parks = polygon_rings(parks_union, park_precision_stats)

    roads = [[r["width"], r["class"], r["bridge"], line_coordinates(r["line"])] for r in handler.roads]
    lots = handler.lots
    trees = handler.trees
    shorelines = [line_coordinates(line) for line in handler.shorelines]

    boundary_rows = []
    for district, geom in roots.items():
        boundary_rows.append({
            "name": district, "district": district, "adminLevel": 6,
            "osmRelationId": ROOTS[district], "rings": boundary_rings(geom),
        })
    town_lookup = {(town["district"], town["town"]): town for town in towns}
    for group, district, town in TARGETS:
        rec = town_lookup[(district, town)]
        boundary_rows.append({
            "name": town, "district": district, "group": group, "adminLevel": 8,
            "osmRelationId": rec["relationId"], "rings": boundary_rings(rec["geometry"]),
        })
    for extra in boundary_info["extras"]:
        boundary_rows.append({
            "name": extra["name"], "district": extra["district"], "adminLevel": 8,
            "osmRelationId": extra["relationId"], "rings": boundary_rings(extra["geometry"]),
            "includedIn36TownRoster": False,
        })

    base = {
        "credit": "© OpenStreetMap contributors · ODbL 1.0",
        "origin": list(ORIGIN),
        "bounds": [round(min_x, 2), round(min_z, 2), round(max_x, 2), round(max_z, 2)],
        "roads": roads,
        "water": water,
        "parks": parks,
        "lots": lots,
        "trees": trees,
        "boundaries": boundary_rows,
        "shorelines": shorelines,
    }
    base_path = OUT / "base.json"
    base_path.write_text(json.dumps(base, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    old_water = legacy_water_polygons(legacy)
    water_serialized_valid = True
    water_bad_indices: list[int] = []
    water_short_rings: list[int] = []
    for i, rings in enumerate(water):
        if not rings or any(len(ring) < 4 or len(set(map(tuple, ring))) < 4 or ring[0] != ring[-1] for ring in rings):
            water_serialized_valid = False
            water_short_rings.append(i)
            continue
        polygon = Polygon(rings[0], rings[1:])
        if not polygon.is_valid or polygon.is_empty:
            water_serialized_valid = False
            water_bad_indices.append(i)

    parks_serialized_valid = True
    for rings in parks:
        if not rings or any(len(ring) < 4 or len(set(map(tuple, ring))) < 4 or ring[0] != ring[-1] for ring in rings):
            parks_serialized_valid = False
            break
        if not Polygon(rings[0], rings[1:]).is_valid:
            parks_serialized_valid = False
            break
    water_area_before_m2 = sum(poly.area for poly in parts(water_union, "Polygon"))
    water_area_serialized_m2 = sum(Polygon(rings[0], rings[1:]).area for rings in water if rings)
    water_area_delta_pct = abs(water_area_serialized_m2 - water_area_before_m2) / max(water_area_before_m2, 1.0) * 100

    legacy_water_invalid = []
    for i, poly in enumerate(old_water):
        if poly.is_empty or not poly.is_valid:
            legacy_water_invalid.append(i)
    new_water_polys = [Polygon(rings[0], rings[1:]) for rings in water if rings]
    combined_water_union = clean_polygon(unary_union(old_water + new_water_polys))
    combined_water_valid = not combined_water_union.is_empty and combined_water_union.is_valid

    old_roads = road_lines_from_legacy(legacy)
    new_roads = [(r["line"], r["bridge"]) for r in handler.roads]
    old_lots = [Point(float(lot[0]), float(lot[1])) for lot in legacy.get("lots", []) if len(lot) >= 2]
    old_parks = legacy.get("parks", [])

    place_rows = []
    place_files_found = 0
    for group in ("fz", "lc", "jn", "js"):
        places_path = OUT.parent / group / "places.json"
        if not places_path.exists():
            continue
        place_files_found += 1
        places = json.loads(places_path.read_text(encoding="utf-8"))
        for place in places:
            lon, lat = float(place["lon"]), float(place["lat"])
            x, z = to_local(lon, lat)
            pt = Point(x, z)
            key = (str(place.get("district", "")), str(place.get("town", "")))
            town_rec = town_lookup.get(key)
            town_geom = town_rec["geometry"] if town_rec else GeometryCollection()
            distance_to_town = town_geom.distance(pt) if not town_geom.is_empty else float("inf")
            nearby_roads = [(line.distance(pt), bridge) for line, bridge in (old_roads + new_roads) if line.distance(pt) < 2000]
            nearest = min(nearby_roads, default=(None, 0), key=lambda row: row[0])
            yaw = float(place.get("yaw", 0))
            door = place.get("door", [0, 0])
            u, v = float(door[0]), float(door[1])
            door_x = x + u * math.cos(yaw) + v * math.sin(yaw)
            door_z = z - u * math.sin(yaw) + v * math.cos(yaw)
            door_pt = Point(door_x, door_z)
            door_nearest = min((line.distance(door_pt) for line, _bridge in (old_roads + new_roads)), default=None)
            place_rows.append({
                "group": group, "id": place.get("id"), "name": place.get("name"),
                "district": key[0], "town": key[1], "x": round(x, 2), "z": round(z, 2),
                "insideTownBoundary": bool(town_rec and town_geom.covers(pt)),
                "townBoundaryDistanceM": round(distance_to_town, 1) if math.isfinite(distance_to_town) else None,
                "withinMapBounds": min_x <= x <= max_x and min_z <= z <= max_z,
                "inMappedWater": bool(water_union.covers(pt)),
                "nearestMappedRoadDistanceM": round(nearest[0], 1) if nearest[0] is not None else None,
                "doorXZ": [round(door_x, 2), round(door_z, 2)],
                "doorInsideTownBoundary": bool(town_rec and town_geom.covers(door_pt)),
                "doorInMappedWater": bool(water_union.covers(door_pt)),
                "doorNearestMappedRoadDistanceM": round(door_nearest, 1) if door_nearest is not None else None,
            })

    road_water_overlaps = []
    for record in handler.roads:
        overlap = record["line"].intersection(water_union)
        if overlap.length > 4:
            road_water_overlaps.append({
                "osmWayId": record["wayId"], "bridgeTag": bool(record["bridge"]),
                "highway": record["highway"], "roadClass": record["class"], "widthM": record["width"],
                "overlapMeters": round(overlap.length, 1),
                "sampleXZ": [round(overlap.representative_point().x, 2), round(overlap.representative_point().y, 2)],
            })

    coverage_rows = []
    new_road_length_all = sum(line.length for line, _bridge in new_roads)
    for group, district, town in TARGETS:
        geom = town_lookup[(district, town)]["geometry"]
        legacy_len = sum(line.intersection(geom).length for line, _bridge in old_roads if line.intersects(geom))
        new_len = sum(line.intersection(geom).length for line, _bridge in new_roads if line.intersects(geom))
        legacy_ways = sum(1 for line, _bridge in old_roads if line.intersects(geom) and line.intersection(geom).length > 1)
        new_way_ids = {r["wayId"] for r in handler.roads if r["line"].intersects(geom) and r["line"].intersection(geom).length > 1}
        bridge_ids = {r["wayId"] for r in handler.roads if r["bridge"] and r["line"].intersects(geom)}
        buildings = sum(1 for lot in lots if geom.covers(Point(lot[0], lot[1])))
        old_buildings = sum(1 for point in old_lots if geom.covers(point))
        coverage_rows.append({
            "group": group, "district": district, "town": town,
            "adminRelationId": town_lookup[(district, town)]["relationId"],
            "adminBoundaryAreaKm2": round(geom.area / 1_000_000, 3),
            "legacyRoadWaysIntersecting": legacy_ways,
            "newOsmRoadWaysIntersecting": len(new_way_ids),
            "mergedMappedRoadLengthKm": round((legacy_len + new_len) / 1000, 2),
            "newBridgeWaysIntersecting": len(bridge_ids),
            "legacyMappedBuildingCenters": old_buildings,
            "newOsmBuildingFootprints": buildings,
            "coverageStatus": "road geometry present" if legacy_len + new_len > 1000 else "sparse road geometry",
        })

    bridge_way_ids = sorted({r["wayId"] for r in handler.roads if r["bridge"]})
    report = {
        "scope": "36 target street/town areas across Fengze, Licheng and Jinjiang",
        "coordinate": {"crs": "WGS84 source; local project coordinates per v0.3 agreement", "origin": list(ORIGIN), "xFormula": "(lon - 118.5865803) * 101020", "zFormula": "(24.9153194 - lat) * 110770", "approximationNote": "local equirectangular approximation; distortion grows with distance from origin"},
        "legacyExclusion": {"source": "v0.2/public/region.json", "policy": "new renderable features are clipped outside the conservative legacy X/Z envelope [-2380,-5650,10800,1250] to avoid duplicates; OSM town boundaries remain full-area metadata"},
        "counts": {
            "targetTownBoundaries": len(towns), "boundaryRows": len(boundary_rows),
            "roads": len(roads), "roadWaysIntersectingBase": len({r["wayId"] for r in handler.roads}),
            "bridgedRoadWays": len(bridge_way_ids), "waterPolygons": len(water),
            "parkPolygons": len(parks), "buildingFootprints": len(lots),
            "naturalTreeNodes": len(trees), "shorelineFragments": len(shorelines),
            "shorelineLengthKm": round(sum(line.length for line in handler.shorelines) / 1000, 2),
            "newMappedRoadLengthKm": round(new_road_length_all / 1000, 2),
        },
        "extraction": handler.counts,
        "coverageByTown": coverage_rows,
        "districtRelations": boundary_info["meta"]["relations"],
        "knownBoundaryCaveats": [
            "The OSM admin_level=8 relation within Fengze assigned to Donghu Street has no name tag. It is matched as the sole unnamed child relation against the official nine-unit district roster.",
            "Quanzhou / Jinjiang current administrative names are verified against the v0.3 roster. Extra development-zone relations are kept as separately named boundary rows and are excluded from the 36-town count.",
            "OSM road widths and most building heights are estimates where the OSM tags do not provide a metric value. Feature geometry remains traced from OSM ways/areas.",
            "Road features and polygons deliberately exclude the old v0.2 rectangular data envelope. The merged map is expected to use v0.2 content there.",
            "Open sea remains intentionally unfilled because safe land/sea classification could not be established for every coastal segment. Exact OSM coastline lines remain available in base.shorelines."
        ],
        "waterAreaStats": {
            "mappedWaterAreaKm2": round(sum(poly.area for poly in parts(water_union, "Polygon")) / 1_000_000, 3),
            "largestMappedWaterPolygonKm2": round(max((poly.area for poly in parts(water_union, "Polygon")), default=0) / 1_000_000, 3),
            "openSeaSynthesis": "none; coastline is line-only",
        },
        "waterGeometryAtSerializedPrecision": {
            "valid": water_serialized_valid,
            "invalidIndices": water_bad_indices,
            "shortOrCollapsedRingIndices": water_short_rings,
            "precision": "0.001 local metre with GEOS buffer(0) repair after quantisation",
            "repairStats": water_precision_stats,
            "areaBeforeM2": round(water_area_before_m2, 3),
            "areaAfterM2": round(water_area_serialized_m2, 3),
            "areaDeltaPercent": round(water_area_delta_pct, 6),
        },
        "parkGeometryAtSerializedPrecision": {
            "valid": parks_serialized_valid,
            "repairStats": park_precision_stats,
        },
        "placesAnchorAudit": {
            "filesFound": place_files_found, "placeCount": len(place_rows),
            "withinMapBounds": sum(1 for row in place_rows if row["withinMapBounds"]),
            "insideDeclaredTownBoundary": sum(1 for row in place_rows if row["insideTownBoundary"]),
            "within100mOfDeclaredTownBoundary": sum(1 for row in place_rows if row["townBoundaryDistanceM"] is not None and row["townBoundaryDistanceM"] <= 100),
            "inMappedWater": sum(1 for row in place_rows if row["inMappedWater"]),
            "doorLandingsInMappedWater": sum(1 for row in place_rows if row["doorInMappedWater"]),
            "unmatchedSpecialPlaceTowns": sorted({row["town"] for row in place_rows if row["town"] and row["town"] not in {t["town"] for t in towns}}),
            "rows": place_rows,
        },
        "roadWaterOverlapAudit": {
            "roadFragmentsWithMoreThan4mWaterOverlap": len(road_water_overlaps),
            "bridgedRoadFragments": sum(1 for row in road_water_overlaps if row["bridgeTag"]),
            "untaggedRoadFragments": sum(1 for row in road_water_overlaps if not row["bridgeTag"]),
            "untaggedClass2RoadFragments": sum(1 for row in road_water_overlaps if not row["bridgeTag"] and row["roadClass"] == 2),
            "rows": road_water_overlaps,
        },
        "combinedWaterGeometry": {
            "legacyWaterFeatures": len(old_water), "newWaterFeatures": len(water),
            "legacyInvalidIndividualIndices": legacy_water_invalid,
            "newInvalidIndividualIndices": water_bad_indices,
            "unionIsValid": combined_water_valid,
            "unionAreaKm2": round(combined_water_union.area / 1_000_000, 3) if not combined_water_union.is_empty else 0,
        },
    }
    (OUT / "coverage.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    source_manifest = {
        "generatedBy": "build_base.py",
        "dataLicense": "Open Database License 1.0 (ODbL-1.0)",
        "attribution": "© OpenStreetMap contributors",
        "sources": [
            {
                "id": "geofabrik-fujian-pbf", "publisher": "Geofabrik GmbH / OpenStreetMap contributors",
                "url": PBF_URL, "format": "OSM PBF", "sizeBytes": pbf.stat().st_size,
                "sha256": sha, "httpLastModified": pbf_http["httpLastModified"],
                "license": "ODbL-1.0", "usedFor": ["roads", "waterway lines", "coastline ways", "water areas", "parks/green landuse", "building footprints", "natural=tree nodes"],
            },
            {
                "id": "osm-administrative-relations", "publisher": "OpenStreetMap contributors",
                "urlTemplate": OSM_API, "relationIds": list(ROOTS.values()),
                "townBoundaryRelationIds": {rec["town"]: rec["relationId"] for rec in towns},
                "separatelyRecordedDevelopmentZoneRelationIds": {rec["name"]: rec["relationId"] for rec in boundary_info["extras"]},
                "license": "ODbL-1.0", "usedFor": ["three district outer boundaries", "36 target admin_level=8 boundaries", "two separately recorded development-zone boundaries"],
                "privacyHandling": "API XML is parsed in memory. Raw responses and OSM contributor names/user IDs are not written to project files.",
            },
        ],
        "featureDerivations": {
            "roads": "OSM highway ways clipped to the expansion area; line node coordinates preserved. Width uses OSM width/lanes tags when present, then highway-class estimates. bridge flag follows OSM bridge/man_made tags.",
            "water": "OSM water multipolygons and narrow buffered OSM waterway lines. River/stream widths are estimates when width tags are absent. Open sea is intentionally left unfilled.",
            "shorelines": "OSM natural=coastline lines. Segments are exposed separately as an additional base field.",
            "parks": "OSM mapped park, garden, recreation, grass, forest and natural green polygons.",
            "lots": "OSM building footprints converted to minimum rotated rectangles for the existing Area format. Width/depth/rotation are measured from the OSM footprint. Heights use height or building:levels tags when available, otherwise a building-use estimate.",
            "trees": "Only mapped OSM natural=tree points are included. No tree grid is synthesized.",
            "boundaries": "Outlines from current OSM administrative relations. The one unnamed Fengze admin_level=8 child is assigned to Donghu Street by roster residual."
        },
        "coordinate": report["coordinate"],
        "coverageNote": "coverage.json contains per-town mapped OSM road-way length and legacy baseline contribution. A nonzero road length is a mapped-network presence check, not proof of complete ground truth.",
    }
    (OUT / "sources.json").write_text(json.dumps(source_manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    boundary_valid = all(row["rings"] and all(len(ring) >= 4 and ring[0] == ring[-1] for ring in row["rings"]) for row in boundary_rows)
    boundaries_in_bounds = all(
        min_x - 1 <= point[0] <= max_x + 1 and min_z - 1 <= point[1] <= max_z + 1
        for row in boundary_rows for ring in row["rings"] for point in ring
    )
    finite = all(math.isfinite(float(v)) for road in roads for v in (road[0], road[1], road[2]))
    finite = finite and all(math.isfinite(float(v)) for lot in lots for v in lot)
    valid_rows = all(row["mergedMappedRoadLengthKm"] > 0 for row in coverage_rows)
    checks = {
        "requiredTopLevelKeys": all(k in base for k in ("credit", "origin", "bounds", "roads", "water", "parks", "lots", "trees")),
        "wgs84OriginMatchesAgreement": base["origin"] == list(ORIGIN),
        "boundsAreOrdered": min_x < max_x and min_z < max_z,
        "all36TownBoundariesPresent": len(towns) == 36,
        "allBoundaryRingsClosedAndNonempty": boundary_valid,
        "boundaryRingsUseSameLocalFrameAsBounds": boundaries_in_bounds,
        "waterPolygonsValidAtSerializedPrecision": water_serialized_valid,
        "parksValidAtSerializedPrecision": parks_serialized_valid,
        "noCollapsedWaterRings": len(water_short_rings) == 0,
        "mappedWaterAreaPreservedWithin1Percent": water_area_delta_pct < 1.0,
        "legacyAndNewWaterFeaturesValid": not legacy_water_invalid and water_serialized_valid,
        "legacyPlusNewWaterUnionValid": combined_water_valid,
        "baseHasRoads": len(roads) > 0,
        "baseHasWaterAndShoreline": len(water) > 0 and len(shorelines) > 0,
        "baseHasMappedBuildings": len(lots) > 0,
        "numericFeatureValuesFinite": finite,
        "all36HaveMergedMappedRoadGeometry": valid_rows,
        "allAvailablePlaceAnchorsInsideBounds": all(row["withinMapBounds"] for row in place_rows) and place_files_found == 4,
        "noSyntheticOpenSeaFill": True,
        "oldRegionWasReadOnly": True,
    }
    validation = {
        "passed": all(checks.values()), "checks": checks,
        "baseBytes": base_path.stat().st_size,
        "counts": report["counts"],
        "waterGeometryAtSerializedPrecision": report["waterGeometryAtSerializedPrecision"],
        "roadwaySampleStats": {
            "all36MergedMappedRoadLengthKmMin": min(r["mergedMappedRoadLengthKm"] for r in coverage_rows),
            "all36MergedMappedRoadLengthKmMax": max(r["mergedMappedRoadLengthKm"] for r in coverage_rows),
            "townsWithNewOsmRoads": sum(1 for r in coverage_rows if r["newOsmRoadWaysIntersecting"] > 0),
        },
        "placeAnchorStats": {
            "filesFound": place_files_found, "places": len(place_rows),
            "insideTownBoundary": sum(1 for row in place_rows if row["insideTownBoundary"]),
            "within100mOfTownBoundary": sum(1 for row in place_rows if row["townBoundaryDistanceM"] is not None and row["townBoundaryDistanceM"] <= 100),
            "withinMapBounds": sum(1 for row in place_rows if row["withinMapBounds"]),
            "inMappedWater": sum(1 for row in place_rows if row["inMappedWater"]),
            "doorLandingsInMappedWater": sum(1 for row in place_rows if row["doorInMappedWater"]),
            "nearestRoadDistanceMMax": max((row["nearestMappedRoadDistanceM"] for row in place_rows if row["nearestMappedRoadDistanceM"] is not None), default=None),
        },
        "roadWaterOverlapStats": {
            "fragmentsOver4m": len(road_water_overlaps),
            "bridgeTagged": sum(1 for row in road_water_overlaps if row["bridgeTag"]),
            "notTaggedBridge": sum(1 for row in road_water_overlaps if not row["bridgeTag"]),
            "notTaggedMajorClass2": sum(1 for row in road_water_overlaps if not row["bridgeTag"] and row["roadClass"] == 2),
            "notTaggedBridgeTotalOverlapKm": round(sum(row["overlapMeters"] for row in road_water_overlaps if not row["bridgeTag"]) / 1000, 3),
        },
        "combinedWaterGeometry": report["combinedWaterGeometry"],
    }
    (OUT / "validation.json").write_text(json.dumps(validation, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if not validation["passed"]:
        raise SystemExit("Validation failed. See validation.json")
    print(json.dumps({"result": "ok", "output": str(base_path), "baseBytes": validation["baseBytes"], "counts": report["counts"], "all36TownLengthKmMin": validation["roadwaySampleStats"]["all36MergedMappedRoadLengthKmMin"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
