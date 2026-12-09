"""
Straighten irregular-crop doodle photos, remove any graph-paper grid,
matte the paper background out to transparency, and smooth jagged/
pixelated stroke edges.

Usage:
    python3 straighten_and_clean.py <input_dir> <output_dir>

See HOWTO.md in this directory for the full explanation.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import binary_dilation, distance_transform_edt

TARGET_LONG_SIDE = 1400


def straighten_and_degrid(arr):
    """Crop an irregular torn-paper RGBA image to a straight rectangle and
    remove any grid lines, filling holes with the paper's own background
    color. Returns an opaque RGBA array."""
    A = arr[..., 3]
    amask = A > 10
    ys, xs = np.where(amask)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    crop = arr[y0:y1 + 1, x0:x1 + 1].copy()

    R, G, B, A = crop[..., 0], crop[..., 1], crop[..., 2], crop[..., 3]
    h, w = crop.shape[:2]

    strong_alpha = A > 200
    ink_mask = (R < 120) & strong_alpha
    # grid lines are pale blue-gray: noticeably more blue than red, unlike
    # the cream paper (B < R) or the dark ink (very low R)
    grid_mask = ((B - R) > 4) & strong_alpha & (~ink_mask)
    has_grid = grid_mask.sum() > 0.005 * strong_alpha.sum()
    if not has_grid:
        grid_mask = np.zeros_like(grid_mask)

    ink_dil = binary_dilation(ink_mask, iterations=2)
    grid_dil = binary_dilation(grid_mask, iterations=3) if has_grid else grid_mask

    hole = ((A <= 200) | grid_dil) & (~ink_mask)
    source_valid = strong_alpha & (~ink_dil) & (~grid_dil)

    if source_valid.sum() == 0:
        flatR, flatG, flatB = 245.0, 244.0, 230.0
    else:
        flatR = float(np.median(R[source_valid]))
        flatG = float(np.median(G[source_valid]))
        flatB = float(np.median(B[source_valid]))

    # thin grid-line holes: fill from the nearest true background pixel
    # (short distance, so no streaking); corner holes from outside the
    # original torn shape: flat paper color (avoids streaks over big areas)
    outside_hole = (A <= 200) & (~ink_mask)
    grid_hole = grid_dil & (~ink_mask) & (~outside_hole)

    if source_valid.sum() > 0:
        ind = distance_transform_edt(~source_valid, return_distances=False, return_indices=True)
        nnR, nnG, nnB = R[tuple(ind)], G[tuple(ind)], B[tuple(ind)]
    else:
        nnR = np.full((h, w), flatR)
        nnG = np.full((h, w), flatG)
        nnB = np.full((h, w), flatB)

    fillR = np.where(grid_hole, nnR, flatR)
    fillG = np.where(grid_hole, nnG, flatG)
    fillB = np.where(grid_hole, nnB, flatB)

    eff_alpha = A.copy()
    eff_alpha[hole] = 0
    a_norm = eff_alpha / 255.0

    finalR = R * a_norm + fillR * (1 - a_norm)
    finalG = G * a_norm + fillG * (1 - a_norm)
    finalB = B * a_norm + fillB * (1 - a_norm)

    out = np.stack([finalR, finalG, finalB, np.full((h, w), 255.0)], axis=-1)
    return np.clip(out, 0, 255).astype(np.uint8)


def matte_to_transparent(arr):
    """Given an opaque RGBA array with a flat paper background and dark ink
    strokes, recover the ink color/alpha and drop the background to
    transparent. Returns a tightly-cropped RGBA array."""
    arr = arr.astype(np.float64)
    R, G, B, A = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    h, w = arr.shape[:2]

    flat = arr[..., :3].reshape(-1, 3)
    colors, counts = np.unique(flat.astype(np.uint8), axis=0, return_counts=True)
    bg = colors[np.argmax(counts)].astype(np.float64)

    dist = np.linalg.norm(arr[..., :3] - bg, axis=-1)
    ink_pixels_mask = dist > 40
    if ink_pixels_mask.sum() < 20:
        return arr.astype(np.uint8)

    brightness = arr[..., :3][ink_pixels_mask].sum(axis=1)
    core_cutoff = np.percentile(brightness, 5)
    core_mask = brightness <= core_cutoff
    ink = np.median(arr[..., :3][ink_pixels_mask][core_mask], axis=0)

    diff_bg_pixel = bg[None, None, :] - arr[..., :3]
    diff_bg_ink = bg - ink
    denom = float(np.dot(diff_bg_ink, diff_bg_ink))
    alpha = np.clip((diff_bg_pixel @ diff_bg_ink) / denom, 0.0, 1.0)

    out_rgb = np.broadcast_to(ink, (h, w, 3)).copy()
    out_alpha = alpha * 255.0 * (A / 255.0)
    out = np.clip(np.dstack([out_rgb, out_alpha]), 0, 255).astype(np.uint8)

    mask = out[..., 3] > 5
    if mask.any():
        ys, xs = np.where(mask)
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        pad = 4
        y0, x0 = max(0, y0 - pad), max(0, x0 - pad)
        y1, x1 = min(h - 1, y1 + pad), min(w - 1, x1 + pad)
        out = out[y0:y1 + 1, x0:x1 + 1]
    return out


def smooth(im):
    """Upscale small/low-res images and lightly blur the alpha channel so
    jagged, pixelated stroke edges look clean at display size. Upscaling
    first (before blurring) matters: blurring a small hard-edged image and
    then enlarging it amplifies resampling ringing into blocky artifacts,
    while blurring after upscaling smooths that ringing away instead."""
    w, h = im.size
    long_side = max(w, h)
    factor = max(1.0, TARGET_LONG_SIDE / long_side)
    if factor > 1.01:
        new_size = (max(1, round(w * factor)), max(1, round(h * factor)))
        im = im.resize(new_size, Image.LANCZOS)

    blur_radius = float(np.clip(factor * 0.9, 0.6, 1.4))
    r, g, b, a = im.split()
    a = a.filter(ImageFilter.GaussianBlur(radius=blur_radius))
    return Image.merge('RGBA', (r, g, b, a))


def main():
    src_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    for fpath in sorted(glob.glob(os.path.join(src_dir, '*.png'))):
        fname = os.path.basename(fpath)
        arr = np.array(Image.open(fpath).convert('RGBA')).astype(np.float64)
        straight = straighten_and_degrid(arr)
        transparent = matte_to_transparent(straight)
        im = smooth(Image.fromarray(transparent, 'RGBA'))
        im.save(os.path.join(out_dir, fname))
        print(fname, '->', im.size)


if __name__ == '__main__':
    main()
