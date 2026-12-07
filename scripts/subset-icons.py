"""Subset the official Material Symbols Outlined variable font to the icons we use.

Called by scripts/subset-icons.mjs:  python subset-icons.py <full.woff2> <out.woff2> <names.txt>

Uses fontTools so glyph outlines, hinting and variation deltas (gvar) stay
byte-identical to the full font: icons rasterize exactly as before. Each name
is resolved through the font's own ligature table (some names are aliases),
and the FILL-axis alternate of every kept glyph is kept too.
"""
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

src, out, names_file = sys.argv[1:4]
names = [n for n in open(names_file).read().split() if n]
font = TTFont(src)
cmap = font.getBestCmap()
order = set(font.getGlyphOrder())

ligatures = {}
for lookup in font["GSUB"].table.LookupList.Lookup:
    for st in lookup.SubTable:
        st = getattr(st, "ExtSubTable", st)
        for first, ligs in getattr(st, "ligatures", {}).items():
            for lig in ligs:
                ligatures[(first, *lig.Component)] = lig.LigGlyph

glyphs, missing = set(), []
for name in names:
    key = tuple(cmap.get(ord(c)) for c in name)
    glyph = ligatures.get(key)
    if glyph is None:
        missing.append(name)
        continue
    glyphs.add(glyph)
    if f"{glyph}.fill" in order:
        glyphs.add(f"{glyph}.fill")
if missing:
    sys.exit(f"No ligature for: {', '.join(missing)}")

options = subset.Options()
options.layout_closure = False  # keep only ligatures whose output glyph we keep
options.layout_features = ["*"]
options.name_IDs = [1, 2, 4, 6]
options.name_legacy = False
options.notdef_outline = True
options.glyph_names = False
options.hinting = False
options.flavor = "woff2"
subsetter = subset.Subsetter(options)
subsetter.populate(glyphs=sorted(glyphs), unicodes=[ord(c) for c in "abcdefghijklmnopqrstuvwxyz0123456789_ "])
subsetter.subset(font)
if "fvar" in font:
    axes = {a.axisTag for a in font["fvar"].axes}
    pin = {}
    if "opsz" in axes:
        pin["opsz"] = 20
    if "GRAD" in axes:
        pin["GRAD"] = 0
    if "wght" in axes:
        pin["wght"] = (350, 400)
    if pin:
        font = instantiateVariableFont(font, pin, inplace=False)
        font.flavor = "woff2"
font.save(out)
print(f"{len(names)} icons -> {len(font.getGlyphOrder())} glyphs")
