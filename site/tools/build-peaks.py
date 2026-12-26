#!/usr/bin/env python3
"""Builds the terrain for the 3D mountains (site/data/peaks.json, <id>.json, <id>-relief.webp).

How to run (Python 3.10+, needs the internet; downloads about 100 MB once into the cache folder):

    python3 -m venv /tmp/peaks-venv
    /tmp/peaks-venv/bin/pip install numpy scipy pillow pyproj tifffile imagecodecs requests
    /tmp/peaks-venv/bin/python site/tools/build-peaks.py --cache /tmp/peaks-cache

Real terrain, nothing invented:
  * swissALTI3D, 2 m grid, newest flight per 1 km tile. Source: Federal Office of Topography swisstopo
  * Today's tiles reach 1.7 km beyond the summit of the Matterhorn into Italy. The cut-out stops there, so all
    three blocks are swisstopo data throughout; the script refuses to run into a gap.

Output per mountain (row 0 = north, column 0 = west, LV95 / EPSG:2056 axes):
  <id>.json         { data }: base64 of GRID x GRID little-endian Uint16, metres = min + v / 65535 * (max - min)
  <id>-relief.webp  grey atlas, three square planes one below the other:
                    slope to the east, slope to the north, sky view (fine ambient occlusion)
"""
import argparse
import base64
import io
import json
import math
from pathlib import Path

import numpy as np
import requests
import tifffile
from PIL import Image
from pyproj import Transformer
from scipy import ndimage as ndi

GRID = 384        # height samples per side
RELIEF = 1280     # shading texels per side
WORK = 2.0        # metres per pixel while working
STAC = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items'

# summit = LV95 position in the swisstopo gazetteer, height = official swisstopo map height.
# centre = middle of the cut-out block as an offset from the summit (east, north) in metres.
# view = compass bearing the viewer looks FROM for the best picture.
PEAKS = [
    dict(id='matterhorn', name='Matterhorn', height=4478, canton='VS', region='Zermatt',
         names=dict(en='Matterhorn', de='Matterhorn', zh='马特洪峰', ko='마터호른'),
         summit=(2617048.75, 1091673.0), centre=(100, 430), extent=4200, view=52),
    dict(id='eiger', name='Eiger', height=3967, canton='BE', region='Grindelwald',
         names=dict(en='Eiger', de='Eiger', zh='艾格峰', ko='아이거'),
         summit=(2643436.25, 1158637.9), centre=(0, 500), extent=4200, view=19),
    dict(id='piz-albris', name='Piz Albris', height=3166, canton='GR', region='Pontresina',
         names=dict(en='Piz Albris', de='Piz Albris', zh='Piz Albris', ko='Piz Albris'),
         summit=(2793926.0, 1148965.4), centre=(0, -250), extent=3600, view=143),
]

to_wgs = Transformer.from_crs(2056, 4326, always_xy=True)
http = requests.Session()


def fetch(url, cache):
    f = cache / url.split('//', 1)[1].replace('/', '_')
    if not f.exists():
        r = http.get(url, timeout=120)
        r.raise_for_status()
        f.write_bytes(r.content)
    return f.read_bytes()


def swiss_tiles(e0, n0, e1, n1):
    """Newest 2 m GeoTIFF per 1 km tile touching the box: {(km_e, km_n): url}."""
    lon0, lat0 = to_wgs.transform(e0, n0)
    lon1, lat1 = to_wgs.transform(e1, n1)
    url = f'{STAC}?bbox={lon0 - .01:.5f},{lat0 - .01:.5f},{lon1 + .01:.5f},{lat1 + .01:.5f}&limit=100'
    best = {}
    while url:
        page = http.get(url, timeout=60).json()
        for it in page['features']:
            _, year, cell = it['id'].split('_')
            ke, kn = map(int, cell.split('-'))
            if ke * 1000 >= e1 or (ke + 1) * 1000 <= e0 or kn * 1000 >= n1 or (kn + 1) * 1000 <= n0:
                continue
            href = next((a['href'] for a in it['assets'].values()
                         if a.get('eo:gsd') == 2.0 and a['href'].endswith('.tif')), None)
            if href and int(year) > best.get((ke, kn), (0,))[0]:
                best[ke, kn] = (int(year), href)
        url = next((l['href'] for l in page['links'] if l['rel'] == 'next'), None)
    return best


def swiss_mosaic(e0, n1, w, h, cache):
    """Heights in metres, row 0 = north; NaN where swissALTI3D has no data."""
    z = np.full((h, w), np.nan, np.float32)
    years = set()
    for (ke, kn), (year, href) in sorted(swiss_tiles(e0, n1 - h * WORK, e0 + w * WORK, n1).items()):
        t = tifffile.imread(io.BytesIO(fetch(href, cache))).astype(np.float32)
        t[(t < -100) | (t > 5000)] = np.nan
        c = round((ke * 1000 - e0) / WORK)
        r = round((n1 - (kn + 1) * 1000) / WORK)
        a0, a1, b0, b1 = max(r, 0), min(r + 500, h), max(c, 0), min(c + 500, w)
        z[a0:a1, b0:b1] = t[a0 - r:a1 - r, b0 - c:b1 - c]
        years.add(year)
    return z, sorted(years)


