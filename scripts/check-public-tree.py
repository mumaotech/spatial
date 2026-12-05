"""Fail closed on the deliberately small public source inventory."""
from pathlib import Path
import re
import subprocess

expected = {
    ".github/workflows/module.yml",
    ".gitignore",
    "COPYRIGHT.md",
    "Package.swift",
    "README.md",
    "Sources/SpatialCore/HingeReader.swift",
    "Sources/SpatialCore/Projection.swift",
    "Tests/SpatialCoreTests/SpatialCoreTests.swift",
    "examples/geometry.mjs",
    "examples/index.html",
    "scripts/check-public-tree.py",
    "web/spatial.mjs",
    "web/spatial.test.mjs",
}

root = Path(__file__).resolve().parents[1]
index = subprocess.check_output(["git", "ls-files", "--stage", "-z"], cwd=root)
tracked = {}
for entry in index.decode().split("\0"):
    if not entry:
        continue
    metadata, path = entry.split("\t", 1)
    mode, sha, stage = metadata.split()
    if mode != "100644" or stage != "0":
        raise SystemExit(f"Nonregular or unresolved index entry: {path}")
    tracked[path] = sha
if set(tracked) != expected:
    raise SystemExit(f"Public inventory mismatch: {sorted(set(tracked) ^ expected)}")

blocked = re.compile(
    r"tuibeitu|推背图|金玉|古籍|藏册|data:(?:image|application)/|"
    r"BEGIN (?:[A-Z]+ )?PRIVATE KEY|github_pat_|gh[pousr]_[A-Za-z0-9]|"
    r"\$\{\{\s*secrets\.|/Users/|\.mobileprovision|dev-secret",
    re.I,
)
for path, sha in tracked.items():
    blob = subprocess.check_output(["git", "cat-file", "blob", sha], cwd=root)
    if len(blob) > 32000 or "\0" in blob.decode("utf-8"):
        raise SystemExit(f"Unexpected data in {path}")
    if path != "scripts/check-public-tree.py" and blocked.search(blob.decode("utf-8")):
        raise SystemExit(f"Restricted marker found in {path}")

print(f"Verified {len(tracked)} allowlisted text files")
