"""Generate the tileable texture overlays in assets/textures/.

Each texture is neutral: darker-than-average areas are black with some alpha, lighter
areas white with some alpha. Laid over any coloured surface, they add grain without
changing its hue. FFT-filtered noise is periodic, so every texture tiles seamlessly.

Run: python3 scripts/make-textures.py
"""
import os

import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'textures')
rng = np.random.default_rng(7)


def noise(w, h, beta=2.0, sx=1.0, sy=1.0, lo=0.0):
    """Periodic 1/f^beta noise; sx/sy stretch it (larger = smoother along that axis)."""
    white = rng.standard_normal((h, w))
    ky = np.fft.fftfreq(h)[:, None] * h
    kx = np.fft.fftfreq(w)[None, :] * w
    k = np.sqrt((kx * sx) ** 2 + (ky * sy) ** 2)
    k[0, 0] = 1
    f = 1 / k ** (beta / 2)
    f[k < lo] = 0
    f[0, 0] = 0
    n = np.real(np.fft.ifft2(np.fft.fft2(white) * f))
    return (n - n.mean()) / (n.std() + 1e-9)


def save(name, v, strength, light=0.35):
    """v: zero-centred field. Writes black/white with alpha proportional to |v|.
    `light` scales the white (highlight) side relative to the dark side."""
    v = np.clip(v / 3, -1, 1)
    a = np.abs(v) * strength * np.where(v < 0, 1.0, light)
    rgb = np.where(v[..., None] < 0, 0, 255).repeat(3, axis=2)
    img = np.dstack([rgb, (a * 255).round()]).astype(np.uint8)
    path = os.path.join(OUT, name)
    Image.fromarray(img, 'RGBA').save(path, optimize=True)
    print(name, os.path.getsize(path) // 1024, 'KB')


def wood(w=256, h=512):
    """Vertical plank grain: warped growth rings, fine fibres and a few pores."""
    y, x = np.mgrid[0:h, 0:w]
    warp = noise(w, h, 3.2, sx=1, sy=8) * 9 + noise(w, h, 2.6, sx=1, sy=3) * 3
    rings = np.sin((x + warp) / w * 2 * np.pi * 7)
    latewood = -np.clip(rings, 0, 1) ** 6  # thin dark lines, wide pale earlywood
    fibres = noise(w, h, 1.4, sx=1, sy=18)
    pores = (noise(w, h, 0.6, sx=1, sy=6) > 2.6) * -1.5
    figure = noise(w, h, 3.5, sx=1, sy=5)
    return latewood * 1.6 + fibres * 0.35 + pores + figure * 0.5


def leather(n=256):
    base = noise(n, n, 1.6)
    pebble = -np.abs(noise(n, n, 2.2))  # creases between pebbles
    fine = noise(n, n, 0.4)
    return pebble * 1.5 + base * 0.4 + fine * 0.5


def cloth(n=128):
    """Book cloth: a fine linen weave with slubs."""
    y, x = np.mgrid[0:n, 0:n]
    period = 4
    warp_ = np.sin(x / period * np.pi) ** 2
    weft = np.sin(y / period * np.pi) ** 2
    over = ((x // period + y // period) % 2) * 2 - 1
    weave = (warp_ - weft) * over
    slub = noise(n, n, 1.5, sx=6, sy=1) * 0.5 + noise(n, n, 1.5, sx=1, sy=6) * 0.5
    return weave * 1.2 + slub * 0.9 + noise(n, n, 0.3) * 0.5


def paper(n=256):
    return noise(n, n, 1.4) * 0.8 + noise(n, n, 0.2) * 0.6 + noise(n, n, 1.0, sx=3, sy=1) * 0.4


def plaster(n=512):
    return noise(n, n, 3.0) * 1.2 + noise(n, n, 1.6) * 0.5 + noise(n, n, 0.2) * 0.35


os.makedirs(OUT, exist_ok=True)
save('wood.png', wood(), 0.42, light=0.25)
save('leather.png', leather(), 0.45, light=0.3)
save('cloth.png', cloth(), 0.35, light=0.5)
save('paper.png', paper(), 0.2, light=0.5)
save('plaster.png', plaster(), 0.35, light=0.5)
