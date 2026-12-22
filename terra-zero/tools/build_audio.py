"""Converte os sons escolhidos para MP3 em src/assets/audio/.

Uso: python tools/build_audio.py PASTA_COM_AS_FONTES   (precisa de ffmpeg)
A pasta deve ter: impact/ (Kenney Impact Sounds, Audio/), interface/ (Kenney Interface
Sounds, Audio/), rpg/ (Kenney RPG Audio), jingles/ (Kenney Music Jingles) e music.ogg.
"""
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "audio"
SOUNDS = {
    "hit1": "impact/impactPunch_medium_000.ogg",
    "hit2": "impact/impactPunch_medium_002.ogg",
    "hit3": "impact/impactPunch_medium_004.ogg",
    "wood1": "impact/impactWood_medium_000.ogg",
    "wood2": "impact/impactPlank_medium_002.ogg",
    "spin": "impact/impactPunch_heavy_001.ogg",
    "swing1": "rpg/cloth_1.ogg",
    "swing2": "rpg/cloth_3.ogg",
    "death1": "impact/impactSoft_heavy_000.ogg",
    "death2": "impact/impactSoft_heavy_003.ogg",
    "step1": "impact/footstep_concrete_000.ogg",
    "step2": "impact/footstep_concrete_002.ogg",
    "click": "interface/click_002.ogg",
    "start": "jingles/jingles_hit_10.ogg",
    "victory": "jingles/jingles_steel_10.ogg",
    "music": "music.ogg",
}


def main():
    source = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    for name, path in SOUNDS.items():
        matches = [source / path] if (source / path).exists() else list(source.rglob(Path(path).name))
        if not matches:
            raise SystemExit(f"não achei {path}")
        quality = ["-b:a", "96k"] if name == "music" else ["-ac", "1", "-b:a", "64k"]
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(matches[0]), "-map_metadata", "-1", *quality, str(OUT / f"{name}.mp3")],
            check=True,
        )


if __name__ == "__main__":
    main()
