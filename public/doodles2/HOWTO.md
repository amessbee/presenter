# DIY: Straighten, clean up, and smooth hand-drawn doodle photos

This explains how to take a photo/screenshot of a hand-drawn doodle — cropped
into an irregular "torn paper" shape, maybe on a gridded notebook page, maybe
a little low-res or jagged — and turn it into a clean, transparent-background
PNG with just the ink, ready to drop into a slide deck or web page.

The whole thing is one Python script (`straighten_and_clean.py`, in this
same folder). This doc explains what it does and how to run it, so you can
reproduce or adapt the process yourself.

## What "clean" means here

Before → after, in three steps:

1. **Straighten**: the input photo has been cut out along a jagged,
   irregular outline (a "torn paper" shape) and may be tilted. We crop it to
   a plain straight rectangle instead.
2. **Remove the grid**: if the doodle was drawn on graph/grid paper, the pale
   grid lines are erased, leaving clean paper.
3. **Remove the background / smooth strokes**: the paper color is dropped
   entirely so only the ink remains, on a transparent background — and if
   the source photo was low-resolution (jagged, "staircase" stroke edges),
   the image is upscaled and lightly smoothed so it still looks clean at
   normal display size.

## Prerequisites

- Python 3
- These packages: `pip3 install pillow numpy scipy`

That's it — no OpenCV, no ML models. Everything here is plain pixel-color
math (numpy array masks) plus a couple of standard image-processing
primitives from `scipy.ndimage` and `PIL.ImageFilter`.

## Running it

```bash
python3 straighten_and_clean.py <input_dir> <output_dir>
```

It processes every `.png` in `<input_dir>` and writes the cleaned-up result
to `<output_dir>` under the same filename. Run it on a copy of your images
first and eyeball the results before overwriting your originals.

## How it works, step by step

The script has three functions, run in sequence for each image
(`straighten_and_degrid` → `matte_to_transparent` → `smooth`). Each one
takes the previous step's output.

### 1. `straighten_and_degrid` — crop to a rectangle and erase the grid

The input is an RGBA PNG where the "torn paper" shape is opaque and
everything outside it is transparent (alpha = 0).

1. **Find the bounding box.** Look at every pixel with alpha > 10, find the
   min/max row and column, and crop to that rectangle. This is the
   "straightening" — it turns the irregular outline into a plain rectangle.
   The corners that fall inside the rectangle but were outside the original
   torn shape are now holes we need to fill in.
2. **Classify every pixel by color:**
   - **Ink**: dark pixels (red channel < 120). Handwriting/drawing ink is
     always much darker than paper, in any color.
   - **Grid line**: pixels that are noticeably more blue than red
     (`blue - red > 4`) and aren't ink. Pale blue-gray grid lines satisfy
     this; cream/white paper does not (its blue channel is if anything a
     touch *lower* than red).
   - **Everything else**: paper background.
   - If grid pixels make up less than 0.5% of the opaque area, we decide
     there's no grid and skip grid removal for this image.
3. **Figure out the paper's true color**: take the median color of paper
   pixels (excluding ink and grid, each dilated a couple pixels outward so
   we don't sample right at a stroke/line edge). That gives one flat "paper
   color" for this image.
4. **Fill the holes**: 
   - The corner areas outside the original torn shape get filled with the
     flat paper color directly. (Using nearest-neighbor lookups here instead
     would streak, because those holes can be large and far from any real
     paper pixel — flat fill avoids that.)
   - The grid-line pixels get filled from the *nearest* real paper pixel
     instead of the flat color. Grid holes are thin, so "nearest real pixel"
     is always close by, which preserves any subtle shading/vignette in the
     paper instead of flattening it everywhere.
5. Ink pixels are left completely untouched throughout.

The output is a fully opaque rectangular image: clean paper, original ink,
no grid.

### 2. `matte_to_transparent` — drop the background, keep only the ink

Now that the background is one flat color, we can recover "how much ink,
how much background" for every pixel and throw the background away.

1. **Find the background color** as the single most common RGB color in the
   image (with a flat paper background this is exact, not a median/guess).
2. **Find the ink color**: take pixels that are far from the background
   color (Euclidean distance > 40), then take the darkest 5% of *those* (by
   R+G+B) and use their median color. Why the darkest 5% and not just "far
   from background"? Thin pen strokes are mostly antialiased edge pixels
   (a blend of ink and paper), so a plain average over "ink-ish" pixels
   comes out too light/gray. The darkest slice is the actual solid ink core.
3. **Solve for alpha per pixel.** Assume every pixel is a blend of the ink
   color and the background color: `pixel = alpha*ink + (1-alpha)*bg`. That
   lets us recover `alpha` for each pixel by projecting `(bg - pixel)` onto
   the `(bg - ink)` direction and clamping to `[0, 1]`. This is standard
   alpha-matting math, simplified because we already know both endpoint
   colors.
4. **Output**: every pixel gets the *ink* color with the computed alpha —
   so where alpha is high you see solid ink, where it's low it's
   transparent, and in between you get the same smooth antialiased edge the
   original photo had, just without any paper color mixed in.
5. **Crop again**, tightly this time, to the bounding box of pixels with
   alpha > 5 (plus a small 4px pad), so you're not left with a large empty
   transparent margin.

### 3. `smooth` — fix jagged/pixelated edges

Some source photos are simply lower-resolution than others, so their ink
strokes show visible "staircase" jaggedness once you remove the soft paper
background around them. Two things fix this:

1. **Upscale** any image whose longer side is under 1400px, up to 1400px,
   using Lanczos resampling (`Image.LANCZOS`) — good at preserving edges
   while enlarging.
2. **Lightly blur just the alpha channel** (not the color) by a small
   radius (roughly 0.6–1.4px, scaled to how much upscaling happened) to
   round off jagged edges into smooth antialiasing.

**Order matters here.** Upscale first, *then* blur — not the other way
around. If you blur a small, hard-edged image first and enlarge it
afterward, the enlarging step's resampling can turn the blur into
blocky/ringing artifacts instead of smoothing anything. Blurring after
upscaling irons out that resampling noise instead of amplifying it.

## Tuning it for your own images

- **Grid not fully removed / too much removed**: adjust the `(B - R) > 4`
  threshold in `straighten_and_degrid` — raise it if too much paper is being
  treated as "grid", lower it if grid remnants remain.
- **Ink getting picked up as background (or vice versa)** in
  `matte_to_transparent`: adjust the `dist > 40` threshold, or the `5`th
  percentile used to find the "core" ink color.
- **Still jagged after smoothing**: raise `TARGET_LONG_SIDE` and/or the blur
  radius clamp range in `smooth`.

All of these are plain numeric constants near the top of each function —
there's no model or magic, just print intermediate masks as images
(`Image.fromarray((mask*255).astype('uint8')).save(...)`) if you want to see
exactly what a given step is doing to your specific photos.
