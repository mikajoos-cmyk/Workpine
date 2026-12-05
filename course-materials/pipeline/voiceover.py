#!/usr/bin/env python3
"""Voices a script paragraph by paragraph (lesson 5.3).

Usage:
    python voiceover.py <script.md> <output-folder> --lang en [--provider fish|google]

- Paragraphs are separated by empty lines. Lines starting with # are ignored.
- Every paragraph is voiced on its own and cached. If only one paragraph changes,
  only that one is generated again (saves money, lesson 7.2).
- In the end you get voice.wav (all paragraphs with a short pause) and paragraphs.json with the start times.
- A paragraph consisting only of [pause 8] becomes 8 seconds of silence (costs nothing) –
  handy when the original sound of a video should play at that point.
- Cost brake for Fish: before EVERY request the real account balance is queried.
  If the budget from cost_brake.json would be exceeded or the balance cannot be retrieved,
  the script aborts.

Keys come from environment variables (or a .env in the pipeline folder):
    FISH_AUDIO_API_KEY, GOOGLE_TTS_API_KEY
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
PAUSE_BETWEEN_PARAGRAPHS = 0.45  # seconds
SAMPLE_RATE = 48000
PAUSE = re.compile(r"\[pause (\d+(?:\.\d+)?)\]")

FISH_TTS_URL = "https://api.fish.audio/v1/tts"
FISH_WALLET_URL = "https://api.fish.audio/wallet/self/api-credit"
GOOGLE_TTS_URL = "https://texttospeech.googleapis.com/v1/text:synthesize"

# Prices per character (as of December 2026, please check yourself)
FISH_PRICES = {"drama-3": 0.00005, "s2.1-pro": 0.000015}
DRAMA3_PROMO_UNTIL = date(2026, 12, 13)
DRAMA3_PROMO_PRICE = 0.00001


def load_env() -> None:
    env = HERE / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def read_paragraphs(file: Path) -> list[str]:
    text = file.read_text(encoding="utf-8")
    blocks = re.split(r"\n\s*\n", text)
    paragraphs = []
    for b in blocks:
        lines = [z for z in b.splitlines() if z.strip() and not z.lstrip().startswith("#")]
        if lines:
            paragraph = " ".join(z.strip() for z in lines)
            # {spoken|written}: only the spoken part is voiced
            paragraphs.append(re.sub(r"\{([^|}]+)\|[^}]+\}", r"\1", paragraph))
    return paragraphs


def fish_price(model: str, characters: int) -> float:
    rate = FISH_PRICES.get(model, 0.000015)
    if model == "drama-3" and date.today() <= DRAMA3_PROMO_UNTIL:
        rate = DRAMA3_PROMO_PRICE
    return characters * rate


def fish_spent(key: str) -> float:
    r = requests.get(FISH_WALLET_URL, headers={"Authorization": f"Bearer {key}"}, timeout=20)
    r.raise_for_status()
    d = r.json()
    return float(d["cumulative_top_up"]) - float(d["credit"])


def cost_brake(key: str, model: str, text: str) -> None:
    file = Path(os.environ.get("COST_BRAKE_FILE", HERE / "cost_brake.json"))
    cfg = json.loads(file.read_text(encoding="utf-8"))
    try:
        total = fish_spent(key)
    except Exception as e:  # noqa: BLE001
        sys.exit(f"Cost brake: account balance not available ({type(e).__name__}). Aborted to be safe.")
    if cfg.get("baseline_spent_usd") is None:
        # First run: remember the usage so far as the starting value
        cfg["baseline_spent_usd"] = round(total, 5)
        file.write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    project = total - float(cfg["baseline_spent_usd"])
    request_cost = fish_price(model, len(text))
    if project + request_cost > float(cfg["budget_usd"]):
        sys.exit(
            f"Cost brake: budget ${cfg['budget_usd']:.2f} would be exceeded "
            f"(so far ${project:.4f}, this request about ${request_cost:.4f}). Aborted."
        )


def fish_tts(text: str, voice: str, model: str, target: Path) -> None:
    key = os.environ.get("FISH_AUDIO_API_KEY")
    if not key:
        sys.exit("FISH_AUDIO_API_KEY is missing.")
    if model == "drama-3" and date.today() > DRAMA3_PROMO_UNTIL and os.environ.get("FISH_DRAMA3_ALLOW_FULL_PRICE") != "1":
        sys.exit("The Drama-3 promotional price has expired. Aborted so nothing runs at full price by accident.")
    cost_brake(key, model, text)
    body = {"text": text, "format": "wav", "reference_id": voice, "normalize": True, "latency": "normal", "chunk_length": 300}
    r = requests.post(
        FISH_TTS_URL,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json", "model": model},
        json=body,
        timeout=180,
    )
    if r.status_code != 200:
        sys.exit(f"Fish error {r.status_code}: {r.text[:300]}")
    target.write_bytes(r.content)


def google_tts(text: str, voice: str, target: Path) -> None:
    # Dedicated TTS key or a general Google key that has the Text-to-Speech API enabled
    key = os.environ.get("GOOGLE_TTS_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not key:
        sys.exit("GOOGLE_TTS_API_KEY is missing (or GOOGLE_API_KEY with the Text-to-Speech API enabled).")
    language = "-".join(voice.split("-")[:2])
    # Chirp 3 HD has no pause tags: [break] becomes a sentence pause
    text = text.replace("[long-break]", "…").replace("[break]", ",")
    body = {
        "input": {"text": text},
        "voice": {"languageCode": language, "name": voice},
        "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": SAMPLE_RATE},
    }
    r = requests.post(GOOGLE_TTS_URL, params={"key": key}, json=body, timeout=120)
    if r.status_code != 200:
        sys.exit(f"Google error {r.status_code}: {r.text[:300]}")
    target.write_bytes(base64.b64decode(r.json()["audioContent"]))


def duration(file: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(file)],
        capture_output=True, text=True, check=True,
    ).stdout
    return float(out.strip())


def normalize_audio(source: Path, target: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(source), "-ac", "1", "-ar", str(SAMPLE_RATE), "-c:a", "pcm_s16le", str(target)],
        check=True,
    )


def main() -> None:
    load_env()
    ap = argparse.ArgumentParser()
    ap.add_argument("script", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--lang", required=True, choices=["de", "en"])
    ap.add_argument("--provider", choices=["fish", "google"])
    ap.add_argument("--dry-run", action="store_true", help="only show characters and costs, voice nothing")
    a = ap.parse_args()

    cfg = json.loads(Path(os.environ.get("VOICE_FILE", HERE / "voice.json")).read_text(encoding="utf-8"))
    provider = a.provider or cfg["provider"]
    if provider == "fish":
        model = cfg["fish"]["model"]
        voice = cfg["fish"]["voices"][a.lang]
    else:
        model = "chirp3-hd"
        voice = cfg["google"]["voices"][a.lang]

    paragraphs = read_paragraphs(a.script)
    a.output.mkdir(parents=True, exist_ok=True)
    meta_file = a.output / "paragraphs.json"
    old = {x["hash"]: x for x in json.loads(meta_file.read_text(encoding="utf-8"))} if meta_file.exists() else {}

    new_characters = 0
    for text in paragraphs:
        if PAUSE.fullmatch(text):
            continue
        h = hashlib.sha1(f"{provider}|{model}|{voice}|{text}".encode()).hexdigest()[:12]
        if h not in old or not (a.output / old[h]["file"]).exists():
            new_characters += len(text)
    cost = fish_price(model, new_characters) if provider == "fish" else 0.0
    print(f"{len(paragraphs)} paragraphs, of which to voice anew: {new_characters} characters, about ${cost:.4f} ({provider}/{model})")
    if a.dry_run:
        return

    meta = []
    parts = []
    t = 0.0
    with tempfile.TemporaryDirectory() as tmp:
        silence = Path(tmp) / "silence.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={SAMPLE_RATE}:cl=mono",
             "-t", str(PAUSE_BETWEEN_PARAGRAPHS), "-c:a", "pcm_s16le", str(silence)],
            check=True,
        )
        for i, text in enumerate(paragraphs, 1):
            h = hashlib.sha1(f"{provider}|{model}|{voice}|{text}".encode()).hexdigest()[:12]
            file = f"paragraph-{h}.wav"
            target = a.output / file
            pause = PAUSE.fullmatch(text)
            if pause and not target.exists():
                subprocess.run(
                    ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={SAMPLE_RATE}:cl=mono",
                     "-t", pause.group(1), "-c:a", "pcm_s16le", str(target)],
                    check=True,
                )
            elif not target.exists():
                raw = Path(tmp) / "raw.wav"
                print(f"  voicing paragraph {i} ({len(text)} characters) …", flush=True)
                if provider == "fish":
                    fish_tts(text, voice, model, raw)
                else:
                    google_tts(text, voice, raw)
                normalize_audio(raw, target)
            d = duration(target)
            meta.append({"nr": i, "hash": h, "file": file, "start": round(t, 3), "duration": round(d, 3), "text": text})
            parts.append(target)
            t += d
            if i < len(paragraphs):
                parts.append(silence)
                t += PAUSE_BETWEEN_PARAGRAPHS
        concat_list = Path(tmp) / "list.txt"
        concat_list.write_text("".join(f"file '{p.resolve()}'\n" for p in parts), encoding="utf-8")
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c:a", "pcm_s16le", str(a.output / "voice.wav")],
            check=True,
        )
    meta_file.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    # clean up old paragraphs that are no longer used
    used = {m["file"] for m in meta}
    for f in a.output.glob("paragraph-*.wav"):
        if f.name not in used:
            f.unlink()
    print(f"Done: {a.output / 'voice.wav'} ({t:.1f} s)")


if __name__ == "__main__":
    main()
