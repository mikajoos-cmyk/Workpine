#!/usr/bin/env python3
"""Determines the start time of every spoken word with faster-whisper (lesson 6.2).

Usage:
    python word_timings.py <folder-with-voice.wav> --lang en [--model small]

Writes to <folder>:
  words.json       – what Whisper heard, with timings (for the keywords in the shot list)
  transcript.json  – the ORIGINAL script with the timings from Whisper (for captions, lesson 6.5)

Whisper sometimes mishears ("lena at example" becomes "Lena, Ed, Example").
For the captions we therefore take only the timings from Whisper, but the text from script.md.
Notation in the script: {spoken|written}, e.g. {lena at example dot com|lena@example.com}
– the first part is voiced, the second one appears in the captions.
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
from pathlib import Path


def normalize(s: str) -> str:
    return re.sub(r"[^\w]", "", s.lower())


def units(text: str) -> list[dict]:
    """Splits the script into display units with their spoken words."""
    text = re.sub(r"\[(long-)?break\]|\[pause [\d.]+\]", " ", text)
    text = "\n".join(z for z in text.splitlines() if not z.lstrip().startswith("#"))
    out = []
    for m in re.finditer(r"\{([^|}]+)\|([^}]+)\}([^\s]*)|(\S+)", text):
        if m.group(4):
            out.append({"display": m.group(4), "spoken": [m.group(4)]})
        else:
            out.append({"display": m.group(2) + (m.group(3) or ""), "spoken": m.group(1).split()})
    return out


def align(units_: list[dict], words: list[dict]) -> list[dict]:
    spoken = [(i, normalize(w)) for i, e in enumerate(units_) for w in e["spoken"]]
    a = [g for _, g in spoken]
    b = [normalize(w["word"]) for w in words]
    times: list[tuple[float, float] | None] = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            w = words[blk.b + k]
            times[blk.a + k] = (w["start"], w["end"])
    # Spread gaps (misheard words) evenly between the known neighbours
    i = 0
    while i < len(times):
        if times[i] is None:
            j = i
            while j < len(times) and times[j] is None:
                j += 1
            begin = times[i - 1][1] if i > 0 else (words[0]["start"] if words else 0.0)
            finish = times[j][0] if j < len(times) else (words[-1]["end"] if words else begin + 0.4 * (j - i))
            step = max(0.05, (finish - begin) / (j - i))
            for k in range(i, j):
                times[k] = (begin + (k - i) * step, begin + (k - i + 1) * step)
            i = j
        else:
            i += 1
    result = []
    for idx, e in enumerate(units_):
        z = [times[k] for k, (ei, _) in enumerate(spoken) if ei == idx]
        if z:
            result.append({"word": e["display"], "start": round(min(x[0] for x in z), 3), "end": round(max(x[1] for x in z), 3)})
    return result


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", type=Path)
    ap.add_argument("--lang", required=True, choices=["de", "en"])
    ap.add_argument("--model", default="small")
    a = ap.parse_args()

    import numpy as np
    from faster_whisper import WhisperModel

    # Decode the audio ourselves with ffmpeg (16 kHz mono) – independent of the installed PyAV version
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(a.folder / "voice.wav"), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True, check=True,
    ).stdout
    audio = np.frombuffer(raw, dtype=np.float32)

    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio, language=a.lang, word_timestamps=True, vad_filter=False, beam_size=5)
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
    (a.folder / "words.json").write_text(json.dumps(words, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(words)} words heard → {a.folder / 'words.json'}")

    script = a.folder / "script.md"
    if script.exists():
        transcript = align(units(script.read_text(encoding="utf-8")), words)
        (a.folder / "transcript.json").write_text(json.dumps(transcript, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"{len(transcript)} caption words from the script → {a.folder / 'transcript.json'}")


if __name__ == "__main__":
    main()
