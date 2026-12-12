#!/usr/bin/env python3
"""Print the size_bytes and sha256 fields for a downloaded APK.

Usage: python tools/apk_info.py path/to/app.apk
"""
import hashlib
import json
import sys
import zipfile


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__, file=sys.stderr)
        return 2
    path = sys.argv[1]
    try:
        with zipfile.ZipFile(path) as archive:
            archive.getinfo("AndroidManifest.xml")
        digest = hashlib.sha256()
        size = 0
        with open(path, "rb") as apk:
            while chunk := apk.read(1 << 20):
                digest.update(chunk)
                size += len(chunk)
    except (OSError, KeyError, zipfile.BadZipFile) as error:
        print(f"Not a readable APK: {error}", file=sys.stderr)
        return 1
    print(json.dumps({"size_bytes": size, "sha256": digest.hexdigest()}, indent=2)[1:-1].strip("\n"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
