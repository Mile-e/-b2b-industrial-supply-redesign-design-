import json, sys
from PIL import Image, ImageDraw, ImageFont
out, manifest = sys.argv[1], sys.argv[2]
shots = json.load(open(manifest))["images"]
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 40)
    small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 26)
except OSError:
    font = small = ImageFont.load_default()
for s in shots:
    w, h = s["width"], s["height"]
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):  # soft teal -> sand gradient
        t = y / h
        d.line([(0, y), (w, y)], fill=(int(214 + 30*t), int(232 - 6*t), int(229 - 30*t)))
    d.text((w/2, h/2 - 30), "PRIVREMENA SLIKA", font=font, fill=(15, 92, 99), anchor="mm")
    d.text((w/2, h/2 + 25), s["file"], font=small, fill=(60, 80, 80), anchor="mm")
    img.save(f"{out}/{s['file']}", "JPEG", quality=70, optimize=True)
print(len(shots), "placeholders")
