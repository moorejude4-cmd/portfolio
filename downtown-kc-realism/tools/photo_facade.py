"""Build one planar facade patch from aligned, licensed photographs.

Usage: python tools/photo_facade.py recipe.json PHOTO_DIRECTORY OUTPUT_DIRECTORY
Requires numpy, opencv-python and KTX-Software toktx or basisu (on PATH or set BASISU).
Source pixel corners run clockwise from top left. Exclusion polygons use source
pixels. Glass polygons use normalized output coordinates. Use on planar bands,
not on domes or projecting signs. See tools/photo-recipes for source attribution.
"""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import warnings
from urllib.request import Request, urlopen
from urllib.parse import urlparse

import cv2
import numpy as np


def fetch_sources(recipe, directory, token_file):
    """Retrieve the same thumbnails used when authoring the recipe."""
    directory.mkdir(parents=True, exist_ok=True)
    token = token_file.read_text().strip()
    for view in recipe['views']:
        image_id = Path(view['file']).stem
        if not image_id.isdecimal() or view['file'] != image_id + '.jpg':
            raise ValueError("Expected a Mapillary image ID and .jpg suffix")
        metadata = Request(f'https://graph.mapillary.com/{image_id}?fields=thumb_2048_url',
                           headers={'Authorization': 'OAuth ' + token})
        with urlopen(metadata, timeout=40) as response:
            image_url = json.load(response)['thumb_2048_url']
        if urlparse(image_url).scheme != 'https':
            raise ValueError("Expected an HTTPS photo URL")
        with urlopen(image_url, timeout=60) as response:
            raw = response.read()
        decoded = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
        if decoded is None or list(decoded.shape[1::-1]) != view['source_size']:
            raise ValueError(f"Unexpected source image dimensions for {image_id}")
        (directory / view['file']).write_bytes(raw)


def sample(view, directory, target, size):
    photo = cv2.imread(str(directory / view['file']))
    if photo is None:
        raise ValueError(f"Missing photograph {view['file']}")
    if list(photo.shape[1::-1]) != view['source_size']:
        raise ValueError(f"Source resolution changed for {view['file']}")
    # Repaint an awning face using its own unlettered fabric. The outline
    # and its cast shadow still come from the registered photograph.
    for panel in view.get('plain_panels', []):
        x0,y0,x1,y1 = panel['sample']
        fabric = np.median(photo[y0:y1,x0:x1], axis=(0,1)).tolist()
        cv2.fillPoly(photo,[np.int32(panel['polygon'])],fabric,lineType=cv2.LINE_AA)
    corners = np.float32(view['corners'])
    if not cv2.isContourConvex(corners) or cv2.contourArea(corners) < 16:
        raise ValueError("Expected four ordered facade corners")
    warp = cv2.getPerspectiveTransform(corners, target)
    mask = np.full(photo.shape[:2], 255, np.uint8)
    for polygon in view.get('exclude', []):
        cv2.fillPoly(mask, [np.int32(polygon)], 0)
    mask = cv2.warpPerspective(mask, warp, size)
    rgb = cv2.warpPerspective(photo, warp, size).astype(np.float32)
    rgb[mask < 255] = np.nan
    return rgb


