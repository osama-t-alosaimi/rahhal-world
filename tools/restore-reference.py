#!/usr/bin/env python3
"""Restore individual .opus files from .opus.b64 in reference-v1.6.1-2026-12-21 and verify SHA-256."""
import base64, hashlib, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
manifest = json.load(open(os.path.join(ROOT, "reference-manifest.json"), encoding="utf-8"))
bad = []
for entry in manifest["files"]:
    p = entry["path"]
    full = os.path.join(ROOT, p)
    if p.endswith(".opus") and not os.path.exists(full):
        b64 = full + ".b64"
        if os.path.exists(b64):
            open(full, "wb").write(base64.b64decode(open(b64, "rb").read()))
    if not os.path.exists(full):
        bad.append((p, "missing")); continue
    data = open(full, "rb").read()
    if len(data) != entry["bytes"] or hashlib.sha256(data).hexdigest() != entry["sha256"]:
        bad.append((p, "hash/size mismatch"))
print(f"checked {len(manifest['files'])} files, problems: {len(bad)}")
for p, why in bad[:50]:
    print(" -", p, why)
sys.exit(1 if bad else 0)
