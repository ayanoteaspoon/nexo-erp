"""Generates lean Latin subsets for Signal's self-hosted UI fonts from @fontsource-variable.

  uv run --quiet --with 'fonttools[woff]' --with brotli python scripts/subset-fonts.py
"""
import os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "src", "assets", "fonts")

USED_SYMBOLS = [
    0x00A0, 0x00A3, 0x00A5, 0x00A9, 0x00AB, 0x00B0, 0x00B1, 0x00B2, 0x00B7, 0x00BB,
    0x00D7, 0x00F7, 0x0394,
    0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2039, 0x203A,
    0x20AC, 0x2190, 0x2191, 0x2192, 0x2193, 0x2194, 0x21C4, 0x2212, 0x2265, 0x2318,
    0x25C6, 0x2713, 0xFDFC,
]
LATIN_UNICODES = list(range(0x20, 0x7F)) + USED_SYMBOLS


def opt_font(src_rel: str, out_name: str, axes: dict | None, unicodes: list[int] | None, features=None):
    src = os.path.join(ROOT, src_rel)
    out = os.path.join(OUT_DIR, out_name)
    f = TTFont(src)
    if unicodes is not None:
        opts = subset.Options()
        opts.glyph_names = False
        opts.hinting = True
        opts.layout_features = features if features is not None else ["kern", "tnum"]
        opts.name_IDs = [1, 2, 4, 6]
        opts.name_legacy = False
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=unicodes)
        sub.subset(f)
    if axes:
        f = instantiateVariableFont(f, axes, inplace=False)
    f.flavor = "woff2"
    f.save(out)
    print(f"{os.path.basename(src)} ({os.path.getsize(src)/1024:.1f} KB) -> {out_name} ({os.path.getsize(out)/1024:.1f} KB)")


opt_font(
    "node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2",
    "archivo-display.woff2",
    {"wght": 800, "wdth": 125},
    LATIN_UNICODES,
    features=["*"],
)
opt_font(
    "node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
    "jetbrains-mono-latin.woff2",
    {"wght": (400, 700)},
    LATIN_UNICODES,
    features=["kern", "tnum"],
)
opt_font(
    "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    "manrope-latin.woff2",
    None,
    LATIN_UNICODES,
    features=["*"],
)
