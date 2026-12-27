"""Pack Blender visibility data. Requires Pillow. Set TMPDIR to the same path as the bake."""
from pathlib import Path
import tempfile
from PIL import Image,ImageFilter
root=Path(__file__).resolve().parents[1]
for f in ('midland','mainstreet'):
 t=Image.open(Path(tempfile.gettempdir())/(f+'-ao.pgm')).transpose(Image.Transpose.ROTATE_90)
 t=t.filter(ImageFilter.GaussianBlur(.92))
 t.save(root/'assets'/(f+'-ao.png'),optimize=True)
