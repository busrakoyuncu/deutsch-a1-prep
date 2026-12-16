"""Turns the jobs from build-audio.ts (JSON on standard input) into MP3 files.

Usage: build_audio.py VOICES_FOLDER TARGET_FOLDER
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

RATE = 22050
TURN_PAUSE = 0.55
SENTENCE_PAUSE = 0.45
LOUDNESS = 0.165
FRAME = RATE // 50

voices_folder, target = Path(sys.argv[1]), Path(sys.argv[2])
loaded: dict[str, PiperVoice] = {}


def silence(seconds: float) -> np.ndarray:
    return np.zeros(int(RATE * seconds), dtype=np.float32)


def tone(frequency: float, seconds: float, fade: float, level: float) -> np.ndarray:
    t = np.arange(int(RATE * seconds)) / RATE
    envelope = np.minimum(1, t / 0.01) * np.exp(-t / fade) * np.minimum(1, (seconds - t) / 0.03)
    wave = np.sin(2 * np.pi * frequency * t) + 0.3 * np.sin(4 * np.pi * frequency * t)
    return (wave * envelope * level).astype(np.float32)


def speech_level(audio: np.ndarray) -> float:
    frames = audio[: len(audio) // FRAME * FRAME].reshape(-1, FRAME)
    levels = np.sqrt((frames**2).mean(axis=1))
    return float(np.sqrt((levels[levels > 0.1 * levels.max()] ** 2).mean()))


def trim(audio: np.ndarray) -> np.ndarray:
    loud = np.flatnonzero(np.abs(audio) > 0.01 * np.abs(audio).max())
    margin = int(RATE * 0.04)
    return audio[max(0, loud[0] - margin) : loud[-1] + margin]


def change_pitch(audio: np.ndarray, factor: float) -> np.ndarray:
    """Like playing a tape faster or slower. The pace was adjusted before, so only the pitch changes."""
    if factor == 1:
        return audio
    length = round(len(audio) / factor)
    spectrum = np.fft.rfft(audio)
    bins = np.zeros(length // 2 + 1, dtype=complex)
    kept = min(len(bins), len(spectrum))
    bins[:kept] = spectrum[:kept]
    return (np.fft.irfft(bins, length) * length / len(audio)).astype(np.float32)


def say(line: dict) -> np.ndarray:
    name, text = line["model"], line["text"]
    if name not in loaded:
        loaded[name] = PiperVoice.load(voices_folder / f"{name}.onnx")
        assert loaded[name].config.sample_rate == RATE, f"{name} has another sample rate"
    voice = loaded[name]
    config = SynthesisConfig(speaker_id=line.get("speaker"), length_scale=line["pace"] * line["pitch"], noise_w_scale=line["rhythm"])
    # The program is a little random and stumbles now and then. The version of middle length is a normal one.
    versions = [[change_pitch(trim(chunk.audio_float_array), line["pitch"]) for chunk in voice.synthesize(text, config)] for _ in range(3)]
    sentences = sorted(versions, key=lambda version: sum(map(len, version)))[1]
    sounds = sum(len([sound for sound in sentence if sound.isalpha()]) for sentence in voice.phonemize(text))
    speed = sum(map(len, sentences)) / RATE / sounds
    if not 0.055 <= speed <= 0.13:
        print(f"  check by ear: {speed:.3f} s per sound in \"{text}\"")
    parts = []
    for sentence in sentences:
        parts += [sentence, silence(SENTENCE_PAUSE)]
    audio = np.concatenate(parts[:-1])
    return audio * (LOUDNESS / speech_level(audio))


def build(job: dict) -> float:
    parts = [silence(0.3)]
    if job["sound"] == "announcement":
        parts += [tone(523.25, 0.45, 0.35, 0.16), tone(659.25, 0.45, 0.35, 0.16), tone(783.99, 0.9, 0.5, 0.16), silence(0.3)]
    if job["sound"] == "phone":
        parts += [tone(950, 0.35, 5, 0.1), silence(0.5)]
    for line in job["lines"]:
        parts += [say(line), silence(TURN_PAUSE)]
    audio = np.concatenate(parts)
    audio = np.tanh(audio / 0.9) * 0.9  # softens single peaks
    effect = ["-af", "highpass=f=280,lowpass=f=3600,volume=2dB"] if job["sound"] == "phone" else []
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", *effect, "-c:a", "libmp3lame", "-b:a", "48k", target / f"{job['id']}.mp3"],
        input=audio.astype("<f4").tobytes(),
        check=True,
    )
    return len(audio) / RATE


jobs = json.load(sys.stdin)
seconds = [build(job) for job in jobs]
print(f"{len(jobs)} recordings, {sum(seconds) / 60:.1f} minutes, {min(seconds):.0f} to {max(seconds):.0f} seconds each")
