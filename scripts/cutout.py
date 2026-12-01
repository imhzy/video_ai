"""Extract a video frame (optional) and create a transparent portrait cutout or halftone sticker."""

from __future__ import annotations

import argparse
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter
from rembg import remove

VIDEO_EXTS = {".mp4", ".mov", ".mkv", ".avi", ".webm", ".m4v", ".flv"}


def _extract_frame(video_path: Path, timestamp: str, out_png: Path) -> None:
    """Extract a single frame from a video using ffmpeg."""
    cmd = [
        "ffmpeg",
        "-y",
        "-ss",
        timestamp,
        "-i",
        str(video_path),
        "-frames:v",
        "1",
        "-q:v",
        "2",
        str(out_png),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if proc.returncode != 0 or not out_png.is_file():
        raise RuntimeError(
            f"ffmpeg frame extraction failed (code {proc.returncode}): {proc.stderr.strip()}"
        )


def _apply_halftone(rgba: Image.Image, dot_size: int) -> Image.Image:
    """Convert an RGBA portrait cutout into a B&W newspaper halftone print."""
    width, height = rgba.size
    alpha = rgba.getchannel("A")
    gray = ImageEnhance.Contrast(rgba.convert("L")).enhance(1.35)

    # Off-white newsprint paper base inside the subject silhouette
    paper = Image.new("RGBA", (width, height), (244, 239, 230, 255))
    draw = ImageDraw.Draw(paper)

    step = max(3, dot_size)
    max_radius = step * 0.58

    for y in range(0, height, step):
        y2 = min(height, y + step)
        for x in range(0, width, step):
            x2 = min(width, x + step)
            alpha_patch = alpha.crop((x, y, x2, y2))
            if alpha_patch.getextrema()[1] == 0:
                continue

            patch = gray.crop((x, y, x2, y2))
            pixels = list(patch.getdata())
            mean_luma = sum(pixels) / len(pixels)
            darkness = 1.0 - (mean_luma / 255.0)
            if darkness <= 0.05:
                continue

            radius = math.sqrt(darkness) * max_radius
            cx = (x + x2) / 2.0
            cy = (y + y2) / 2.0
            draw.ellipse(
                (cx - radius, cy - radius, cx + radius, cy + radius),
                fill=(17, 17, 17, 255),
            )

    paper.putalpha(alpha)
    return paper


def _add_sticker_outline(rgba: Image.Image, outline_px: int) -> Image.Image:
    """Add a smooth white paper-cut sticker border around the alpha mask."""
    if outline_px <= 0:
        return rgba

    alpha = rgba.getchannel("A")
    # Iterating a 3x3 max filter keeps corners rounded compared to a single large square kernel.
    border_mask = alpha
    for _ in range(outline_px):
        border_mask = border_mask.filter(ImageFilter.MaxFilter(size=3))
    border_mask = border_mask.filter(ImageFilter.GaussianBlur(radius=0.8))
    border_mask = border_mask.point(lambda p: 255 if p >= 110 else int(p * 2.2))
    border_mask = ImageChops.lighter(border_mask, alpha)

    sticker_bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
    sticker_bg.putalpha(border_mask)
    return Image.alpha_composite(sticker_bg, rgba)


def make_cutout(
    input_path: Path,
    output_path: Path,
    timestamp: str,
    halftone: bool,
    dot_size: int,
    outline: int,
) -> Path:
    """Produce a transparent PNG cutout (optionally halftone + paper sticker outline)."""
    if not input_path.is_file():
        raise FileNotFoundError(f"Input file not found: {input_path}")

    output_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp_dir:
        source_img_path = input_path
        if input_path.suffix.lower() in VIDEO_EXTS:
            source_img_path = Path(tmp_dir) / "frame.png"
            _extract_frame(input_path, timestamp, source_img_path)

        with Image.open(source_img_path) as src_img:
            rgba = remove(src_img.convert("RGBA"))

    if halftone:
        rgba = _apply_halftone(rgba, dot_size=dot_size)
    if outline > 0:
        rgba = _add_sticker_outline(rgba, outline_px=outline)

    rgba.save(output_path, format="PNG")
    return output_path


def build_parser() -> argparse.ArgumentParser:
    """Create CLI argument parser."""
    parser = argparse.ArgumentParser(
        description="Windows portrait cutout & halftone sticker generator (replaces macOS cutout)."
    )
    parser.add_argument("input", type=Path, help="Input image or video file")
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=None,
        help="Output PNG path (default: <stem>_cutout.png next to input)",
    )
    parser.add_argument(
        "--time",
        default="1.0",
        help="Timestamp to extract when input is a video, e.g. 1.0 or 00:00:02.5 (default: 1.0)",
    )
    parser.add_argument(
        "--halftone",
        action="store_true",
        help="Apply B&W newspaper halftone dot effect to the cutout",
    )
    parser.add_argument(
        "--dot-size",
        type=int,
        default=6,
        help="Halftone grid cell size in pixels (default: 6)",
    )
    parser.add_argument(
        "--outline",
        type=int,
        default=0,
        help="Optional white paper-cut sticker border width in pixels (default: 0)",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    out_path = (
        args.output
        if args.output is not None
        else args.input.with_name(f"{args.input.stem}_cutout.png")
    )
    saved = make_cutout(
        input_path=args.input,
        output_path=out_path,
        timestamp=args.time,
        halftone=args.halftone,
        dot_size=args.dot_size,
        outline=args.outline,
    )
    print(f"Saved cutout: {saved}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
