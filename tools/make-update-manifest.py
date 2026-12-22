#!/usr/bin/env python3
"""Regenerate update.json (OTA manifest) for «رحّال العالم | Rahhal World».

Usage: python3 tools/make-update-manifest.py [version]
Without a version, increments the version in the existing update.json
(starts at 1). The installed app downloads every listed file from the
GitHub Pages (osama-t-alosaimi.github.io/rahhal-world), verifies
each SHA-256 and byte count, then swaps the whole set in atomically
(see android/.../OtaUpdater.java). Pages serves the same origin; no mirror purge needed.

Included: the web app only — root pages/manifest/sw, css/, js/, data/
(country packs included), icons/, flags/. Excluded: android/, docs/, tools/,
tests/, and large binaries (audio/video/archives, anything > 5 MiB),
which ship inside the APK instead of over the air.
"""
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_FILES = ["index.html", "privacy.html", "manifest.webmanifest", "sw.js"]  # admin excluded: owner-only, never shipped to visitors
WEB_DIRS = ["css", "js", "data", "icons", "flags"]
ALLOWED_EXT = {".html", ".css", ".js", ".json", ".webmanifest", ".svg",
               ".png", ".jpg", ".jpeg", ".webp", ".ico", ".txt"}
MAX_FILE_BYTES = 5 * 1024 * 1024


def collect():
    rels = [f for f in ROOT_FILES if os.path.isfile(os.path.join(ROOT, f))]
    missing = [f for f in ROOT_FILES if f not in rels]
    for folder in WEB_DIRS:
        base = os.path.join(ROOT, folder)
        for dirpath, _dirs, names in os.walk(base):
            for name in sorted(names):
                if name.startswith(".") or "preview" in name:
                    continue
                rel = os.path.relpath(os.path.join(dirpath, name), ROOT)
                if os.path.splitext(name)[1].lower() not in ALLOWED_EXT:
                    print(f"excluded (type): {rel}", file=sys.stderr)
                    continue
                if os.path.getsize(os.path.join(ROOT, rel)) > MAX_FILE_BYTES:
                    print(f"excluded (>5MiB, ships in APK): {rel}", file=sys.stderr)
                    continue
                if rel in ("js/admin.js", "css/admin.css"):
                    print(f"excluded (admin): {rel}", file=sys.stderr); continue
                rels.append(rel)
    return sorted(rels), missing


def main():
    manifest_path = os.path.join(ROOT, "update.json")
    if len(sys.argv) > 1:
        version = int(sys.argv[1])
    elif os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as fh:
            version = int(json.load(fh).get("version", 0)) + 1
    else:
        version = 1

    rels, missing = collect()
    for name in missing:
        print(f"missing, skipped: {name}", file=sys.stderr)
    entries = []
    for rel in rels:
        with open(os.path.join(ROOT, rel), "rb") as fh:
            data = fh.read()
        entries.append({"path": rel.replace(os.sep, "/"),
                        "sha256": hashlib.sha256(data).hexdigest(),
                        "bytes": len(data)})
    manifest = {"app": "rahhal-world", "version": version, "files": entries}
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    total = sum(e["bytes"] for e in entries)
    print(f"update.json version {version}: {len(entries)} files, {total} bytes")
    if "index.html" not in rels:
        print("WARNING: index.html missing — OTA set is incomplete; "
              "do not publish this manifest yet.", file=sys.stderr)


if __name__ == "__main__":
    main()
