"""What a part of the game is, from its name. Whole words only: 'tree' is not in 'Street', 'car' is not in 'carpet'. The one place for these words, also for the camera (camera.py)."""
import re
W=lambda *a:r'\b(?:'+'|'.join(a)+r')\b'
PLANT=W('trees?','lea(?:f|ves)','shrubs?','flowers?','vinca','boxwoods?','evergreens?','elephant','plants?','plantings?','planters?','hedges?','banana')
GROUND=W('ground','roads?','roadway','paving','pavers?','sidewalks?','curbs?','asphalt','lane','crosswalks?')+'|District concrete'
SIGN=r"raised_type|\bletter(?:s|ing)?\b|\bsigns?\b|(?-i:• [A-Z][A-Z0-9 .&'+-]{2,}$)|\bbanners?\b" # the last kind: a part called after what is written on it
LIGHT=W('lamps?','bulbs?','pendants?','streetlights?','string lights?')
SHADE='canopy|awning|cloth|- rods?$|- soffit$' # hangs off a wall
INSIDE='interior|panorama|dining|display back' # seen through the panes, never painted
STREET=W('cars?','bench(?:es)?','posts?','poles?','bollards?','meters?','people','bikes?','trains?','streetcars?','tables?','chairs?','umbrellas?','fences?','sky')
_=lambda p:re.compile(p,re.I)
plant,ground,sign,light,shade,street,inside=map(_,(PLANT,GROUND,SIGN,LIGHT,SHADE,STREET,INSIDE))
def architecture(n):return not any(q.search(n) for q in(plant,ground,sign,light,street))