def sample(z, e0, n1, e, n, sigma):
    """z at LV95 positions; sigma = prefilter in metres (keeps couloirs from aliasing)."""
    s = ndi.gaussian_filter(z, sigma / WORK) if sigma else z
    return ndi.map_coordinates(s, [(n1 - n) / WORK - .5, (e - e0) / WORK - .5], order=1, mode='nearest')


def sky_view(z, cell, dirs=32, reach=1500):
    """Visible part of the sky, 0..1, from the horizon angle in every direction."""
    h, w = z.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    steps, d = [], 1.0
    while d * cell < reach:
        steps.append(d)
        d = max(d + 1, d * 1.28)
    sky = np.zeros_like(z)
    for k in range(dirs):
        a = 2 * math.pi * k / dirs
        top = np.zeros_like(z)
        for d in steps:
            s = ndi.map_coordinates(z, [yy - math.cos(a) * d, xx + math.sin(a) * d], order=1, mode='nearest')
            np.maximum(top, (s - z) / (d * cell), out=top)
        sky += 1 / (1 + top * top)                         # cos^2 of the horizon = share of diffuse sky light
    return sky / dirs


def build(p, out, cache):
    (se, sn), (ce, cn), ext = p['summit'], p['centre'], p['extent']
    west, north = se + ce - ext / 2, sn + cn + ext / 2
    pad = 200
    e0, n1 = math.floor((west - pad) / 2) * 2, math.ceil((north + pad) / 2) * 2
    size = int((ext + 2 * pad) / WORK) + 4
    z, years = swiss_mosaic(e0, n1, size, size, cache)
    inner = slice(int(pad / WORK) - 1, int((pad + ext) / WORK) + 2)
    if np.isnan(z[inner, inner]).any():
        raise SystemExit(f"{p['id']}: the cut-out reaches beyond the swisstopo data, move or shrink it")
    gap = ndi.distance_transform_edt(np.isnan(z), return_distances=False, return_indices=True)
    z = z[gap[0], gap[1]]                                  # the margin outside the block only feeds the filters

    # heights
    t = np.linspace(0, ext, GRID)
    ee, nn = np.meshgrid(west + t, north - t)
    step = ext / (GRID - 1)
    g = sample(z, e0, n1, ee, nn, step * .3)
    # keep the real summit: the node nearest to it takes the true height
    zz = np.where(np.hypot(ee - se, nn - sn) < step * 1.5, g, -1)
    r, c = np.unravel_index(np.argmax(zz), zz.shape)
    de, dn = np.meshgrid(np.arange(-9, 10, 2.), np.arange(-9, 10, 2.))
    top = float(np.max(sample(z, e0, n1, se + de, sn + dn, 0)))
    g[r, c] = top
    lo, hi = float(g.min()), float(g.max())
    q = np.round((g - lo) / (hi - lo) * 65535).astype('<u2')
    (out / f"{p['id']}.json").write_text(json.dumps({'data': base64.b64encode(q.tobytes()).decode()}))

    # shading planes from the fine surface
    cell = ext / RELIEF
    t = (np.arange(RELIEF) + .5) * cell
    ee, nn = np.meshgrid(west + t, north - t)
    f = sample(z, e0, n1, ee, nn, cell * .42)
    gy, gx = np.gradient(f, cell)
    ln = np.sqrt(gx * gx + gy * gy + 1)
    atlas = np.vstack([-gx / ln * .5 + .5, gy / ln * .5 + .5, sky_view(f, cell)])       # rows run south
    relief = f"{p['id']}-relief.webp"
    im = Image.fromarray(np.round(np.clip(atlas, 0, 1) * 255).astype(np.uint8), 'L')
    im.convert('RGB').save(out / relief, quality=64, method=6)

    lon, lat = to_wgs.transform(se, sn)
    kb = ' + '.join(f'{(out / n).stat().st_size / 1024:.0f}' for n in (f"{p['id']}.json", relief))
    print(f"{p['id']}: {lo:.1f}..{hi:.1f} m, summit {top:.1f} m at node {r},{c}, flights {years}, {kb} KB")
    return dict(
        id=p['id'], name=p['name'], names=p['names'], height=p['height'], canton=p['canton'], region=p['region'],
        lat=round(lat, 5), lon=round(lon, 5), lv95=[round(se), round(sn)],
        extent=ext, min=round(lo, 2), max=round(hi, 2), summit=[int(c), int(r)], summitHeight=round(top, 1),
        view=p['view'], flights=years, heights=f"{p['id']}.json", relief=relief,
        source='Source: Federal Office of Topography swisstopo (swissALTI3D)')


def main():
    ap = argparse.ArgumentParser()
    here = Path(__file__).resolve().parent
    ap.add_argument('--cache', type=Path, default=Path('/tmp/peaks-cache'))
    ap.add_argument('--out', type=Path, default=here.parent / 'data')
    ap.add_argument('--only')
    a = ap.parse_args()
    a.cache.mkdir(parents=True, exist_ok=True)
    a.out.mkdir(parents=True, exist_ok=True)
    meta = a.out / 'peaks.json'
    old = {p['id']: p for p in json.loads(meta.read_text())['peaks']} if meta.exists() else {}
    peaks = [build(p, a.out, a.cache) if not a.only or p['id'] in a.only else old[p['id']] for p in PEAKS]
    meta.write_text(json.dumps(dict(grid=GRID, rows='north to south', columns='west to east',
                                    crs='EPSG:2056 (LV95)', attribution='Source: Federal Office of Topography swisstopo',
                                    peaks=peaks), ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
