"""Generate self-contained brand variants from the display face."""
from base64 import b64encode
from pathlib import Path
base = Path(__file__).resolve().parent
assets = base.parent / 'assets'
source = (assets / 'logo.svg').read_text()
face = b64encode((base / 'VOIDGLYPH.ttf').read_bytes()).decode('ascii')
source = source.replace('../fonts/VOIDGLYPH.ttf', 'data:font/ttf;base64,'+face)
source = source.replace('@media(prefers-color-scheme:light){svg{color:#0a2328}}', '')
for key, ink, accent in [('dark','#ffecd5','#f59156'),('light','#0a2328','#ba4f13')]:
    (assets / ('logo-on-'+key+'.svg')).write_text(source.replace('#ffecd5',ink).replace('#f59156',accent))
