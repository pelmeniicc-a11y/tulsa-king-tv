"""Populate the two TV projects from the public TVmaze artwork manifest."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "tools/artwork.json").read_text())
for name, (url, digest) in manifest.items():
    if not re.fullmatch(r"(TV/(art|thumbs|covers)|CustomHome/assets/tulsa)/[a-z0-9-]+\.jpg", name):
        raise SystemExit(f"Unexpected image path {name}")
    if not url.startswith("https://static.tvmaze.com/uploads/"):
        raise SystemExit(f"Unexpected source for {name}")
    path = root / name
    if path.exists():
        data = path.read_bytes()
    else:
        data = subprocess.check_output([
            "curl", "--fail", "--silent", "--show-error", "--retry", "3",
            "--max-time", "40", url
        ])
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit(f"Image changed. Review {name} before building.")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as output:
            output.write(data)
print(f"Verified {len(manifest)} artwork files")
