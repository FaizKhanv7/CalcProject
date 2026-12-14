"""Turn the title into SVG outlines for src/home/titlePath.ts.

    pip install fonttools brotli uharfbuzz skia-pathops
    python animations/title_path.py

Prints the path, the bounds, and the box around each i's dot.
"""
import io
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont

LINES = ["Derivative", "Detective"]
WEIGHT = 600
LINE_HEIGHT = 94  # on a 100 unit type size

font = TTFont(Path(__file__).parent.parent / "public/fonts/instrument-sans-latin.woff2")
font = instantiateVariableFont(font, {"wght": WEIGHT})
removeOverlaps(font)  # or the zoom shows lines where strokes cross
font.flavor = None
data = io.BytesIO()
font.save(data)
shaper = hb.Font(hb.Face(data.getvalue()))
glyphs = font.getGlyphSet()
names = font.getGlyphOrder()
scale = 100 / font["head"].unitsPerEm

path = SVGPathPen(glyphs, ntos=lambda value: format(round(value, 2), "g"))
bounds = BoundsPen(glyphs)
for row, word in enumerate(LINES):
    buffer = hb.Buffer()
    buffer.add_str(word)
    buffer.guess_segment_properties()
    hb.shape(shaper, buffer)
    x = 0
    for info, position in zip(buffer.glyph_infos, buffer.glyph_positions):
        glyph = glyphs[names[info.codepoint]]
        place = (scale, 0, 0, -scale, (x + position.x_offset) * scale, row * LINE_HEIGHT)
        glyph.draw(TransformPen(path, place))
        glyph.draw(TransformPen(bounds, place))
        if word[info.cluster] == "i":
            dot = DecomposingRecordingPen(glyphs)
            glyph.draw(TransformPen(dot, place))
            points = [point for _, args in dot.value for point in args]
            top = min(y for _, y in points)
            corners = [point for point in points if point[1] < top + 20]
            print("dot", word, [round(f(axis), 2) for axis in zip(*corners) for f in (min, max)])
        x += position.x_advance
print("bounds", [round(value, 2) for value in bounds.bounds])
print(path.getCommands())
