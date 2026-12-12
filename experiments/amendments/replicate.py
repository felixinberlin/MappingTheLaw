# SPDX-License-Identifier: Apache-2.0
"""Independent panel enumeration and calendar calculation. Optional pinned Python replication."""
from datetime import date, timedelta
from pathlib import Path
import hashlib
import json
import sys

here = Path(__file__).parent
records = json.loads((here / "deadline-observations.json").read_text())["results"]


def reference(post, state):
    receipt = post + timedelta(days=3 if post.year == 2024 else 4)
    raw = receipt.replace(month=receipt.month + 1)  # all cases before day 28 and December
    end = raw + timedelta(days=7 - raw.weekday() if raw.weekday() >= 5 else 0)
    if state == "BE" and end == date(2025, 5, 8):
        end += timedelta(days=1)
    return dict(receipt=str(receipt), raw=str(raw), end=str(end))


def planned():
    for m in [2, 9]:
        for y in range(2024 if m == 2 else 2025, 2027):
            for d in range(1, 22):
                post = date(y, m, d)
                ref = reference(post, "BE")
                if post.weekday() < 5 and not any(ref[k].endswith("-03-08") for k in ("raw", "end")):
                    yield post, "BE", ref
    for state in ("BE", "HH"):
        for d in (3, 4, 5):
            post = date(2025, 4, d)
            yield post, state, reference(post, state)


def replicate(root):
    code = (Path(root) / "5/fristen_de.py").read_bytes()
    blob = hashlib.sha1(f"blob {len(code)}\0".encode() + code).hexdigest()
    if blob != "312db01dc208348cbf7ee6e30f9be29d323a3fd8":
        raise ValueError("unexpected upstream Python blob")
    module = {}
    exec(compile(code, "fristen_de.py", "exec"), module)
    posts = [r["post"] for r in records if "fristen" in r["values"]]
    posts += [str(date(y, 8, first + i)) for y, first in [(2025, 4), (2026, 3)] for i in range(5)]
    output = {}
    for post in posts:
        result = module["berechne_widerspruchsfrist"](bescheid_datum=date.fromisoformat(post))
        output[post] = [result["bekanntgabe"], result["fristende"]]
    return output


if __name__ == "__main__":
    refs = []
    for row, (post, state, ref) in zip(records, planned(), strict=True):
        if (row["post"], row["state"]) != (str(post), state):
            raise ValueError("unexpected case")
        refs.append(ref)
    payload = (json.dumps(refs, separators=(",", ":")) + "\n").encode()
    if hashlib.sha256(payload).hexdigest() != "bcfa60bf0411c3a9086de79548c2bb05c0942eb4ddcce8125ce5a12131d381c5":
        raise ValueError("calendar reference mismatch")
    if len(sys.argv) == 1:
        print(f"Matched {len(refs)} frozen references")
    else:
        print(json.dumps(replicate(sys.argv[1]), indent=2))
