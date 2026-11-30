"""Build the public atlas backdrop from Natural Earth's 1:10m land GeoJSON."""

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path

from shapely import make_valid, union_all
from shapely.geometry import box, shape

from build_founding_atlas import drawing


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("land", type=Path, help="Natural Earth ne_10m_land.geojson")
    parser.add_argument("destination", type=Path, help="Output src/atlas-land.json")
    args = parser.parse_args()
    raw = args.land.read_bytes()
    source = json.loads(raw)
    if source.get("name") != "ne_10m_land":
        parser.error("Expected Natural Earth ne_10m_land")

    # Invert the founding atlas projection at the 565 × 532 view box edges.
    frame = box(66 - 32 / 15.7, 38 - (532 - 20) / 16.6, 66 + (565 - 32) / 15.7, 38 + 20 / 16.6)
    land = []
    for feature in source["features"]:
        geometry = shape(feature["geometry"])
        if not geometry.is_empty and box(*geometry.bounds).intersects(frame):
            land.append(make_valid(geometry).intersection(frame))

    data = {
        "source": "Natural Earth 1:10m Land",
        "sourceUrl": "https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/",
        "termsUrl": "https://www.naturalearthdata.com/about/terms-of-use/",
        "sourceSha256": sha256(raw).hexdigest(),
        "path": drawing(union_all(land)),
    }
    args.destination.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