def build(recipe, directory, output):
    # A power-of-two mip chain also fits WebGL's block-compressed S3TC path.
    w, h = [1 << (max(4, round(m * recipe['pixels_per_metre'])) - 1).bit_length()
            for m in recipe['metres']]
    corners = np.float32([[0, 0], [w-1, 0], [w-1, h-1], [0, h-1]])
    samples = [sample(v, directory, corners, (w, h)) for v in recipe['views']]
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', RuntimeWarning)
        merged = np.nanmedian(samples, axis=0)
    missing = ~np.isfinite(merged[:, :, 0])
    if missing.mean() > 0.10:
        raise ValueError("Too little coverage. Choose another source view.")
    color = np.nan_to_num(merged).astype(np.uint8)
    color = cv2.inpaint(color, missing.astype(np.uint8), 3, cv2.INPAINT_TELEA)
    lum = cv2.cvtColor(color, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    low = cv2.GaussianBlur(lum, (0, 0), max(2, min(w, h) / 5))
    gain = np.clip(np.median(low) / np.maximum(low, .03), .75, 1.35)
    if recipe.get("retain_weathering", False):
        gain = np.ones_like(low)
    albedo = np.uint8(np.clip(color * gain[:, :, None], 0, 255))
    for v in recipe['views']:
        if 'lit_reference' in v:
            x0, y0, x1, y1 = v['lit_reference']
            lit = cv2.imread(str(directory / v['file']))[y0:y1, x0:x1]
            if not lit.size:
                raise ValueError('Missing daylight masonry reference')
            target = np.median(lit, axis=(0, 1))
            # Match the shaded material sample to daylight trim on this facade.
            albedo = np.uint8(np.clip(albedo.astype(np.float32) -
                                      np.median(albedo, axis=(0, 1)) + target, 0, 255))
            break
    if 'canopy_exposure_ev' in recipe:
        # Remove baked canopy shade in linear light before the game shades the
        # entrance again. Keep the adjustment in the recipe for reproduction.
        srgb = albedo.astype(np.float32) / 255
        linear = np.where(srgb <= .04045, srgb/12.92, ((srgb+.055)/1.055)**2.4)
        linear *= 2**recipe['canopy_exposure_ev']
        srgb = np.where(linear <= .0031308, 12.92*linear, 1.055*linear**(1/2.4)-.055)
        albedo = np.uint8(np.clip(srgb*255,0,255))
    glass = np.zeros((h, w), np.uint8)
    for poly in recipe.get('glass', []):
        cv2.fillPoly(glass, [np.int32(np.float32(poly) * [w-1, h-1])], 255)
    if 'glass_max_luminance' in recipe:
        # Bright tracery within a glass region retains its own surface relief.
        glass[lum > recipe['glass_max_luminance']] = 0
    relief = (lum - low) * (1 - glass.astype(np.float32) / 255)
    dx = cv2.Sobel(relief, cv2.CV_32F, 1, 0)
    dy = cv2.Sobel(relief, cv2.CV_32F, 0, 1)
    normal = np.stack([np.ones_like(dx), dy, -dx], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    roughness = np.where(glass, 48, np.clip(184 + 26*(lum-low), 145, 216)).astype('uint8')
    maps = {'albedo': albedo, 'normal': np.uint8((normal+1)*127.5),
            'roughness': roughness, 'glass': glass}
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, pixels in maps.items():
            png = Path(tmp) / (name + '.png')
            cv2.imwrite(str(png), pixels)
            dest = Path(tmp) / (name + '.ktx2')
            basis = shutil.which(os.getenv('BASISU', 'basisu'))
            if basis:
                flags = [] if name == 'albedo' else ['-linear']
                subprocess.run([basis, '-ktx2', '-uastc', '-mipmap', *flags,
                                '-file', str(png), '-output_file', str(dest)], check=True)
            else:
                color = name == 'albedo'
                subprocess.run(['toktx', '--t2', '--encode', 'uastc', '--genmipmap',
                                '--assign_oetf', 'srgb' if color else 'linear',
                                '--target_type', 'RGB', str(dest), str(png)], check=True)
        for f in Path(tmp).glob('*.ktx2'):
            (output / f.name).write_bytes(f.read_bytes())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('recipe', 'photos', 'output'):
        parser.add_argument(name, type=Path)
    parser.add_argument("--retain-weathering", action="store_true", help="Bypass local luminance normalization and exposure fixes")
    parser.add_argument('--token-file', type=Path, help='Fetch source photos into the photos directory')
    args = parser.parse_args()
    recipe = json.loads(args.recipe.read_text())
    if args.retain_weathering:
        recipe["retain_weathering"] = True
        recipe.pop("canopy_exposure_ev", None)
        for view in recipe["views"]:
            view.pop("lit_reference", None)
    if args.token_file:
        fetch_sources(recipe, args.photos, args.token_file)
    build(recipe, args.photos, args.output)
