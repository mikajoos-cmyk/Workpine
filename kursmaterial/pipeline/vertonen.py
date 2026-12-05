#!/usr/bin/env python3
"""Vertont einen Sprechtext absatzweise (Lektion 5.3).

Aufruf:
    python vertonen.py <sprechtext.md> <ausgabeordner> --lang de [--anbieter fish|google]

- Absätze sind durch Leerzeilen getrennt. Zeilen, die mit # beginnen, werden ignoriert.
- Jeder Absatz wird einzeln vertont und zwischengespeichert. Ändert sich nur ein Absatz,
  wird auch nur dieser neu erzeugt (spart Geld, Lektion 7.2).
- Am Ende entsteht ton.wav (alle Absätze mit kurzer Pause) und absaetze.json mit den Startzeiten.
- Ein Absatz, der nur aus [pause 8] besteht, wird zu 8 Sekunden Stille (kostet nichts) –
  praktisch, wenn an dieser Stelle der Originalton eines Videos laufen soll.
- Kostenbremse für Fish: Vor JEDER Anfrage wird der echte Kontostand abgefragt.
  Wird das Budget aus kostenbremse.json überschritten oder ist der Kontostand nicht abrufbar,
  bricht das Skript ab.

Schlüssel kommen aus Umgebungsvariablen (oder einer .env im Pipeline-Ordner):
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

HIER = Path(__file__).resolve().parent
PAUSE_ZWISCHEN_ABSAETZEN = 0.45  # Sekunden
ABTASTRATE = 48000
PAUSE = re.compile(r"\[pause (\d+(?:\.\d+)?)\]")

FISH_TTS_URL = "https://api.fish.audio/v1/tts"
FISH_WALLET_URL = "https://api.fish.audio/wallet/self/api-credit"
GOOGLE_TTS_URL = "https://texttospeech.googleapis.com/v1/text:synthesize"

# Preise pro Zeichen (Stand Dezember 2026, bitte selbst prüfen)
FISH_PREISE = {"drama-3": 0.00005, "s2.1-pro": 0.000015}
DRAMA3_AKTION_BIS = date(2026, 12, 13)
DRAMA3_AKTIONSPREIS = 0.00001


def lade_env() -> None:
    env = HIER / ".env"
    if env.exists():
        for zeile in env.read_text(encoding="utf-8").splitlines():
            if "=" in zeile and not zeile.strip().startswith("#"):
                k, v = zeile.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def absaetze_lesen(datei: Path) -> list[str]:
    text = datei.read_text(encoding="utf-8")
    bloecke = re.split(r"\n\s*\n", text)
    absaetze = []
    for b in bloecke:
        zeilen = [z for z in b.splitlines() if z.strip() and not z.lstrip().startswith("#")]
        if zeilen:
            absatz = " ".join(z.strip() for z in zeilen)
            # {gesprochen|geschrieben}: vertont wird nur der gesprochene Teil
            absaetze.append(re.sub(r"\{([^|}]+)\|[^}]+\}", r"\1", absatz))
    return absaetze


def fish_preis(modell: str, zeichen: int) -> float:
    rate = FISH_PREISE.get(modell, 0.000015)
    if modell == "drama-3" and date.today() <= DRAMA3_AKTION_BIS:
        rate = DRAMA3_AKTIONSPREIS
    return zeichen * rate


def fish_verbraucht(schluessel: str) -> float:
    r = requests.get(FISH_WALLET_URL, headers={"Authorization": f"Bearer {schluessel}"}, timeout=20)
    r.raise_for_status()
    d = r.json()
    return float(d["cumulative_top_up"]) - float(d["credit"])


def kostenbremse(schluessel: str, modell: str, text: str) -> None:
    datei = Path(os.environ.get("KOSTENBREMSE_DATEI", HIER / "kostenbremse.json"))
    cfg = json.loads(datei.read_text(encoding="utf-8"))
    try:
        gesamt = fish_verbraucht(schluessel)
    except Exception as e:  # noqa: BLE001
        sys.exit(f"Kostenbremse: Kontostand nicht abrufbar ({type(e).__name__}). Sicherheitshalber abgebrochen.")
    if cfg.get("baseline_spent_usd") is None:
        # Erster Lauf: bisherigen Verbrauch als Startwert merken
        cfg["baseline_spent_usd"] = round(gesamt, 5)
        datei.write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    projekt = gesamt - float(cfg["baseline_spent_usd"])
    anfrage = fish_preis(modell, len(text))
    if projekt + anfrage > float(cfg["budget_usd"]):
        sys.exit(
            f"Kostenbremse: Budget {cfg['budget_usd']:.2f} $ wäre überschritten "
            f"(bisher {projekt:.4f} $, diese Anfrage ca. {anfrage:.4f} $). Abgebrochen."
        )


def fish_tts(text: str, stimme: str, modell: str, ziel: Path) -> None:
    schluessel = os.environ.get("FISH_AUDIO_API_KEY")
    if not schluessel:
        sys.exit("FISH_AUDIO_API_KEY fehlt.")
    if modell == "drama-3" and date.today() > DRAMA3_AKTION_BIS and os.environ.get("FISH_DRAMA3_ALLOW_FULL_PRICE") != "1":
        sys.exit("Drama-3-Aktionspreis ist abgelaufen. Abgebrochen, damit nichts versehentlich zum vollen Preis läuft.")
    kostenbremse(schluessel, modell, text)
    body = {"text": text, "format": "wav", "reference_id": stimme, "normalize": True, "latency": "normal", "chunk_length": 300}
    r = requests.post(
        FISH_TTS_URL,
        headers={"Authorization": f"Bearer {schluessel}", "Content-Type": "application/json", "model": modell},
        json=body,
        timeout=180,
    )
    if r.status_code != 200:
        sys.exit(f"Fish-Fehler {r.status_code}: {r.text[:300]}")
    ziel.write_bytes(r.content)


def google_tts(text: str, stimme: str, ziel: Path) -> None:
    # Eigener TTS-Schlüssel oder ein allgemeiner Google-Schlüssel, bei dem die Text-to-Speech-API freigegeben ist
    schluessel = os.environ.get("GOOGLE_TTS_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not schluessel:
        sys.exit("GOOGLE_TTS_API_KEY fehlt (oder GOOGLE_API_KEY mit freigegebener Text-to-Speech-API).")
    sprache = "-".join(stimme.split("-")[:2])
    # Chirp 3 HD kennt keine Pausen-Tags: [break] wird zu einer Satzpause
    text = text.replace("[long-break]", "…").replace("[break]", ",")
    body = {
        "input": {"text": text},
        "voice": {"languageCode": sprache, "name": stimme},
        "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": ABTASTRATE},
    }
    r = requests.post(GOOGLE_TTS_URL, params={"key": schluessel}, json=body, timeout=120)
    if r.status_code != 200:
        sys.exit(f"Google-Fehler {r.status_code}: {r.text[:300]}")
    ziel.write_bytes(base64.b64decode(r.json()["audioContent"]))


def dauer(datei: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(datei)],
        capture_output=True, text=True, check=True,
    ).stdout
    return float(out.strip())


def normieren(quelle: Path, ziel: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(quelle), "-ac", "1", "-ar", str(ABTASTRATE), "-c:a", "pcm_s16le", str(ziel)],
        check=True,
    )


def main() -> None:
    lade_env()
    ap = argparse.ArgumentParser()
    ap.add_argument("sprechtext", type=Path)
    ap.add_argument("ausgabe", type=Path)
    ap.add_argument("--lang", required=True, choices=["de", "en"])
    ap.add_argument("--anbieter", choices=["fish", "google"])
    ap.add_argument("--nur-pruefen", action="store_true", help="nur Zeichen und Kosten zeigen, nichts vertonen")
    a = ap.parse_args()

    cfg = json.loads(Path(os.environ.get("STIMME_DATEI", HIER / "stimme.json")).read_text(encoding="utf-8"))
    anbieter = a.anbieter or cfg["anbieter"]
    if anbieter == "fish":
        modell = cfg["fish"]["modell"]
        stimme = cfg["fish"]["stimmen"][a.lang]
    else:
        modell = "chirp3-hd"
        stimme = cfg["google"]["stimmen"][a.lang]

    absaetze = absaetze_lesen(a.sprechtext)
    if not absaetze:
        sys.exit(f"{a.sprechtext} enthält keinen Text zum Vertonen.")
    a.ausgabe.mkdir(parents=True, exist_ok=True)
    meta_datei = a.ausgabe / "absaetze.json"
    alt = {x["hash"]: x for x in json.loads(meta_datei.read_text(encoding="utf-8"))} if meta_datei.exists() else {}

    neu_zeichen = 0
    for text in absaetze:
        if PAUSE.fullmatch(text):
            continue
        h = hashlib.sha1(f"{anbieter}|{modell}|{stimme}|{text}".encode()).hexdigest()[:12]
        if h not in alt or not (a.ausgabe / alt[h]["datei"]).exists():
            neu_zeichen += len(text)
    kosten = fish_preis(modell, neu_zeichen) if anbieter == "fish" else 0.0
    print(f"{len(absaetze)} Absätze, davon neu zu vertonen: {neu_zeichen} Zeichen, ca. {kosten:.4f} $ ({anbieter}/{modell})")
    if a.nur_pruefen:
        return

    meta = []
    teile = []
    t = 0.0
    with tempfile.TemporaryDirectory() as tmp:
        stille = Path(tmp) / "stille.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={ABTASTRATE}:cl=mono",
             "-t", str(PAUSE_ZWISCHEN_ABSAETZEN), "-c:a", "pcm_s16le", str(stille)],
            check=True,
        )
        for i, text in enumerate(absaetze, 1):
            h = hashlib.sha1(f"{anbieter}|{modell}|{stimme}|{text}".encode()).hexdigest()[:12]
            datei = f"absatz-{h}.wav"
            ziel = a.ausgabe / datei
            pause = PAUSE.fullmatch(text)
            if pause and not ziel.exists():
                subprocess.run(
                    ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={ABTASTRATE}:cl=mono",
                     "-t", pause.group(1), "-c:a", "pcm_s16le", str(ziel)],
                    check=True,
                )
            elif not ziel.exists():
                roh = Path(tmp) / "roh.wav"
                print(f"  vertone Absatz {i} ({len(text)} Zeichen) …", flush=True)
                if anbieter == "fish":
                    fish_tts(text, stimme, modell, roh)
                else:
                    google_tts(text, stimme, roh)
                normieren(roh, ziel)
            d = dauer(ziel)
            meta.append({"nr": i, "hash": h, "datei": datei, "start": round(t, 3), "dauer": round(d, 3), "text": text})
            teile.append(ziel)
            t += d
            if i < len(absaetze):
                teile.append(stille)
                t += PAUSE_ZWISCHEN_ABSAETZEN
        liste = Path(tmp) / "liste.txt"
        liste.write_text("".join(f"file '{p.resolve()}'\n" for p in teile), encoding="utf-8")
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(liste), "-c:a", "pcm_s16le", str(a.ausgabe / "ton.wav")],
            check=True,
        )
    meta_datei.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    # alte, nicht mehr benutzte Absätze aufräumen
    benutzt = {m["datei"] for m in meta}
    for f in a.ausgabe.glob("absatz-*.wav"):
        if f.name not in benutzt:
            f.unlink()
    print(f"Fertig: {a.ausgabe / 'ton.wav'} ({t:.1f} s)")


if __name__ == "__main__":
    main()
