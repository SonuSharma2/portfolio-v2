"""Turn public/Sonu_Sharma_CV.pdf into the page images shown in the CV preview.

Run after changing the CV:  pip install pymupdf pillow  then  python scripts/cv-preview.py
"""
import hashlib, io, json
from pathlib import Path
import pymupdf
from PIL import Image

root = Path(__file__).resolve().parent.parent
pdf = root / 'public' / 'Sonu_Sharma_CV.pdf'
for old in (root / 'public').glob('cv-page-*.webp'):
    old.unlink()
pages = []
for n, page in enumerate(pymupdf.open(pdf), 1):
    pix = page.get_pixmap(dpi=170)
    Image.open(io.BytesIO(pix.tobytes('png'))).save(root / 'public' / f'cv-page-{n}.webp', quality=82, method=6)
    pages.append({'src': f'/cv-page-{n}.webp', 'width': pix.width, 'height': pix.height})
info = {'sha256': hashlib.sha256(pdf.read_bytes()).hexdigest(), 'pages': pages}
(root / 'src' / 'data' / 'cv.json').write_text(json.dumps(info, indent=2) + '\n', encoding='utf-8')
print(f'{len(pages)} pages')
