"""Check packed runtime bytes and reject accidental local files before release."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile
import sys

version = json.loads(Path("package.json").read_text())["version"]
expected = json.loads(Path("mobile/ios/Studio/files.json").read_text())
assert version == expected["version"]
assert len(expected["files"]) >= 263
assert 'transfer.js' in expected['files']
if version == "0.12.0":
    # The already released iOS application and Android must use the same runtime.
    assert hashlib.sha256(Path("mobile/ios/Studio/files.json").read_bytes()).hexdigest() == (
        "479ef8f7daee2449dd3d539c7e63518f4c2b153a288807fcaac61193610a736b"
    )
for season in ("spring", "summer", "autumn", "winter"):
    assert f"gallery/season-{season}.webp" in expected["files"]
for file in Path("dist/mobile").glob("FloraFold-*"):
    if file.suffix not in {".ipa", ".apk", ".zip"}:
        continue
    with ZipFile(file) as archive:
        files = [x for x in archive.namelist() if not x.endswith("/")]
        assert len(files) == len(set(files))
        assert not any(".." in f.split("/") or f.startswith("/") for f in files)
        assert not any(f.endswith((".p12", ".keystore", ".flower.json", ".florafold", ".mobileprovision", ".blend", ".jks", ".p8")) for f in files)
        if file.suffix == ".apk":
            prefix = "assets/"
            assert {f for f in files if not f.startswith(prefix)} == {
                "AndroidManifest.xml", "resources.arsc", "classes.dex",
                "res/drawable-nodpi-v4/florafold.png",
            }
        else:
            prefix = "Payload/FloraFold.app/Studio/" if file.suffix == ".ipa" else "FloraFold/Studio/" if "Xcode" in file.name else "FloraFold.app/Studio/"
        actual = json.loads(archive.read(prefix + "files.json"))
        assert actual == expected
        assert {f[len(prefix):] for f in files if f.startswith(prefix)} == set(expected["files"]) | {"files.json"}
        for path, digest in expected["files"].items():
            assert hashlib.sha256(archive.read(prefix + path)).hexdigest() == digest, path
        print("Verified", file.name, len(expected["files"]), "resources")
    print("SHA256",hashlib.sha256(file.read_bytes()).hexdigest())
