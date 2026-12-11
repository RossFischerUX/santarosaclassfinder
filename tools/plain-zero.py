"""Give Atkinson Hyperlegible Next a plain (unslashed) zero.

The font draws "0" as an outer oval plus two counter pieces with the slash left between them, and has no
OpenType alternate for a plain zero. This keeps the zero's outer contour and replaces the two pieces with
the letter O's counter, scaled into the zero's counter box at every point of the weight axis (gvar).
"zero.tf" (tabular) is a composite of "zero", so it follows.

The OFL (src/fonts/AtkinsonHyperlegibleNext-OFL.txt) allows modified versions; the font has no Reserved
Font Name. Run once after updating the font files (needs fonttools and brotli: pip install fonttools brotli):

    python3 tools/plain-zero.py src/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import ttProgram
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib.iup import iup_delta


def full_deltas(var, coords, ends):
    """Tuple variation deltas with every point filled in (IUP-optimised ones have None)."""
    d = var.coordinates
    if all(x is not None for x in d):
        return [tuple(x) for x in d]
    n = len(coords)  # includes the 4 phantom points
    body = iup_delta([x for x in d[: n - 4]], coords[: n - 4], ends) if any(x is None for x in d[: n - 4]) else d[: n - 4]
    phantoms = [x if x is not None else (0, 0) for x in d[n - 4 :]]
    return [tuple(x) for x in body] + [tuple(x) for x in phantoms]


def bbox(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def fit(pts, src, dst):
    sx = (dst[2] - dst[0]) / (src[2] - src[0])
    sy = (dst[3] - dst[1]) / (src[3] - src[1])
    return [(dst[0] + (x - src[0]) * sx, dst[1] + (y - src[1]) * sy) for x, y in pts]


def main(path):
    font = TTFont(path)
    glyf, gvar = font["glyf"], font["gvar"]
    zero, oh = glyf["zero"], glyf["O"]
    if zero.numberOfContours != 3 or oh.numberOfContours != 2:
        sys.exit(f"{path}: zero already plain or outlines changed; nothing done")

    zc = zero.getCoordinates(glyf)[0]
    oc = oh.getCoordinates(glyf)[0]
    zc, oc = list(zc), list(oc)
    zero_ends, o_ends = list(zero.endPtsOfContours), list(oh.endPtsOfContours)
    outer_n = zero_ends[0] + 1
    o_inner = slice(o_ends[0] + 1, o_ends[1] + 1)

    # Phantom points (side bearings) for gvar: glyf coords + 4 phantoms.
    def with_phantoms(name, coords):
        return coords + [tuple(p) for p in glyf._getPhantomPoints(name, font["hmtx"].metrics, getattr(font.get("vmtx"), "metrics", None))]

    zc_full = with_phantoms("zero", zc)
    oc_full = with_phantoms("O", oc)

    z_inner_default = zc[outer_n:]
    o_inner_default = oc[o_inner]
    new_inner_default = fit(o_inner_default, bbox(o_inner_default), bbox(z_inner_default))

    # Variations: keep the zero's tuples (same regions), rebuild the counter's deltas inside each.
    o_vars = {tuple(sorted(v.axes.items())): v for v in gvar.variations.get("O", [])}
    new_vars = []
    for zv in gvar.variations["zero"]:
        key = tuple(sorted(zv.axes.items()))
        zd = full_deltas(zv, zc_full, zero_ends)
        ov = o_vars.get(key)
        od = full_deltas(ov, oc_full, o_ends) if ov else [(0, 0)] * len(oc_full)
        z_inner_var = [(x + dx, y + dy) for (x, y), (dx, dy) in zip(z_inner_default, zd[outer_n : len(zc)])]
        o_inner_var = [(x + dx, y + dy) for (x, y), (dx, dy) in zip(o_inner_default, od[o_inner])]
        moved = fit(o_inner_var, bbox(o_inner_var), bbox(z_inner_var))
        inner_d = [(round(mx - x), round(my - y)) for (mx, my), (x, y) in zip(moved, new_inner_default)]
        deltas = zd[:outer_n] + inner_d + zd[len(zc) :]
        new_vars.append(TupleVariation(dict(zv.axes), deltas))

    coords = zc[:outer_n] + [(round(x), round(y)) for x, y in new_inner_default]
    zero.coordinates = GlyphCoordinates(coords)
    zero.flags = bytearray(list(zero.flags[:outer_n]) + list(oh.flags[o_inner]))
    zero.endPtsOfContours = [outer_n - 1, len(coords) - 1]
    zero.numberOfContours = 2
    zero.program = ttProgram.Program()  # any hinting referred to the old point numbers
    zero.program.fromBytecode(b"")
    zero.recalcBounds(glyf)
    gvar.variations["zero"] = new_vars
    font.save(path)
    print(f"{path}: zero is plain now ({len(coords)} points, {len(new_vars)} variations)")


if __name__ == "__main__":
    for p in sys.argv[1:]:
        main(p)
