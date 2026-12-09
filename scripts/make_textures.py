"""Generate the material textures in assets/textures.

Each texture is a colourless "shading map": transparent where the surface is its plain colour,
black with some opacity where it is darker (grain lines, pores, the shadows between threads) and
white with some opacity where it is lighter. Laid over a coloured shape, it gives that shape the
material's texture in any colour, so every wood, palette and theme keeps working.

Run from the repository root:  python3 scripts/make_textures.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets" / "textures"
rng = np.random.default_rng(7)


def smooth_noise(h, w, cells_y, cells_x):
    """Seamless smooth noise in [0, 1]: random values on a coarse grid, wrapped and resized."""
    grid = rng.random((cells_y, cells_x))
    tiled = np.tile(grid, (3, 3))
    img = Image.fromarray((tiled * 255).astype(np.uint8)).resize((w * 3, h * 3), Image.BICUBIC)
    a = np.asarray(img, dtype=np.float32)[h : 2 * h, w : 2 * w] / 255.0
    return a


def fbm(h, w, base_y, base_x, octaves=5, gain=0.5):
    """Layered noise: big soft shapes plus finer and finer detail."""
    total = np.zeros((h, w), np.float32)
    amp, norm = 1.0, 0.0
    for o in range(octaves):
        total += amp * smooth_noise(h, w, max(1, base_y * 2**o), max(1, base_x * 2**o))
        norm += amp
        amp *= gain
    return total / norm


def normalise(a):
    a = a - a.mean()
    return a / (np.abs(a).max() + 1e-6)


def save(name, light, strength=1.0, highlights=1.0):
    """light: -1 (darkest) .. 1 (lightest). Writes black/white with alpha.

    `highlights` scales only the lighter parts: below 1 keeps a texture from washing out dark colours.
    """
    light = np.clip(light * strength, -1, 1)
    light = np.where(light > 0, light * highlights, light)
    h, w = light.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = np.where(light[..., None] > 0, 255, 0)
    rgba[..., 3] = (np.abs(light) * 255).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(OUT / f"{name}.png", optimize=True)
    print(name, (OUT / f"{name}.png").stat().st_size // 1024, "KB")


def wood(h=1024, w=512):
    """Long grain running top to bottom: growth rings bent by the figure, fibres and pores."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    figure = fbm(h, w, 2, 4, octaves=4)  # slow wandering of the rings
    rings = 0.5 + 0.5 * np.sin(2 * np.pi * (x / w * 30 + figure * 1.6))
    latewood = rings**9  # thin dark lines where each year's growth ends
    broad = fbm(h, w, 2, 10, octaves=3)  # wide lighter and darker streaks
    fibres = fbm(h, w, 6, 128, octaves=3)  # fine fibres, stretched along the grain
    pores = (rng.random((h, w)) > 0.992).astype(np.float32)
    pores = np.asarray(Image.fromarray((pores * 255).astype(np.uint8)).resize((w, h // 3)).resize((w, h)), np.float32) / 255
    light = -0.55 * latewood + 0.4 * normalise(broad) + 0.45 * normalise(fibres) - 0.5 * pores
    return normalise(light)


def plaster(n=512):
    """A hand-finished wall: soft clouds of light and shade, and a fine speckled grain."""
    clouds = fbm(n, n, 3, 3, octaves=6, gain=0.55)
    speck = rng.normal(0, 1, (n, n)).astype(np.float32)
    return normalise(normalise(clouds) * 0.85 + speck * 0.12)


def weave(n=128, cell=4):
    """Woven wool: threads going over and under, each a little rounded, with uneven yarn."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    over = ((x // cell + y // cell) % 2) * 2 - 1  # which thread is on top
    across = np.sin(np.pi * (y % cell) / cell)  # roundness of a horizontal thread
    along = np.sin(np.pi * (x % cell) / cell)
    thread = np.where(over > 0, across, along)
    yarn = fbm(n, n, 8, 8, octaves=3)
    return normalise(0.8 * (thread - 0.6) + 0.18 * normalise(yarn))


def paper(n=512):
    """Laid paper: faint mottling and short fibres."""
    mottle = fbm(n, n, 6, 6, octaves=6, gain=0.6)
    speck = rng.normal(0, 1, (n, n)).astype(np.float32)
    return normalise(normalise(mottle) * 0.5 + speck * 0.25)


def cloth(h=256, w=64):
    """Book cloth: a fine crossweave with a little unevenness."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    hatch = np.sin(np.pi * x / 1.5) * 0.5 + np.sin(np.pi * y / 1.5) * 0.5
    uneven = fbm(h, w, 16, 4, octaves=3)
    return normalise(hatch * 0.25 + normalise(uneven) * 0.5)


def grain(n=256):
    """Film grain: fine noise over the whole picture, the texture of a photograph."""
    g = rng.normal(0, 1, (n, n)).astype(np.float32)
    g = np.asarray(Image.fromarray(((g * 40 + 128).clip(0, 255)).astype(np.uint8)).resize((n, n), Image.BILINEAR), np.float32)
    return normalise(g - 128)


if __name__ == "__main__":
    w = wood()
    save("wood", w, highlights=0.4)
    save("wood-across", np.rot90(w), highlights=0.4)
    save("plaster", plaster())
    save("weave", weave())
    save("paper", paper())
    save("cloth", cloth(), strength=0.7)
    save("grain", grain())
