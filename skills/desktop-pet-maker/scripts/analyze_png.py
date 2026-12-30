import sys
from pathlib import Path

from PIL import Image


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: analyze_png.py <image.png> [<image2.png> ...]")
        return 2

    for raw_path in sys.argv[1:]:
        path = Path(raw_path)
        image = Image.open(path).convert("RGBA")
        alpha_bbox = image.getchannel("A").getbbox()
        print(f"{path}")
        print(f"  size: {image.size[0]}x{image.size[1]}")
        print(f"  alpha_bbox: {alpha_bbox}")

        if alpha_bbox:
            left, top, right, bottom = alpha_bbox
            print(f"  alpha_center: {((left + right) / 2):.2f}, {((top + bottom) / 2):.2f}")
            print(f"  alpha_size: {right - left}x{bottom - top}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
