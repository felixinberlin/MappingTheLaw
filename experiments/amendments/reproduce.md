# Reproduce the amendment pilot

Use the repository's installed workspaces. Tested with Node 24.18.0, TypeScript from the lockfile, Python 3.12.3 and Linux. Start in the repository root. The commands below need no external sources and execute no external project code.

```sh
npm run build:packages
node_modules/.bin/vitest run test/amendment-audit.test.mjs
cd experiments/amendments
sha256sum -c SHA256SUMS
node compare.mjs
node audit.mjs
node deadlines.mjs
python3 -I -S replicate.py
```

The first JSON report includes the review state, money differences, deadlines, and port comparison. The other two show all housing rows and boundary controls, and every calendar discrepancy respectively. A successful replay means the recorded findings are reproducible. It does not certify the examined software. The February and September records store ISO pairs in the order presumed receipt, last filing date. Differences are observed minus expected. Money comparisons use integer cents. The calendar code is specific to the tested windows.

## Optional independent collection

Use a disposable environment without credentials or network access for execution. The collectors run third-party code. Git blob checks pin bytes and provide no security isolation. No source download or installation runs as part of the test suite. Obtain the files in [the first manifest](upstream.json) under directories 0–2 and [the second](deadline-upstream.json) under 3–5. Add `5/fristen_de.py` from the same commit, blob `312db01dc208348cbf7ee6e30f9be29d323a3fd8`. The identifiers use Git SHA-1 over the blob header and bytes. Acquisition in a separate network-enabled environment can use the following snippet from this directory. Choose an empty external folder.

```sh
export TREES="$(mktemp -d)"
python3 -I -S - <<'PY'
from pathlib import Path
import hashlib, json, os, urllib.request
pins = json.loads(Path("upstream.json").read_text()) + json.loads(Path("deadline-upstream.json").read_text())
pins[5]["blobs"]["fristen_de.py"] = "312db01dc208348cbf7ee6e30f9be29d323a3fd8"
for i, pin in enumerate(pins):
    for path, digest in pin["blobs"].items():
        url = f'https://raw.githubusercontent.com/{pin["repo"]}/{pin["revision"]}/{path}'
        with urllib.request.urlopen(url, timeout=30) as response:
            data = response.read()
        if hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest() != digest:
            raise ValueError(path)
        out = Path(os.environ["TREES"]) / str(i) / path
        out.parent.mkdir(parents=True, exist_ok=True)
        with out.open("xb") as f:
            f.write(data)
PY
```

With those reviewed files mounted at `$TREES`, run in the disposable environment. These commands do not overwrite the observations.

```sh
set -eu
out="$(mktemp -d)"
node observe.mjs "$TREES" > "$out/observations.json"
TZ=UTC node observe-deadlines.mjs "$TREES" > "$out/deadline-observations.json"
TZ=Europe/Berlin node observe-deadlines.mjs "$TREES" > "$out/berlin.json"
cmp "$out/berlin.json" "$out/deadline-observations.json"
node observe-deadlines.mjs "$TREES" --august > "$out/august-observations.json"
python3 -I -S replicate.py "$TREES" > "$out/python-observations.json"
for f in *observations.json; do cmp "$f" "$out/$f"; done
node compare.mjs "$out"
node intervention.mjs "$TREES"
```

The exact numeric record, including binary floating-point representation before rounding, is for the tested runtime. Intervention reruns unmodified inputs first, then checks only predicted fields changed. It touches no upstream files. The adapters use TypeScript transpilation without bundling or type-dependent transforms, isolate the single Leipzig function via the compiler API, and invoke the Python calculator through its module CLI. No UI was rendered. Date observation deliberately omits case types outside an implementation's stated period or calendar coverage. Reproduction requires the pinned bytes even if a repository subsequently changes.
