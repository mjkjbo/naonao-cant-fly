from collections import deque
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "art" / "obstacles" / "static" / "obstacle_static_set_v01.png"
OUTPUT = ROOT / "assets" / "resources" / "art" / "obstacles" / "pillar"
CANVAS_SIZE = (512, 512)
CONTENT_SIZE = (420, 470)


def largest_component_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    alpha = image.getchannel("A")
    pixels = alpha.load()
    width, height = image.size
    visited: set[tuple[int, int]] = set()
    largest: list[tuple[int, int]] = []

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
            if len(component) > len(largest):
                largest = component

    if not largest:
        raise RuntimeError("Pillar cell contains no visible component")
    return (
        min(x for x, _ in largest),
        min(y for _, y in largest),
        max(x for x, _ in largest) + 1,
        max(y for _, y in largest) + 1,
    )


def main() -> None:
    sheet = Image.open(SOURCE).convert("RGBA")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    # The pillar row starts at one third of the sheet. It extends slightly below
    # the nominal grid cell, so include extra height before isolating the main component.
    top = round(sheet.height / 3)
    bottom = min(sheet.height, round(sheet.height * 0.72))

    for index in range(3):
        left = round(sheet.width * index / 3)
        right = round(sheet.width * (index + 1) / 3)
        cell = sheet.crop((left, top, right, bottom))
        pillar = cell.crop(largest_component_bbox(cell))
        scale = min(CONTENT_SIZE[0] / pillar.width, CONTENT_SIZE[1] / pillar.height)
        resized = pillar.resize(
            (max(1, round(pillar.width * scale)), max(1, round(pillar.height * scale))),
            Image.Resampling.LANCZOS,
        )
        canvas = Image.new("RGBA", CANVAS_SIZE, (0, 0, 0, 0))
        x = (CANVAS_SIZE[0] - resized.width) // 2
        y = CANVAS_SIZE[1] - resized.height - 12
        canvas.alpha_composite(resized, (x, y))
        canvas.save(OUTPUT / f"obstacle_pillar_{chr(ord('a') + index)}.png", optimize=True)

    print(f"Exported 3 clean pillar frames to {OUTPUT}")


if __name__ == "__main__":
    main()
