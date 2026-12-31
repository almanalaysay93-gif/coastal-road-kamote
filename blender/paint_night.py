"""Which windows of the house walls and the towers are lit at night: pictures for the glow, black everywhere else. usage: python paint_night.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = Path(__file__).parent.parent / 'site/assets'; R = np.random.default_rng(11)
W = Image.new('RGB', (1024, 1024)); d = ImageDraw.Draw(W)
for x, y, w, h, c in ((70, 120, 130, 130, '#ffc27a'), (570, 130, 150, 120, '#e8f0ff'), (820, 130, 140, 120, '#ffb866'), (320, 640, 140, 130, '#ffcf8f'), (560, 690, 240, 210, '#ffe2b0')):      # same places as in paint_props.py
    d.rectangle([x, y, x + w, y + h], fill=c)
    for i in range(1, 6): d.line([x + w * i // 5, y, x + w * i // 5, y + h], fill='#5a4327', width=4)
W.filter(ImageFilter.GaussianBlur(2)).resize((512, 512)).save(OUT / 'walls_night.jpg', quality=85)
T = Image.new('RGB', (512, 512)); d = ImageDraw.Draw(T)
for r in range(6):
    for c in range(6):
        if R.random() < .42: d.rectangle([c * 85 + 10, r * 85 + 16, c * 85 + 74, r * 85 + 50], fill=['#ffcc88', '#ffe3b8', '#dfeaff', '#ffb45e'][R.integers(4)])
T.save(OUT / 'tower_night.jpg', quality=85)
