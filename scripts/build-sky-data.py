"""Reduce the d3-celestial catalog to the small file the sky drawing needs: src/data/sky.json.

Source: https://github.com/ofrohn/d3-celestial (data/), BSD-3-Clause, (c) 2015 Olaf Frohn.
Download stars.6.json, constellations.json, constellations.lines.json and mw.json into a folder
and run:  python3 -I scripts/build-sky-data.py <that folder>

Coordinates are J2000 degrees. d3-celestial stores RA as -180..180; we store 0..360.
"""

import json
import sys
from pathlib import Path

MAG_LIMIT = 5.0  # what a dark-ish sky shows; the drawing decides how much of it to show in the city
MW_STEP = {"ol1": 6, "ol2": 5, "ol3": 3, "ol4": 2, "ol5": 1}  # keep every n-th point of each band


def ra(x):
    return round(x % 360, 2)


def main(src: Path, out: Path):
    load = lambda name: json.loads((src / name).read_text())

    stars = []
    for f in load("stars.6.json")["features"]:
        p = f["properties"]
        if p["mag"] > MAG_LIMIT:
            continue
        lon, lat = f["geometry"]["coordinates"]
        bv = float(p["bv"]) if p.get("bv") not in (None, "") else 0.6
        stars += [ra(lon), round(lat, 2), round(p["mag"], 2), round(bv, 2)]

    lines = {}
    for f in load("constellations.lines.json")["features"]:
        lines[f["id"]] = [[v for lon, lat in seg for v in (ra(lon), round(lat, 2))] for seg in f["geometry"]["coordinates"]]

    names = {}
    for f in load("constellations.json")["features"]:
        p = f["properties"]
        lon, lat = f["geometry"]["coordinates"]
        names[f["id"]] = [p["es"], ra(lon), round(lat, 1), int(p["rank"])]

    milky = []
    for f in load("mw.json")["features"]:
        step = MW_STEP[f["id"]]
        for poly in f["geometry"]["coordinates"]:
            for ring in poly:
                pts = ring[::step]
                if len(pts) >= 4:
                    milky.append([int(f["id"][-1]), [v for lon, lat in pts for v in (ra(lon), round(lat, 1))]])

    data = {
        "source": "d3-celestial by Olaf Frohn, BSD-3-Clause, https://github.com/ofrohn/d3-celestial",
        "stars": stars,  # flat: ra, dec, mag, bv, ra, dec, ...
        "lines": lines,  # constellation id -> polylines, each flat: ra, dec, ra, dec, ...
        "names": names,  # constellation id -> [Spanish name, label ra, label dec, rank 1-3]
        "milkyWay": milky,  # [brightness level 1-5, flat ring: ra, dec, ...]
    }
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(stars) // 4} stars, {len(lines)} constellations, {len(milky)} Milky Way rings, {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "src" / "data" / "sky.json")
