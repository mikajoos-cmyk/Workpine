#!/usr/bin/env python3
"""Erzeugt eine eigene, lizenzfreie Musik für die Promo (Lektion 4.3).

Kein Download, keine Lizenzfragen: Die Musik wird hier aus Sinuswellen und Rauschen berechnet.
120 Schläge pro Minute, 4/4-Takt, 15 Takte = 30 Sekunden. Die Szenen im Storyboard sind in Takten
angegeben, deshalb liegt jeder Schnitt genau auf einem Schlag.

Aufruf:
    python musik_erzeugen.py ../remotion-starter/public/promo/musik.wav [--bpm 120 --takte 15]
"""
from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np

SR = 44100


def env(n: int, angriff: float, abfall: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(1.0, t / max(angriff, 1e-4)) * np.exp(-t / abfall)


def kick(n: int) -> np.ndarray:
    t = np.arange(n) / SR
    freq = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * env(n, 0.002, 0.16)


def hihat(n: int, rng) -> np.ndarray:
    rausch = rng.standard_normal(n)
    rausch = np.diff(np.concatenate([[0], rausch]))  # grob hochpassgefiltert
    return rausch * env(n, 0.001, 0.025) * 0.25


def clap(n: int, rng) -> np.ndarray:
    return rng.standard_normal(n) * env(n, 0.002, 0.07) * 0.35


def ton(freq: float, n: int, abfall: float, obertoene=(1.0, 0.5, 0.25)) -> np.ndarray:
    t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * freq * (k + 1) * t) for k, a in enumerate(obertoene))
    return s * env(n, 0.01, abfall)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("ziel", type=Path)
    ap.add_argument("--bpm", type=int, default=120)
    ap.add_argument("--takte", type=int, default=15)
    a = ap.parse_args()

    rng = np.random.default_rng(7)
    schlag = int(SR * 60 / a.bpm)
    laenge = schlag * 4 * a.takte + SR
    mix = np.zeros(laenge)

    # Akkordfolge in A-Moll-Nähe, freundlich: Am – F – C – G
    akkorde = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 261.63, 329.63], [196.0, 246.94, 293.66]]
    bass = [110.0, 87.31, 130.81, 98.0]

    for takt in range(a.takte):
        start = takt * 4 * schlag
        akk = akkorde[takt % 4]
        intro = takt < 2  # die ersten zwei Takte nur Flächen, dann setzt der Beat ein
        outro = takt == a.takte - 1
        # Fläche (Pad): ein langer Akkord pro Takt
        for f in akk:
            n = 4 * schlag
            mix[start:start + n] += ton(f, n, 2.5, (0.5, 0.2, 0.1)) * 0.10
        for b in range(4):
            p = start + b * schlag
            if not intro:
                mix[p:p + schlag] += kick(schlag) * 0.9
                mix[p + schlag // 2:p + schlag // 2 + schlag // 2] += hihat(schlag // 2, rng)
                if b in (1, 3):
                    mix[p:p + schlag // 2] += clap(schlag // 2, rng)
                # Bass auf Schlag und Achtel
                for achtel in (0, 1):
                    q = p + achtel * schlag // 2
                    mix[q:q + schlag // 2] += ton(bass[takt % 4], schlag // 2, 0.18, (1.0, 0.3)) * 0.35
            # kleine Melodie-Glocke auf jedem Schlag, Töne aus dem Akkord
            if not outro:
                f = akk[(b + takt) % 3] * 2
                mix[p:p + schlag] += ton(f, schlag, 0.25, (1.0, 0.1)) * 0.07

    # Ausblenden und normalisieren
    mix[-SR * 2:] *= np.linspace(1, 0, SR * 2)
    mix = np.tanh(mix * 1.4)
    mix = mix / np.max(np.abs(mix)) * 0.8
    stereo = np.stack([mix, mix], axis=1)
    a.ziel.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(a.ziel), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())
    print(f"Musik: {a.ziel} ({len(mix) / SR:.1f} s, {a.bpm} BPM, {a.takte} Takte)")


if __name__ == "__main__":
    main()
