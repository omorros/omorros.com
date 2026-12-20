"""Let next/og kern the share card titles. Usage: prep-og-font.py <in.ttf> <out.ttf>

The input is Google's static EB Garamond 500 TTF, the one listed for
https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500
when asked with a plain "User-Agent: Mozilla/5.0" header. Needs fontTools.

next/og draws text with opentype.js, which skips GPOS lookups wrapped in
extension lookups, and EB Garamond wraps its kerning that way. Without it a
72px "TrueVoice" shows a gap after the V. So this unwraps the kerning.

It also drops every positive kerning value. next/og spaces words by their
unkerned width and only kerns when it draws them, so a pair kerned apart
(f before i, when no ligature forms) would push a word into the next one.
Kerning that only tightens never overlaps, it just leaves a word space a
hair wider, which is invisible at title size. The 400 weight stays as Google
ships it, because even word spaces matter more than kerning in the 34px line.

The whole font's kerning is too big to fit without the wrapper, so it keeps
the Latin glyphs only, which is all a title uses.
"""
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

EXTENSION = 9
PAIR = 2

font = TTFont(sys.argv[1])
options = subset.Options()
options.layout_features = ['*']
options.name_IDs = ['*']
options.name_languages = ['*']
options.notdef_outline = True
options.glyph_names = True
subsetter = subset.Subsetter(options)
# Basic Latin to Latin Extended-B, Latin Extended Additional, general
# punctuation (curly quotes, the ellipsis), the euro sign, the trade mark and
# the f ligatures.
subsetter.populate(
    unicodes=[*range(0x20, 0x250), *range(0x1E00, 0x1F00), *range(0x2000, 0x2070), 0x20AC, 0x2122, *range(0xFB00, 0xFB07)]
)
subsetter.subset(font)

for lookup in font['GPOS'].table.LookupList.Lookup:
    if lookup.LookupType == EXTENSION:
        inner = [st.ExtSubTable for st in lookup.SubTable]
        lookup.LookupType = inner[0].LookupType
        lookup.SubTable = inner
        lookup.SubTableCount = len(inner)
    if lookup.LookupType != PAIR:
        continue
    for st in lookup.SubTable:
        if st.Format == 1:
            values = [r.Value1 for ps in st.PairSet for r in ps.PairValueRecord]
        else:
            values = [c2.Value1 for c1 in st.Class1Record for c2 in c1.Class2Record]
        for v in values:
            if v is not None and getattr(v, 'XAdvance', 0) > 0:
                v.XAdvance = 0
font.save(sys.argv[2])

# Saving can wrap a lookup again if it outgrows 16-bit offsets, so check.
if any(l.LookupType == EXTENSION for l in TTFont(sys.argv[2])['GPOS'].table.LookupList.Lookup):
    sys.exit(f'{sys.argv[2]}: the kerning is still inside extension lookups')
