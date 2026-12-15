#!/usr/bin/env python3
"""Refresh bundled US and Canada GeoNames suggestions (not part of npm build).
Usage: python3 scripts/build-city-data.py [--source-dir /path/to/downloads]
Source files: cities1000.zip, admin1CodesASCII.txt, countryInfo.txt, readme.txt.
Without --source-dir, downloads current exports using Python's standard library.
"""
import argparse
from collections import defaultdict
from datetime import date
import json
from pathlib import Path
import tempfile
import urllib.request
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source-dir', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = root / 'public/data/cities'
source = args.source_dir or Path(tempfile.mkdtemp(prefix='winghacks-geonames-'))
supported_codes = {'US', 'CA'}
names = ['cities1000.zip', 'admin1CodesASCII.txt', 'countryInfo.txt', 'readme.txt']
if not args.source_dir:
    for name in names:
        urllib.request.urlretrieve('https://download.geonames.org/export/dump/' + name, source / name)
regions = {}
for line in (source / 'admin1CodesASCII.txt').read_text().splitlines():
    parts = line.split('\t')
    if len(parts) >= 2:
        regions[parts[0]] = parts[1]
countries = {}
for line in (source / 'countryInfo.txt').read_text().splitlines():
    if line and not line.startswith('#'):
        parts = line.split('\t')
        if parts[0] in supported_codes:
            countries[parts[4]] = parts[0]
cities = defaultdict(dict)
with zipfile.ZipFile(source / 'cities1000.zip') as archive:
    for raw in archive.read('cities1000.txt').decode('utf-8').splitlines():
        parts = raw.split('\t')
        code, name = parts[8], parts[1]
        if code not in supported_codes:
            continue
        region = regions.get(code + '.' + parts[10], '')
        if region == name:
            region = ''
        key = (name, region)
        cities[code][key] = max(cities[code].get(key, 0), int(parts[14] or 0))
output.mkdir(parents=True, exist_ok=True)
for previous in output.glob('*.json'):
    previous.unlink()
for code, entries in cities.items():
    ordered = sorted(entries, key=lambda key: (-entries[key], key))
    (output / f'{code}.json').write_text(json.dumps(ordered, ensure_ascii=False, separators=(',', ':')) + '\n')
manifest = {name: code for name, code in sorted(countries.items()) if code in cities}
(root / 'src/data').mkdir(exist_ok=True)
(root / 'src/data/city-countries.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
(output / 'SOURCE.txt').write_text(f'''City suggestions derived from GeoNames cities1000, admin1CodesASCII and countryInfo.
Downloaded: {date.today().isoformat()}
Source: https://download.geonames.org/export/dump/
License: Creative Commons Attribution 4.0 https://creativecommons.org/licenses/by/4.0/
GeoNames: https://www.geonames.org/
Changes: selected city/region names; grouped by country; duplicates merged; ordered by population.
Coverage: United States and Canada only; places over 1,000 inhabitants and selected administrative seats; not exhaustive.
Refresh: python3 scripts/build-city-data.py (from front-end).
''')
print(f'{len(cities)} country files; {sum(len(v) for v in cities.values()):,} city/region pairs; {sum(p.stat().st_size for p in output.glob("*.json")):,} bytes total')
