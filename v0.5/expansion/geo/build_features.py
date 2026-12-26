#!/usr/bin/env python3
"""Build v0.4 streets and building footprints from a Fujian OSM PBF.

The PBF is streamed from a local file. Town clipping boundaries are copied
verbatim from v0.3/expansion/geo/base.json into this directory's base.json.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import osmium
from shapely import wkb
from shapely.geometry import GeometryCollection, LineString, MultiPolygon, Point, Polygon
from shapely.ops import linemerge, transform, unary_union
from shapely.strtree import STRtree

HERE = Path(__file__).resolve().parent
ORIGIN = (118.5865803, 24.9153194)
SCALE_X = 101020.0
SCALE_Z = 110770.0
TARGET_GROUPS = {
    "丰泽街道": "fz", "泉秀街道": "fz", "东湖街道": "fz", "北峰街道": "fz",
    "华大街道": "fz", "城东街道": "fz", "临海街道": "fz",
    "开元街道": "lc", "鲤中街道": "lc", "海滨街道": "lc", "江南街道": "lc",
    "浮桥街道": "lc", "金龙街道": "lc", "常泰街道": "lc",
    "青阳街道": "jn", "西园街道": "jn", "罗山街道": "jn", "新塘街道": "jn",
    "灵源街道": "jn", "池店镇": "jn", "西滨镇": "jn", "紫帽镇": "jn",
    "磁灶镇": "js", "内坑镇": "js", "东石镇": "js", "永和镇": "js",
    "英林镇": "js", "龙湖镇": "js",
}
WATERWAY_TAGS = {"river", "canal", "stream", "ditch", "drain", "tidal_channel", "riverbank"}
EXCLUDED_HIGHWAY = {"construction", "proposed", "abandoned", "raceway", "corridor", "no"}
ROAD_CLASS_DEFAULTS = {
    "motorway": 18.0, "motorway_link": 9.0, "trunk": 16.0, "trunk_link": 9.0,
    "primary": 13.0, "primary_link": 8.0, "secondary": 10.0, "secondary_link": 7.5,
    "tertiary": 8.0, "tertiary_link": 7.0, "unclassified": 6.0, "residential": 6.0,
    "living_street": 5.0, "service": 4.0, "pedestrian": 5.0, "footway": 2.0,
    "path": 2.0, "cycleway": 2.5, "track": 3.0, "steps": 2.0, "bridleway": 2.0,
}
BUILDING_DEFAULTS = {
    "house": 6.8, "detached": 6.8, "residential": 9.3, "apartments": 15.5,
    "commercial": 10.0, "retail": 8.5, "industrial": 9.0, "warehouse": 8.5,
    "school": 10.0, "church": 12.0, "temple": 12.0, "hospital": 13.0,
}
MEANING_TAGS = (
    "name", "building", "building:use", "building:levels", "building:levels:underground",
    "height", "amenity", "shop", "office", "tourism", "industrial", "craft",
    "healthcare", "religion", "historic", "source", "disused", "abandoned", "ruins",
)
MERGE_TAGS = (
    "name", "name:zh", "official_name", "loc_name", "alt_name", "short_name", "ref",
    "highway", "bridge", "tunnel", "layer", "access", "foot", "bicycle",
    "motor_vehicle", "oneway", "service", "surface", "junction", "segregated",
)
WALKABLE_CLASSES = {"footway", "path", "steps", "pedestrian", "bridleway"}
FAST_CLASSES = {"motorway", "motorway_link", "trunk", "trunk_link"}


def to_local(lon: float, lat: float) -> tuple[float, float]:
    return ((lon - ORIGIN[0]) * SCALE_X, (ORIGIN[1] - lat) * SCALE_Z)


def project_geom(geom):
    return transform(lambda x, y, z=None: ((x - ORIGIN[0]) * SCALE_X, (ORIGIN[1] - y) * SCALE_Z), geom)


def tags_dict(obj) -> dict[str, str]:
    return {tag.k: tag.v for tag in obj.tags}


def components(geom, kind: str) -> list:
    if geom is None or geom.is_empty:
        return []
    if geom.geom_type == kind:
        return [geom]
    if hasattr(geom, "geoms"):
        found = []
        for child in geom.geoms:
            found.extend(components(child, kind))
        return found
    return []


def line_parts(geom) -> list[LineString]:
    return [line for line in components(geom, "LineString") if len(line.coords) >= 2 and line.length >= 1.0]


def clean_area(geom):
    if geom is None or geom.is_empty:
        return GeometryCollection()
    if not geom.is_valid:
        geom = geom.buffer(0)
    polys = components(geom, "Polygon")
    if not polys:
        return GeometryCollection()
    merged = unary_union(polys)
    return merged if merged.is_valid else merged.buffer(0)


def local_ring(coords) -> list[list[float]]:
    out = [[round(float(x), 2), round(float(z), 2)] for x, z in coords]
    if out and out[0] != out[-1]:
        out.append(out[0][:])
    return out if len(out) >= 4 else []


def metric_number(value: str) -> float | None:
    match = re.search(r"-?\d+(?:[.,]\d+)?", value.replace(",", "."))
    if not match:
        return None
    number = float(match.group(0))
    lowered = value.lower()
    if "ft" in lowered or "feet" in lowered or "foot" in lowered:
        number *= 0.3048
    return number


def building_height(tags: dict[str, str]) -> tuple[float, str]:
    height = metric_number(tags.get("height", ""))
    if height is not None and 1.0 <= height <= 220.0:
        return round(height, 1), "OSM height tag"
    levels = metric_number(tags.get("building:levels", ""))
    if levels is not None and 1.0 <= levels <= 70.0:
        return round(levels * 3.1 + 0.8, 1), "estimated from building:levels × 3.1m + 0.8m roof"
    building = tags.get("building", "yes")
    return BUILDING_DEFAULTS.get(building, 7.2), "estimated by building use; no usable height or levels tag"


def road_width(tags: dict[str, str]) -> tuple[float, str]:
    tagged = tags.get("width") or tags.get("est_width")
    if tagged:
        value = metric_number(tagged)
        if value is not None and 1.0 <= value <= 60.0:
            return round(value, 1), "OSM width tag"
    lane_match = re.search(r"\d+(?:\.\d+)?", tags.get("lanes", ""))
    if lane_match:
        value = max(2.5, min(55.0, float(lane_match.group(0)) * 3.25))
        return round(value, 1), "estimated from OSM lanes × 3.25m"
    highway = tags.get("highway", "")
    return ROAD_CLASS_DEFAULTS.get(highway, 4.0), "estimated from OSM highway class"


def bridge_value(tags: dict[str, str]) -> bool:
    return tags.get("bridge", "").lower() not in {"", "no", "0", "false"} or tags.get("man_made") == "bridge"


def street_role(tags: dict[str, str]) -> str:
    highway = tags.get("highway", "")
    if highway in FAST_CLASSES:
        return "expressway-or-ramp"
    if tags.get("bridge") not in {None, "", "no", "0", "false"} or tags.get("tunnel") not in {None, "", "no", "0", "false"} or tags.get("layer", "0") not in {"", "0"}:
        return "grade-separated-road-see-structure-tags"
    if highway in WALKABLE_CLASSES:
        return "pedestrian-way-by-OSM-class"
    if highway == "cycleway":
        return "cycleway"
    if highway == "track":
        return "track"
    if highway in {"residential", "living_street", "service", "unclassified", "road", "tertiary", "tertiary_link", "secondary", "secondary_link", "primary", "primary_link"}:
        return "road-walkability-not-guaranteed"
    return "other-highway-class-review-tags"


def group_boundary_rings(base: dict[str, Any]) -> tuple[list[str], list, dict[str, dict[str, Any]]]:
    by_name = {str(row.get("name", "")): row for row in base.get("boundaries", [])}
    names = list(TARGET_GROUPS)
    geoms = []
    for town in names:
        row = by_name.get(town)
        if not row:
            raise RuntimeError(f"Copied base.json is missing town boundary {town}")
        polygons = [Polygon(ring) for ring in row.get("rings", []) if len(ring) >= 4]
        geom = clean_area(unary_union(polygons))
        if geom.is_empty or not geom.is_valid or geom.area <= 0:
            raise RuntimeError(f"Invalid copied town boundary {town}")
        geoms.append(geom)
    return names, geoms, by_name


def line_fingerprint(line: LineString) -> str:
    normalized = line.normalize()
    data = wkb.dumps(normalized, hex=False, output_dimension=2)
    return hashlib.sha1(data).hexdigest()


class PbfHandler(osmium.SimpleHandler):
    def __init__(self, names: list[str], town_geoms: list, town_tree: STRtree):
        super().__init__()
        self.names = names
        self.town_geoms = town_geoms
        self.town_tree = town_tree
        self.factory = osmium.geom.WKBFactory()
        self.road_records: list[dict[str, Any]] = []
        self.building_records: list[dict[str, Any]] = []
        self.counters = Counter()

    def way(self, way):
        tags = tags_dict(way)
        if not tags.get("name"):
            for key in ("name:zh", "official_name", "loc_name", "short_name", "alt_name"):
                if tags.get(key):
                    tags["name"] = tags[key]
                    break
        highway = tags.get("highway", "")
        if not highway or highway in EXCLUDED_HIGHWAY or tags.get("area") == "yes":
            if tags.get("waterway") in WATERWAY_TAGS:
                self.counters["waterwayWaysSeenButNotStreetRecords"] += 1
            return
        if "waterway" in tags:
            self.counters["highwayWaysAlsoTaggedWaterway"] += 1
        coords = []
        for node in way.nodes:
            if not node.location.valid():
                continue
            coords.append(to_local(float(node.lon), float(node.lat)))
        if len(coords) < 2:
            self.counters["roadsMissingTwoValidNodeCoordinates"] += 1
            return
        try:
            line = LineString(coords)
        except Exception:
            self.counters["roadsInvalidSourceLine"] += 1
            return
        if line.is_empty or not line.is_valid or line.length < 1.0:
            self.counters["roadsShortOrInvalidSourceLine"] += 1
            return
        self.counters["highwayWaysSeen"] += 1
        for idx in self.town_tree.query(line):
            town_index = int(idx)
            town_geom = self.town_geoms[town_index]
            if not line.intersects(town_geom):
                continue
            try:
                clipped = line.intersection(town_geom)
            except Exception:
                self.counters["roadClipFailures"] += 1
                continue
            for part_idx, part in enumerate(line_parts(clipped)):
                self.road_records.append({
                    "town": self.names[town_index], "wayId": int(way.id), "tags": tags,
                    "line": part, "piece": part_idx,
                })

    def area(self, area):
        tags = tags_dict(area)
        building = tags.get("building", "")
        if not building or building in {"no", "roof", "construction"} or tags.get("building:part") == "yes":
            return
        self.counters["buildingAreasSeen"] += 1
        try:
            raw = self.factory.create_multipolygon(area)
            raw_bytes = bytes.fromhex(raw) if isinstance(raw, str) else raw
            geom = project_geom(wkb.loads(raw_bytes))
            geom = clean_area(geom)
        except Exception:
            self.counters["buildingGeometryReadFailures"] += 1
            return
        if geom.is_empty:
            self.counters["buildingGeometryEmpty"] += 1
            return
        object_type = "way" if area.from_way() else "relation"
        object_id = int(area.orig_id())
        polys = sorted(components(geom, "Polygon"), key=lambda poly: (round(poly.centroid.x, 2), round(poly.centroid.y, 2), -poly.area))
        for part_number, poly in enumerate(polys, start=1):
            if poly.area < 4.0:
                self.counters["buildingsTinyAreaFiltered"] += 1
                continue
            rect = poly.minimum_rotated_rectangle
            corners = list(rect.exterior.coords)[:-1]
            if len(corners) != 4:
                self.counters["buildingsBadMinimumRectangle"] += 1
                continue
            edges = []
            for i in range(4):
                ax, az = corners[i]
                bx, bz = corners[(i + 1) % 4]
                dx, dz = bx - ax, bz - az
                edges.append((math.hypot(dx, dz), dx, dz))
            longest = max(edges, key=lambda entry: entry[0])
            shortest = min(edges, key=lambda entry: entry[0])
            width, depth = longest[0], shortest[0]
            if width < 2.0 or depth < 2.0 or width > 800.0 or depth > 800.0:
                self.counters["buildingsDimensionOutlierFiltered"] += 1
                continue
            center = rect.centroid
            representative = poly.representative_point()
            candidates = [int(i) for i in self.town_tree.query(poly) if poly.intersects(self.town_geoms[int(i)])]
            if not candidates:
                continue
            covered = [i for i in candidates if self.town_geoms[i].covers(representative)]
            if covered:
                town_index = min(covered)
                assignment_method = "representative-point"
            else:
                town_index = max(candidates, key=lambda i: (poly.intersection(self.town_geoms[i]).area, -i))
                if poly.intersection(self.town_geoms[town_index]).area < 4.0:
                    self.counters["buildingBoundarySliverFiltered"] += 1
                    continue
                assignment_method = "largest-town-overlap"
            height, height_source = building_height(tags)
            yaw = -math.atan2(longest[2], longest[1])
            source_id = f"{object_type}/{object_id}"
            self.building_records.append({
                "town": self.names[town_index], "objectType": object_type, "objectId": object_id,
                "partNumber": part_number, "tags": tags, "poly": poly,
                "x": round(float(center.x), 2), "z": round(float(center.y), 2),
                "w": round(width, 2), "d": round(depth, 2), "yaw": round(yaw, 6),
                "h": round(height, 1), "heightSource": height_source,
                "sourceId": source_id, "assignmentMethod": assignment_method,
                "assignedTownOverlapM2": round(float(poly.intersection(self.town_geoms[town_index]).area), 2),
            })


def road_group_key(record: dict[str, Any]) -> tuple:
    tags = record["tags"]
    return tuple(tags.get(key, "") for key in MERGE_TAGS)


def serialise_roads(records: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    grouped: dict[tuple[str, tuple], list[dict[str, Any]]] = defaultdict(list)
    for record in records:
        grouped[(record["town"], road_group_key(record))].append(record)
    streets: list[dict[str, Any]] = []
    attributes: list[dict[str, Any]] = []
    width_sources = Counter()
    source_way_ids: set[int] = set()
    merged_group_count = 0
    discarded_duplicate_parts = 0
    seen = set()
    for (town, group_key), group in sorted(grouped.items(), key=lambda item: (item[0][0], item[0][1])):
        # Merge contiguous OSM ways with identical access/structure/name tags.
        by_fingerprint: dict[str, dict[str, Any]] = {}
        for item in group:
            fingerprint = line_fingerprint(item["line"])
            key = (town, int(item["wayId"]), fingerprint)
            if key in seen:
                discarded_duplicate_parts += 1
                continue
            seen.add(key)
            by_fingerprint[fingerprint + f":{item['wayId']}"] = item
        clean = list(by_fingerprint.values())
        if not clean:
            continue
        source_lines = [row["line"] for row in clean]
        source_tree = STRtree(source_lines)
        network = unary_union(source_lines)
        try:
            merged = linemerge(network)
        except Exception:
            merged = network
        out_lines = sorted(line_parts(merged), key=lambda line: (round(line.bounds[0], 2), round(line.bounds[1], 2), round(line.length, 2), line_fingerprint(line)))
        if len(out_lines) < len(source_lines):
            merged_group_count += len(source_lines) - len(out_lines)
        tags = clean[0]["tags"]
        width, width_source = road_width(tags)
        width_sources[width_source] += len(out_lines)
        for line in out_lines:
            points = [[round(float(x), 2), round(float(z), 2)] for x, z in line.coords]
            if len(points) < 2 or line.length < 1.0:
                continue
            source_ids = set()
            for ix in source_tree.query(line):
                original = source_lines[int(ix)]
                if line.intersection(original).length > 0.01:
                    source_ids.add(int(clean[int(ix)]["wayId"]))
            if not source_ids:
                source_ids = {int(row["wayId"]) for row in clean}
            source_way_ids.update(source_ids)
            object_tags = {key: tags.get(key, "") for key in MERGE_TAGS if tags.get(key, "") != ""}
            identity = json.dumps([town, sorted(source_ids), object_tags, points], ensure_ascii=False, separators=(",", ":"))
            road_id = f"osm-road-{TARGET_GROUPS[town]}-{hashlib.sha1(identity.encode('utf-8')).hexdigest()[:16]}"
            streets.append({"town": town, "roadId": road_id, "name": tags.get("name", ""), "points": points, "width": width})
            highway = tags.get("highway", "")
            bridge = bridge_value(tags)
            attrs = {
                "town": town, "roadId": road_id, "sourceWayIds": sorted(source_ids),
                "highway": highway, "name": tags.get("name", ""),
                "sourceNameTags": {key: tags[key] for key in ("name", "name:zh", "official_name", "loc_name", "alt_name", "short_name", "ref") if tags.get(key)},
                "walkRole": street_role(tags),
                "widthSource": width_source, "bridge": bridge,
                "tunnel": tags.get("tunnel", ""), "layer": tags.get("layer", "0"),
                "access": tags.get("access", ""), "foot": tags.get("foot", ""),
                "bicycle": tags.get("bicycle", ""), "motorVehicle": tags.get("motor_vehicle", ""),
                "oneway": tags.get("oneway", ""), "service": tags.get("service", ""),
                "surface": tags.get("surface", ""), "junction": tags.get("junction", ""),
                "lengthM": round(float(line.length), 2),
            }
            attributes.append(attrs)
    streets.sort(key=lambda row: (row["town"], row["roadId"]))
    attributes.sort(key=lambda row: (row["town"], row["roadId"]))
    return streets, attributes, {
        "uniqueSourceWayIds": len(source_way_ids), "mergedAwayConnectedFragments": merged_group_count,
        "duplicateSameWayGeometryPartsDropped": discarded_duplicate_parts,
        "widthSources": dict(width_sources),
    }


def poly_key(poly: Polygon) -> bytes:
    return wkb.dumps(poly.normalize(), hex=False, output_dimension=2)


def choose_record(a: dict[str, Any], b: dict[str, Any]) -> dict[str, Any]:
    def score(record):
        tags = record["tags"]
        return sum(bool(tags.get(key)) for key in ("name", "height", "building:levels", "amenity", "shop", "office", "industrial")) + (tags.get("building", "yes") != "yes")
    return a if (score(a), a["sourceId"]) >= (score(b), b["sourceId"]) else b


def serialise_buildings(records: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    deduped: dict[tuple[str, bytes], dict[str, Any]] = {}
    duplicate_sources: dict[tuple[str, bytes], set[str]] = defaultdict(set)
    for record in records:
        key = (record["town"], poly_key(record["poly"]))
        previous = deduped.get(key)
        if previous is None:
            deduped[key] = record
            duplicate_sources[key].add(record["sourceId"])
        else:
            duplicate_sources[key].add(record["sourceId"])
            deduped[key] = choose_record(previous, record)
    footprints: list[dict[str, Any]] = []
    attributes: list[dict[str, Any]] = []
    source_counts = Counter()
    seen_ids = set()
    for key, row in sorted(deduped.items(), key=lambda item: (item[0][0], item[1]["sourceId"], item[1]["partNumber"])):
        town, _geom_key = key
        poly = row["poly"]
        outer = local_ring(poly.exterior.coords)
        if not outer:
            continue
        object_id = f"osm-{row['objectType']}-{row['objectId']}-p{row['partNumber']:02d}-{TARGET_GROUPS[town]}"
        if object_id in seen_ids:
            # A single source multipolygon can have separate components assigned to one town.
            suffix = hashlib.sha1(_geom_key).hexdigest()[:8]
            object_id += f"-{suffix}"
        seen_ids.add(object_id)
        footprints.append({
            "town": town, "buildingId": object_id, "x": row["x"], "z": row["z"],
            "w": round(row["w"], 1), "d": round(row["d"], 1), "yaw": row["yaw"],
            "h": row["h"], "ring": outer, "source": f"OpenStreetMap {row['sourceId']}",
        })
        tags = row["tags"]
        inner = [local_ring(interior.coords) for interior in poly.interiors]
        attr = {
            "town": town, "buildingId": object_id, "osmObject": row["sourceId"],
            "building": tags.get("building", ""), "levels": tags.get("building:levels", ""),
            "undergroundLevels": tags.get("building:levels:underground", ""),
            "heightTag": tags.get("height", ""), "heightSource": row["heightSource"],
            "assignmentMethod": row["assignmentMethod"], "assignedTownOverlapM2": row["assignedTownOverlapM2"],
            "meaningTags": {key: tags[key] for key in MEANING_TAGS if tags.get(key)},
            "innerRings": [ring for ring in inner if ring],
            "duplicateOSMObjects": sorted(duplicate_sources[key]),
        }
        attributes.append(attr)
        source_counts[row["heightSource"]] += 1
    footprints.sort(key=lambda row: (row["town"], row["buildingId"]))
    attributes.sort(key=lambda row: (row["town"], row["buildingId"]))
    return footprints, attributes, {
        "duplicateExactFootprintsMerged": len(records) - len(deduped),
        "heightSources": dict(source_counts),
    }


def dump_json(path: Path, value: Any) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pbf", type=Path, default=Path.home() / "AppData" / "Local" / "Temp" / "qz-osm" / "fujian-latest.osm.pbf")
    parser.add_argument("--snapshot-last-modified", default="", help="HTTP Last-Modified value for the exact PBF snapshot")
    args = parser.parse_args()
    pbf = args.pbf.resolve()
    if not pbf.is_file():
        raise SystemExit(f"PBF file not found: {pbf}; download the Geofabrik Fujian PBF and pass --pbf")
    base_path = HERE / "base.json"
    base = json.loads(base_path.read_text(encoding="utf-8"))
    names, town_geoms, _ = group_boundary_rings(base)
    town_tree = STRtree(town_geoms)
    handler = PbfHandler(names, town_geoms, town_tree)
    print(f"Parsing {pbf.name} against {len(names)} copied v0.3 town boundaries", flush=True)
    handler.apply_file(str(pbf), locations=True, idx="flex_mem")
    streets, street_attributes, street_stats = serialise_roads(handler.road_records)
    footprints, footprint_attributes, footprint_stats = serialise_buildings(handler.building_records)
    dump_json(HERE / "streets.json", streets)
    dump_json(HERE / "street_attributes.json", street_attributes)
    dump_json(HERE / "footprints.json", footprints)
    dump_json(HERE / "footprint_attributes.json", footprint_attributes)

    roads_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    attrs_by_id = {row["roadId"]: row for row in street_attributes}
    buildings_by_town: dict[str, list[dict[str, Any]]] = defaultdict(list)
    building_attrs = {row["buildingId"]: row for row in footprint_attributes}
    for row in streets:
        roads_by_town[row["town"]].append(row)
    for row in footprints:
        buildings_by_town[row["town"]].append(row)
    town_stats = []
    for town in names:
        town_roads = roads_by_town[town]
        town_buildings = buildings_by_town[town]
        by_highway = Counter(attrs_by_id[row["roadId"]]["highway"] or "(untagged)" for row in town_roads)
        by_height = Counter(building_attrs[row["buildingId"]]["heightSource"] for row in town_buildings)
        town_stats.append({
            "town": town, "group": TARGET_GROUPS[town],
            "streetRecords": len(town_roads), "roadLengthKm": round(sum(attrs_by_id[r["roadId"]]["lengthM"] for r in town_roads) / 1000, 2),
            "namedStreetRecords": sum(bool(r["name"]) for r in town_roads),
            "bridgeStreetRecords": sum(bool(attrs_by_id[r["roadId"]]["bridge"]) for r in town_roads),
            "highwayKinds": dict(by_highway), "buildingFootprints": len(town_buildings),
            "heightSources": dict(by_height),
        })

    pbf_sha = hashlib.sha256(pbf.read_bytes()).hexdigest()
    pbf_size = pbf.stat().st_size
    base_sha = hashlib.sha256(base_path.read_bytes()).hexdigest()
    all_bounds = base["bounds"]
    town_geom_by_name = dict(zip(names, town_geoms))
    footprint_attr_by_id = {row["buildingId"]: row for row in footprint_attributes}
    def in_bounds(x, z):
        return all_bounds[0] - 0.01 <= x <= all_bounds[2] + 0.01 and all_bounds[1] - 0.01 <= z <= all_bounds[3] + 0.01
    bad_road_points = sum(not in_bounds(x, z) for row in streets for x, z in row["points"])
    bad_building_centres = sum(not in_bounds(row["x"], row["z"]) for row in footprints)
    invalid_roads = [row["roadId"] for row in streets if len(row["points"]) < 2 or row["width"] <= 0]
    invalid_buildings = [row["buildingId"] for row in footprints if len(row["ring"]) < 4 or row["ring"][0] != row["ring"][-1] or min(row["w"], row["d"], row["h"]) <= 0]
    invalid_building_rings = []
    building_rep_outside_town = []
    building_outside_assigned_town = []
    for row in footprints:
        poly = Polygon(row["ring"], footprint_attr_by_id[row["buildingId"]].get("innerRings", []))
        if not poly.is_valid or poly.area <= 0:
            invalid_building_rings.append(row["buildingId"])
        if not town_geom_by_name[row["town"]].buffer(0.02).covers(poly.representative_point()):
            building_rep_outside_town.append(row["buildingId"])
        if poly.intersection(town_geom_by_name[row["town"]]).area < 4.0:
            building_outside_assigned_town.append(row["buildingId"])
    road_lines_outside_town = []
    for row in streets:
        line = LineString(row["points"])
        if line.difference(town_geom_by_name[row["town"]].buffer(0.02)).length > 0.05:
            road_lines_outside_town.append(row["roadId"])
    checks = {
        "copiedBaseCoordinateSystemMatchesAgreement": base.get("origin") == list(ORIGIN),
        "all28TargetTownBoundariesPresent": len(names) == 28,
        "all28HaveCoverageRows": len(town_stats) == 28 and {row["town"] for row in town_stats} == set(names),
        "streetIdsUnique": len({row["roadId"] for row in streets}) == len(streets),
        "buildingIdsUnique": len({row["buildingId"] for row in footprints}) == len(footprints),
        "streetPointsInsideBaseBounds": bad_road_points == 0,
        "buildingCentresInsideBaseBounds": bad_building_centres == 0,
        "roadLinesClippedToAssignedTown": not road_lines_outside_town,
        "buildingFootprintsIntersectAssignedTown": not building_outside_assigned_town,
        "streetRecordsValid": not invalid_roads,
        "buildingRingsClosedAndDimensionsValid": not invalid_buildings,
        "buildingRingsValidAtSerializedPrecision": not invalid_building_rings,
        "allBuildingsHaveOSMProvenance": all(row["source"].startswith("OpenStreetMap ") for row in footprints),
        "heightSourceRecordedForEveryBuilding": len(footprint_attributes) == len(footprints) and all(row.get("heightSource") for row in footprint_attributes),
        "allStreetRecordsHaveHighwayClass": len(street_attributes) == len(streets) and all(bool(row["highway"]) for row in street_attributes),
    }
    report = {
        "passed": all(checks.values()), "checks": checks,
        "coordinate": {"crs": "WGS84 source projected using v0.3 local formula", "origin": list(ORIGIN), "x": "(lon-118.5865803)*101020", "z": "(24.9153194-lat)*110770", "unit": "metre"},
        "coverage": {"targetTowns": 28, "towns": town_stats, "allRoadRecords": len(streets), "uniqueSourceRoadWays": street_stats["uniqueSourceWayIds"], "totalRoadLengthKm": round(sum(row["lengthM"] for row in street_attributes) / 1000, 2), "footprints": len(footprints), "streetProcessing": street_stats, "footprintProcessing": footprint_stats},
        "pbfCounters": dict(handler.counters),
        "caveats": [
            "OSM completeness reflects mapped public data and is not a field survey.",
            "Missing building heights are labelled estimates in footprint_attributes.json.",
            "Street classifications and grade separation are in street_attributes.json; users must filter expressways, bridges, tunnels, access, and pedestrian status before constructing walkable routes.",
            "Waterway-only lines are not written to streets.json. A highway way carrying a waterway tag is retained with its OSM tags for review.",
            "The previous v0.3 incremental clipping rectangle is not applied. All 28 copied town boundaries are processed, including their v0.2 overlap areas.",
            "No video footage or video-derived style estimates are included. Exact mapped OSM building footprints are kept separate from any future visual style estimates.",
        ],
        "emptyTownLayers": {"streets": [row["town"] for row in town_stats if row["streetRecords"] == 0], "footprints": [row["town"] for row in town_stats if row["buildingFootprints"] == 0]},
    }
    dump_json(HERE / "coverage.json", report["coverage"])
    dump_json(HERE / "validation.json", {"passed": report["passed"], "checks": checks, "pbfCounters": report["pbfCounters"], "counts": {"streetRecords": len(streets), "uniqueSourceRoadWays": street_stats["uniqueSourceWayIds"], "footprints": len(footprints), "towns": len(names), "streetLengthKm": report["coverage"]["totalRoadLengthKm"]}, "invalidRoadIds": invalid_roads[:20], "invalidBuildingIds": invalid_buildings[:20], "invalidBuildingRingIds": invalid_building_rings[:20], "buildingRepresentativeOutsideTownCount": len(building_rep_outside_town), "buildingRepresentativeOutsideTownIds": building_rep_outside_town[:20], "buildingOutsideAssignedTownIds": building_outside_assigned_town[:20], "roadOutsideTownIds": road_lines_outside_town[:20]})
    dump_json(HERE / "sources.json", {
        "generatedBy": "build_features.py", "license": "Open Database License 1.0 (ODbL-1.0)",
        "attribution": "© OpenStreetMap contributors",
        "pbf": {"url": "https://download.geofabrik.de/asia/china/fujian-latest.osm.pbf", "fileName": pbf.name, "sizeBytes": pbf_size, "sha256": pbf_sha, "httpLastModified": args.snapshot_last_modified or "not provided for this build", "sourceDataLicense": "ODbL-1.0"},
        "boundaryInput": {"file": "base.json", "sha256": base_sha, "copiedVerbatimFrom": "v0.3/expansion/geo/base.json", "boundaryCountUsed": 28},
        "usedFor": ["named and classified OSM highway ways clipped to the 28 target town boundaries", "OSM building ways and multipolygon relations, exact exterior rings and mapped tags"],
        "privacyHandling": "PBF tags only are used. No contributor account metadata is exported.",
    })
    dump_json(HERE / "build_report.json", report)
    print(json.dumps({"passed": report["passed"], "streets": len(streets), "uniqueSourceWays": street_stats["uniqueSourceWayIds"], "footprints": len(footprints), "towns": len(names), "streetKm": report["coverage"]["totalRoadLengthKm"]}, ensure_ascii=False), flush=True)
    if not report["passed"]:
        raise SystemExit("Validation failed. Inspect validation.json and coverage.json")


if __name__ == "__main__":
    main()
