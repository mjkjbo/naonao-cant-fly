from pathlib import Path
from collections import deque
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "art" / "character" / "naonao" / "animations"
OUTPUT = ROOT / "assets" / "resources" / "art" / "player"
CANVAS_SIZE = (512, 384)
CONTENT_SIZE = (476, 354)
PURE_CHARACTER_STATES = {"idle", "fly_up", "fall"}
KNOWN_ARTIFACT_MASKS = {
    ("idle", 4): (420, 0, 512, 130),
}

# The generated source sheets are visually arranged in six columns, but their
# poses do not use equal-width cells. These cuts follow the real alpha valleys.
CUTS = {
    "idle": [0, 370, 718, 1053, 1387, 1736, 2103],
    "fly_up": [0, 388, 775, 1122, 1444, 1807, 2172],
    "fall": [0, 407, 796, 1118, 1455, 1803, 2172],
    "hit": [0, 384, 787, 1175, 1537, 1841, 2172],
    "dead_fall": [0, 416, 813, 1169, 1537, 1854, 2172],
}


def alpha_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    alpha = image.getchannel("A")
    bbox = alpha.point(lambda value: 255 if value > 8 else 0).getbbox()
    if bbox is None:
        raise RuntimeError("Animation frame contains no visible pixels")
    return bbox


def remove_tiny_detached_fragments(image: Image.Image, maximum_pixels: int = 120) -> Image.Image:
    """Remove generator debris without touching designed hit/death particles."""
    alpha = image.getchannel("A")
    pixels = alpha.load()
    width, height = image.size
    visited: set[tuple[int, int]] = set()
    tiny_components: list[list[tuple[int, int]]] = []

    for y in range(height):
        for x in range(width):
            if pixels[x, y] <= 16 or (x, y) in visited:
                continue
            queue = deque([(x, y)])
            visited.add((x, y))
            component: list[tuple[int, int]] = []
            while queue:
                current_x, current_y = queue.popleft()
                component.append((current_x, current_y))
                for next_x, next_y in (
                    (current_x - 1, current_y),
                    (current_x + 1, current_y),
                    (current_x, current_y - 1),
                    (current_x, current_y + 1),
                ):
                    if (
                        0 <= next_x < width
                        and 0 <= next_y < height
                        and pixels[next_x, next_y] > 16
                        and (next_x, next_y) not in visited
                    ):
                        visited.add((next_x, next_y))
                        queue.append((next_x, next_y))
            if len(component) <= maximum_pixels:
                tiny_components.append(component)

    cleaned = image.copy()
    cleaned_pixels = cleaned.load()
    for component in tiny_components:
        for x, y in component:
            cleaned_pixels[x, y] = (0, 0, 0, 0)
    return cleaned


def export_animation(state: str) -> None:
    source_file = SOURCE / f"player_naonao_{state}_sheet_v01.png"
    sheet = Image.open(source_file).convert("RGBA")
    cuts = CUTS[state]
    extracted: list[Image.Image] = []
    for index in range(6):
        region = sheet.crop((cuts[index], 0, cuts[index + 1], sheet.height))
        extracted.append(region.crop(alpha_bbox(region)))

    max_width = max(frame.width for frame in extracted)
    max_height = max(frame.height for frame in extracted)
    scale = min(CONTENT_SIZE[0] / max_width, CONTENT_SIZE[1] / max_height)
    target_dir = OUTPUT / state
    target_dir.mkdir(parents=True, exist_ok=True)

    for index, frame in enumerate(extracted):
        resized = frame.resize(
            (max(1, round(frame.width * scale)), max(1, round(frame.height * scale))),
            Image.Resampling.LANCZOS,
        )
        canvas = Image.new("RGBA", CANVAS_SIZE, (0, 0, 0, 0))
        x = (CANVAS_SIZE[0] - resized.width) // 2
        y = (CANVAS_SIZE[1] - resized.height) // 2
        canvas.alpha_composite(resized, (x, y))
        if state in PURE_CHARACTER_STATES:
            canvas = remove_tiny_detached_fragments(canvas)
        artifact_mask = KNOWN_ARTIFACT_MASKS.get((state, index))
        if artifact_mask is not None:
            canvas.paste((0, 0, 0, 0), artifact_mask)
        canvas.save(target_dir / f"player_naonao_{state}_{index:02d}.png", optimize=True)


def main() -> None:
    for state in CUTS:
        export_animation(state)
    print(f"Exported 30 clean animation frames to {OUTPUT}")


if __name__ == "__main__":
    main()
