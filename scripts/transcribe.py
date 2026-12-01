"""Word-level millisecond audio/video transcription powered by faster-whisper."""

from __future__ import annotations

import argparse
import ctypes
import json
import sys
from pathlib import Path
from typing import Any

import ctranslate2
from faster_whisper import WhisperModel


def _format_srt_timestamp(seconds: float) -> str:
    """Format seconds as an SRT timestamp (HH:MM:SS,mmm)."""
    total_ms = max(0, int(round(seconds * 1000)))
    hours, rem = divmod(total_ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    secs, ms = divmod(rem, 1_000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{ms:03d}"


def _cuda_ready() -> bool:
    """Check whether CUDA devices (and Windows cuBLAS DLL when on win32) are available."""
    try:
        if ctranslate2.get_cuda_device_count() <= 0:
            return False
        if sys.platform == "win32":
            ctypes.WinDLL("cublas64_12.dll")
        return True
    except (OSError, AttributeError, RuntimeError):
        return False


def _resolve_device(requested: str) -> tuple[str, str]:
    """Select execution device and compute type."""
    if requested == "cuda":
        return "cuda", "float16"
    if requested == "cpu":
        return "cpu", "int8"
    if _cuda_ready():
        return "cuda", "float16"
    return "cpu", "int8"


def _write_srt(segments: list[dict[str, Any]], srt_path: Path) -> None:
    """Write transcribed segments to a UTF-8 SRT file."""
    lines: list[str] = []
    for idx, seg in enumerate(segments, start=1):
        text = seg["text"].strip()
        if not text:
            continue
        start_ts = _format_srt_timestamp(seg["start"])
        end_ts = _format_srt_timestamp(seg["end"])
        lines.append(f"{idx}\n{start_ts} --> {end_ts}\n{text}\n")
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def transcribe_file(
    input_path: Path,
    model_name: str,
    language: str | None,
    device_arg: str,
    output_dir: Path,
    beam_size: int,
    vad_filter: bool,
) -> tuple[Path, Path, dict[str, Any], str]:
    """Run word-timestamp transcription and save JSON + SRT outputs."""
    if not input_path.is_file():
        raise FileNotFoundError(f"Input media not found: {input_path}")

    output_dir.mkdir(parents=True, exist_ok=True)
    device, compute_type = _resolve_device(device_arg)
    model = WhisperModel(model_name, device=device, compute_type=compute_type)

    raw_segments, info = model.transcribe(
        str(input_path),
        language=language,
        beam_size=beam_size,
        vad_filter=vad_filter,
        word_timestamps=True,
    )

    segments_out: list[dict[str, Any]] = []
    words_out: list[dict[str, Any]] = []

    for seg in raw_segments:
        seg_words: list[dict[str, Any]] = []
        for w in seg.words or []:
            word_entry = {
                "word": w.word,
                "start": round(float(w.start), 3),
                "end": round(float(w.end), 3),
                "start_ms": int(round(float(w.start) * 1000)),
                "end_ms": int(round(float(w.end) * 1000)),
                "probability": round(float(w.probability), 4),
            }
            seg_words.append(word_entry)
            words_out.append(word_entry)

        segments_out.append(
            {
                "id": int(seg.id),
                "start": round(float(seg.start), 3),
                "end": round(float(seg.end), 3),
                "start_ms": int(round(float(seg.start) * 1000)),
                "end_ms": int(round(float(seg.end) * 1000)),
                "text": seg.text.strip(),
                "words": seg_words,
            }
        )

    payload = {
        "source": str(input_path.resolve()),
        "model": model_name,
        "device": device,
        "compute_type": compute_type,
        "language": info.language,
        "language_probability": round(float(info.language_probability), 4),
        "duration": round(float(info.duration), 3),
        "segments": segments_out,
        "words": words_out,
    }

    stem = input_path.stem
    json_path = output_dir / f"{stem}.words.json"
    srt_path = output_dir / f"{stem}.srt"

    json_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    _write_srt(segments_out, srt_path)
    return json_path, srt_path, payload, device


def build_parser() -> argparse.ArgumentParser:
    """Create CLI argument parser."""
    parser = argparse.ArgumentParser(
        description="Transcribe video/audio to word-level millisecond JSON and SRT subtitles."
    )
    parser.add_argument("input", type=Path, help="Path to input video or audio file")
    parser.add_argument(
        "--model",
        default="large-v3-turbo",
        help="faster-whisper model name or local path (default: large-v3-turbo)",
    )
    parser.add_argument(
        "--language",
        default=None,
        help="Language code such as 'zh' or 'en' (default: auto-detect)",
    )
    parser.add_argument(
        "--device",
        choices=["auto", "cuda", "cpu"],
        default="auto",
        help="Inference device (default: auto)",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=None,
        help="Output directory (default: same directory as input)",
    )
    parser.add_argument(
        "--beam-size",
        type=int,
        default=5,
        help="Beam search width (default: 5)",
    )
    parser.add_argument(
        "--no-vad-filter",
        action="store_true",
        help="Disable Silero VAD silence filtering",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    out_dir = args.output_dir if args.output_dir is not None else args.input.parent
    json_path, srt_path, payload, device = transcribe_file(
        input_path=args.input,
        model_name=args.model,
        language=args.language,
        device_arg=args.device,
        output_dir=out_dir,
        beam_size=args.beam_size,
        vad_filter=not args.no_vad_filter,
    )
    print(
        f"Transcribed ({device}, lang={payload['language']}, {len(payload['words'])} words, "
        f"{payload['duration']}s)\n"
        f"  JSON: {json_path}\n"
        f"  SRT : {srt_path}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
