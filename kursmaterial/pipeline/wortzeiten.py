#!/usr/bin/env python3
"""Ermittelt die Startzeit jedes gesprochenen Worts mit faster-whisper (Lektion 6.2).

Aufruf:
    python wortzeiten.py <ordner-mit-ton.wav> --lang de [--modell small]

Schreibt in <ordner>:
  wortzeiten.json  – was Whisper gehört hat, mit Zeiten (für die Stichwörter im Drehbuch)
  untertitel.json  – der ORIGINAL-Sprechtext mit den Zeiten aus Whisper (für Untertitel, Lektion 6.5)

Whisper verhört sich manchmal (aus "lena at beispiel" wird "Lena, Ed, Beispiel").
Für die Untertitel nehmen wir deshalb nur die Zeiten von Whisper, den Text aber aus sprechtext.md.
Schreibweise im Sprechtext: {gesprochen|geschrieben}, z. B. {lena at beispiel punkt de|lena@beispiel.de}
– vertont wird der erste Teil, im Untertitel steht der zweite.
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
from pathlib import Path


def normal(s: str) -> str:
    return re.sub(r"[^\w]", "", s.lower())


def einheiten(text: str) -> list[dict]:
    """Zerlegt den Sprechtext in Anzeige-Einheiten mit ihren gesprochenen Wörtern."""
    text = re.sub(r"\[(long-)?break\]|\[pause [\d.]+\]", " ", text)
    text = "\n".join(z for z in text.splitlines() if not z.lstrip().startswith("#"))
    out = []
    for m in re.finditer(r"\{([^|}]+)\|([^}]+)\}([^\s]*)|(\S+)", text):
        if m.group(4):
            out.append({"anzeige": m.group(4), "gesprochen": [m.group(4)]})
        else:
            out.append({"anzeige": m.group(2) + (m.group(3) or ""), "gesprochen": m.group(1).split()})
    return out


def ausrichten(einh: list[dict], woerter: list[dict]) -> list[dict]:
    gespr = [(i, normal(w)) for i, e in enumerate(einh) for w in e["gesprochen"]]
    a = [g for _, g in gespr]
    b = [normal(w["wort"]) for w in woerter]
    zeiten: list[tuple[float, float] | None] = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            w = woerter[blk.b + k]
            zeiten[blk.a + k] = (w["start"], w["ende"])
    # Lücken (verhörte Wörter) gleichmäßig zwischen die bekannten Nachbarn verteilen
    i = 0
    while i < len(zeiten):
        if zeiten[i] is None:
            j = i
            while j < len(zeiten) and zeiten[j] is None:
                j += 1
            von = zeiten[i - 1][1] if i > 0 else (woerter[0]["start"] if woerter else 0.0)
            bis = zeiten[j][0] if j < len(zeiten) else (woerter[-1]["ende"] if woerter else von + 0.4 * (j - i))
            schritt = max(0.05, (bis - von) / (j - i))
            for k in range(i, j):
                zeiten[k] = (von + (k - i) * schritt, von + (k - i + 1) * schritt)
            i = j
        else:
            i += 1
    ergebnis = []
    for idx, e in enumerate(einh):
        z = [zeiten[k] for k, (ei, _) in enumerate(gespr) if ei == idx]
        if z:
            ergebnis.append({"wort": e["anzeige"], "start": round(min(x[0] for x in z), 3), "ende": round(max(x[1] for x in z), 3)})
    return ergebnis


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("ordner", type=Path)
    ap.add_argument("--lang", required=True, choices=["de", "en"])
    ap.add_argument("--modell", default="small")
    a = ap.parse_args()

    import numpy as np
    from faster_whisper import WhisperModel

    # Ton selbst mit ffmpeg dekodieren (16 kHz mono) – unabhängig von der installierten PyAV-Version
    roh = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(a.ordner / "ton.wav"), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True, check=True,
    ).stdout
    audio = np.frombuffer(roh, dtype=np.float32)

    modell = WhisperModel(a.modell, device="cpu", compute_type="int8")
    segmente, _ = modell.transcribe(audio, language=a.lang, word_timestamps=True, vad_filter=False, beam_size=5)
    woerter = []
    for seg in segmente:
        for w in seg.words or []:
            woerter.append({"wort": w.word.strip(), "start": round(w.start, 3), "ende": round(w.end, 3)})
    (a.ordner / "wortzeiten.json").write_text(json.dumps(woerter, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(woerter)} Wörter gehört → {a.ordner / 'wortzeiten.json'}")

    st = a.ordner / "sprechtext.md"
    if st.exists():
        ut = ausrichten(einheiten(st.read_text(encoding="utf-8")), woerter)
        (a.ordner / "untertitel.json").write_text(json.dumps(ut, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"{len(ut)} Untertitel-Wörter aus dem Sprechtext → {a.ordner / 'untertitel.json'}")


if __name__ == "__main__":
    main()
