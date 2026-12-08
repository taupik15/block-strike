#!/usr/bin/env python3
"""Stage the current BLOCK STRIKE web game in APK assets without re-uploading a separate copy to GitHub."""
import argparse
import pathlib
import shutil
import sys

FILES = ("index.html", "manifest.webmanifest", "LICENSE", "ASSET_NOTICES.md", "cs16forge.txt")
DIRS = ("js", "css", "assets")
DEAD_JS = {
    "audio.js", "bots.js", "buymenu.js", "camera-profile.js", "chat.js",
    "config.js", "economy.js", "grenades.js", "hud.js", "input.js",
    "main.js", "maps.js", "net.js", "physics.js", "player.js",
    "scoreboard.js", "state.js", "weapons.js",
    "modes/deathmatch.js", "modes/teamdm.js",
}

parser = argparse.ArgumentParser()
parser.add_argument("game_root", type=pathlib.Path)
parser.add_argument("destination", type=pathlib.Path)
args = parser.parse_args()
source, target = args.game_root.resolve(), args.destination.resolve()
if not (source / "index.html").is_file() or not (source / "assets").is_dir():
    sys.exit("ERROR: root must contain index.html and assets/. Extract the complete current game first.")
if target == source or any((source / name) == target or (source / name) in target.parents for name in DIRS):
    sys.exit("ERROR: source and target must differ")
if target.exists():
    shutil.rmtree(target)
target.mkdir(parents=True)
for path in FILES:
    file = source / path
    if file.is_file():
        shutil.copy2(file, target / path)
for part in DIRS:
    if not (source / part).is_dir():
        sys.exit(f"ERROR: missing {part}/")
    shutil.copytree(source / part, target / part, symlinks=False)

for rel in DEAD_JS:
    dead_file = target / "js" / rel
    if dead_file.is_file():
        dead_file.unlink()

count = sum(1 for f in target.rglob('*') if f.is_file())
size = sum(f.stat().st_size for f in target.rglob('*') if f.is_file())
print(f"Staged {count} runtime files ({size/1024/1024:.1f} MiB) into {target}")
