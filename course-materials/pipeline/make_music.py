#!/usr/bin/env python3
"""Generates our own royalty-free music for the promo (lesson 4.3).

No download, no licensing questions: the music is computed here from sine waves and noise.
120 beats per minute, 4/4 time, 15 bars = 30 seconds. The scenes in the storyboard are given
in bars, so every cut lands exactly on a beat.

Usage:
    python make_music.py ../remotion-starter/public/promo/music.wav [--bpm 120 --bars 15]
"""
from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np

SR = 44100


def env(n: int, attack: float, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(1.0, t / max(attack, 1e-4)) * np.exp(-t / decay)


def kick(n: int) -> np.ndarray:
    t = np.arange(n) / SR
    freq = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * env(n, 0.002, 0.16)


def hihat(n: int, rng) -> np.ndarray:
    noise = rng.standard_normal(n)
    noise = np.diff(np.concatenate([[0], noise]))  # roughly high-pass filtered
    return noise * env(n, 0.001, 0.025) * 0.25


def clap(n: int, rng) -> np.ndarray:
    return rng.standard_normal(n) * env(n, 0.002, 0.07) * 0.35


def tone(freq: float, n: int, decay: float, overtones=(1.0, 0.5, 0.25)) -> np.ndarray:
    t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * freq * (k + 1) * t) for k, a in enumerate(overtones))
    return s * env(n, 0.01, decay)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("target", type=Path)
    ap.add_argument("--bpm", type=int, default=120)
    ap.add_argument("--bars", type=int, default=15)
    a = ap.parse_args()

    rng = np.random.default_rng(7)
    beat = int(SR * 60 / a.bpm)
    length = beat * 4 * a.bars + SR
    mix = np.zeros(length)

    # Chord progression near A minor, friendly: Am – F – C – G
    chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 261.63, 329.63], [196.0, 246.94, 293.66]]
    bass = [110.0, 87.31, 130.81, 98.0]

    for bar in range(a.bars):
        start = bar * 4 * beat
        chord = chords[bar % 4]
        intro = bar < 2  # the first two bars only pads, then the beat kicks in
        outro = bar == a.bars - 1
        # Pad: one long chord per bar
        for f in chord:
            n = 4 * beat
            mix[start:start + n] += tone(f, n, 2.5, (0.5, 0.2, 0.1)) * 0.10
        for b in range(4):
            p = start + b * beat
            if not intro:
                mix[p:p + beat] += kick(beat) * 0.9
                mix[p + beat // 2:p + beat // 2 + beat // 2] += hihat(beat // 2, rng)
                if b in (1, 3):
                    mix[p:p + beat // 2] += clap(beat // 2, rng)
                # Bass on the beat and on the eighth
                for eighth in (0, 1):
                    q = p + eighth * beat // 2
                    mix[q:q + beat // 2] += tone(bass[bar % 4], beat // 2, 0.18, (1.0, 0.3)) * 0.35
            # little melody bell on every beat, notes from the chord
            if not outro:
                f = chord[(b + bar) % 3] * 2
                mix[p:p + beat] += tone(f, beat, 0.25, (1.0, 0.1)) * 0.07

    # Fade out and normalize
    mix[-SR * 2:] *= np.linspace(1, 0, SR * 2)
    mix = np.tanh(mix * 1.4)
    mix = mix / np.max(np.abs(mix)) * 0.8
    stereo = np.stack([mix, mix], axis=1)
    a.target.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(a.target), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())
    print(f"Music: {a.target} ({len(mix) / SR:.1f} s, {a.bpm} BPM, {a.bars} bars)")


if __name__ == "__main__":
    main()
