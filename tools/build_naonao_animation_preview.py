from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ANIMATION_DIR = ROOT / "assets" / "art" / "character" / "naonao" / "animations"
OUTPUT_DIR = ROOT / "assets" / "art" / "character" / "naonao" / "previews"
OUTPUT_PATH = OUTPUT_DIR / "player_naonao_animation_preview_v02.gif"
BACKGROUND_PATH = ROOT / "assets" / "art" / "backgrounds" / "bg_sky_day_v01.png"
FONT_PATH = Path(r"C:\Windows\Fonts\msyh.ttc")

CANVAS_SIZE = (720, 540)
SPRITE_AREA = (520, 330)
FRAME_COUNT = 6

SEQUENCES = [
    ("待机 IDLE", "player_naonao_idle_sheet_v01.png", 115, 2, 500),
    ("起飞 FLY UP", "player_naonao_fly_up_sheet_v01.png", 85, 2, 500),
    ("下落 FALL", "player_naonao_fall_sheet_v01.png", 120, 2, 500),
    ("受击 HIT", "player_naonao_hit_sheet_v01.png", 90, 2, 650),
    ("失败坠落 DEAD FALL", "player_naonao_dead_fall_sheet_v01.png", 120, 2, 900),
]


def load_background() -> Image.Image:
    if BACKGROUND_PATH.exists():
        source = Image.open(BACKGROUND_PATH).convert("RGB")
        scale = max(CANVAS_SIZE[0] / source.width, CANVAS_SIZE[1] / source.height)
        resized = source.resize(
            (round(source.width * scale), round(source.height * scale)),
            Image.Resampling.LANCZOS,
        )
        left = (resized.width - CANVAS_SIZE[0]) // 2
        top = (resized.height - CANVAS_SIZE[1]) // 2
        return resized.crop((left, top, left + CANVAS_SIZE[0], top + CANVAS_SIZE[1]))
    return Image.new("RGB", CANVAS_SIZE, "#36a8d6")


def split_sheet(path: Path) -> list[Image.Image]:
    sheet = Image.open(path).convert("RGBA")
    frames: list[Image.Image] = []
    for index in range(FRAME_COUNT):
        left = round(index * sheet.width / FRAME_COUNT)
        right = round((index + 1) * sheet.width / FRAME_COUNT)
        cell = sheet.crop((left, 0, right, sheet.height))
        alpha_box = cell.getchannel("A").getbbox()
        if alpha_box is None:
            raise ValueError(f"透明空帧：{path.name} #{index + 1}")
        frames.append(cell.crop(alpha_box))
    return frames


def render_frame(background: Image.Image, sprite: Image.Image, label: str, scale: float) -> Image.Image:
    frame = background.copy().convert("RGBA")
    sprite = sprite.resize(
        (max(1, round(sprite.width * scale)), max(1, round(sprite.height * scale))),
        Image.Resampling.LANCZOS,
    )
    x = (CANVAS_SIZE[0] - sprite.width) // 2
    y = 118 + (SPRITE_AREA[1] - sprite.height) // 2
    frame.alpha_composite(sprite, (x, y))

    draw = ImageDraw.Draw(frame, "RGBA")
    draw.rounded_rectangle((26, 24, 348, 91), radius=24, fill=(27, 55, 60, 178))
    font = ImageFont.truetype(str(FONT_PATH), 30) if FONT_PATH.exists() else ImageFont.load_default()
    draw.text((48, 39), label, font=font, fill=(255, 244, 194, 255))
    draw.text((30, 498), "《闹闹不会飞》动画预览 v0.1", font=font, fill=(255, 255, 255, 220))
    return frame.convert("RGB")


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    background = load_background()
    loaded = [(label, split_sheet(ANIMATION_DIR / filename), speed, loops, hold)
              for label, filename, speed, loops, hold in SEQUENCES]

    max_width = max(sprite.width for _, sprites, _, _, _ in loaded for sprite in sprites)
    max_height = max(sprite.height for _, sprites, _, _, _ in loaded for sprite in sprites)
    scale = min(SPRITE_AREA[0] / max_width, SPRITE_AREA[1] / max_height)

    gif_frames: list[Image.Image] = []
    durations: list[int] = []
    for label, sprites, speed, loops, hold in loaded:
        rendered = [render_frame(background, sprite, label, scale) for sprite in sprites]
        for _ in range(loops):
            gif_frames.extend(rendered)
            durations.extend([speed] * len(rendered))
        durations[-1] += hold

    # Use one shared palette and store complete frames. Some embedded previewers
    # mishandle optimized delta frames and leave the previous pose as a ghost.
    palette_source = gif_frames[0].quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    paletted_frames = [palette_source]
    paletted_frames.extend(
        frame.quantize(palette=palette_source, dither=Image.Dither.FLOYDSTEINBERG)
        for frame in gif_frames[1:]
    )
    paletted_frames[0].save(
        OUTPUT_PATH,
        save_all=True,
        append_images=paletted_frames[1:],
        duration=durations,
        loop=0,
        optimize=False,
        disposal=1,
    )
    print(f"Created: {OUTPUT_PATH}")
    print(f"Size: {CANVAS_SIZE[0]}x{CANVAS_SIZE[1]}")
    print(f"Frames: {len(gif_frames)}")
    print(f"Duration: {sum(durations) / 1000:.2f}s")


if __name__ == "__main__":
    main()
