"""Rebuild a CFF (.otf/.woff) font's glyph programs so browsers accept it.

Some older fonts open in desktop apps but fail the browser's font check
(Chrome/Firefox "OTS parsing error: CFF ... CharStrings"). A common cause is
accented letters built with the deprecated "seac" accent composition.
This script redraws every glyph as a plain outline and saves .otf and .woff2.

Kept: outlines, advance widths, kerning/features, names, cmap.
Dropped: hinting and subroutines (not needed for on-screen specimens).

Usage (needs: pip install fonttools brotli):
  python3 repair-cff-font.py input.otf output-path-without-extension
"""
import sys

from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont


def rebuild(source, output_base):
    font = TTFont(source)
    cff = font["CFF "].cff
    top = cff.topDictIndex[0]
    charstrings = top.CharStrings
    private = top.Private

    for name in font.getGlyphOrder():
        width = font["hmtx"][name][0]
        pen = T2CharStringPen(width, charstrings)
        charstrings[name].draw(pen)  # decomposes seac accents into real outlines
        charstrings[name] = pen.getCharString(private=private, globalSubrs=cff.GlobalSubrs)

    # The redrawn glyphs no longer call local subroutines.
    if "Subrs" in private.rawDict:
        del private.rawDict["Subrs"]
    if hasattr(private, "Subrs"):
        del private.Subrs

    font.save(f"{output_base}.otf")
    font.flavor = "woff2"
    font.save(f"{output_base}.woff2")
    print(f"Saved {output_base}.otf and {output_base}.woff2 ({len(font.getGlyphOrder())} glyphs)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    rebuild(sys.argv[1], sys.argv[2])
