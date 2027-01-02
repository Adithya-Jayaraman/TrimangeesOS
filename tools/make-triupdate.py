r"""
make-triupdate.py  —  packs TrimangeesOS Max into a single .triupdate file.

Usage (Windows):   python tools\make-triupdate.py 1.0.1 "What changed"
Output:            dist\TrimangeesOS-Max-1.0.1.triupdate

Install it by dragging it into TriUpdate, or copying it into the pendrive's
TrimangeesOS-Max\\Updates folder. Only the system is replaced — your files,
apps and settings are never touched.
"""
import json, sys, tarfile, io, os, datetime, pathlib

# refuse to build if parts of the OS can silently break each other (see tools/check-clashes.py)
import subprocess as _sp, os as _os, sys as _sys
if _sp.call([_sys.executable, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'check-clashes.py')]) != 0 and '--force' not in _sys.argv:
    _sys.exit('Not building: fix the clashes above first.')

ROOT = pathlib.Path(__file__).resolve().parent.parent
SYSTEM = ROOT / "system"

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    version = sys.argv[1].lstrip("v")
    notes = sys.argv[2] if len(sys.argv) > 2 else ""
    parts = version.split(".")
    if len(parts) not in (3, 4) or not all(p.isdigit() for p in parts):
        sys.exit("Version must look like 1.0.1 (or 1.0.1.1 for a quick fix)")

    # keep version.json in the source in step with the package
    vfile = SYSTEM / "version.json"
    v = json.loads(vfile.read_text(encoding="utf-8"))
    v["version"] = version
    v["date"] = datetime.date.today().isoformat()
    vfile.write_text(json.dumps(v, indent=2) + "\n", encoding="utf-8")

    manifest = {"product": "TrimangeesOS Max", "version": version, "codename": v.get("codename", ""),
                "date": v["date"], "notes": notes}
    out_dir = ROOT / "dist"; out_dir.mkdir(exist_ok=True)
    out = out_dir / f"TrimangeesOS-Max-{version}.triupdate"
    # 3.0: ship the release notes inside the system (Settings → Update history reads them)
    notes_md = ROOT / "RELEASE_NOTES.md"
    if notes_md.exists(): (SYSTEM / "shell" / "release-notes.md").write_text(notes_md.read_text(encoding="utf-8"), encoding="utf-8")
    # 3.0: a list of every system file and its fingerprint, so TrimangeesOS can find and repair damaged files
    import hashlib
    lines = []
    for folder in ("shell", "server"):
        for f in sorted((SYSTEM / folder).rglob("*")):
            if f.is_file() and "__pycache__" not in f.parts:
                lines.append(hashlib.sha256(f.read_bytes()).hexdigest() + "  " + f.relative_to(SYSTEM).as_posix())
    sums = ("\n".join(lines) + "\n").encode()
    with tarfile.open(out, "w:gz") as tar:
        data = json.dumps(manifest, indent=2).encode()
        info = tarfile.TarInfo("manifest.json"); info.size = len(data); info.mtime = int(datetime.datetime.now().timestamp())
        tar.addfile(info, io.BytesIO(data))
        si = tarfile.TarInfo("files.sha256"); si.size = len(sums); si.mtime = info.mtime
        tar.addfile(si, io.BytesIO(sums))
        for folder in ("shell", "server"):
            tar.add(SYSTEM / folder, arcname=folder, filter=lambda t: None if "__pycache__" in t.name else t)
    print(f"Made {out}  ({out.stat().st_size // 1024} KB)")

if __name__ == "__main__":
    main()
