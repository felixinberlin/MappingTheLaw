# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["rdflib==7.6.0"]
# ///
"""Run all SPARQL queries in queries/ against Release 0.1.0 Turtle and JSON-LD exports."""
import json
from pathlib import Path
import subprocess

import rdflib
from rdflib import Graph, Literal, Namespace, URIRef

ROOT = Path(__file__).resolve().parents[1]
QUERIES_DIR = Path(__file__).resolve().parent
RELEASE = "data/releases/0.1.0"
MTL = Namespace("https://mappingthelaw.org/ns#")
VALID_STATUSES = {
    "offen",
    "fachlich_bestaetigt",
    "fachlich_abgelehnt",
    "korrektur_vorgeschlagen",
    "strittig",
}


def run_node(*args: str) -> str:
    return subprocess.check_output(["node", *args], cwd=ROOT, text=True)


def serialize_rows(result) -> list[dict[str, str | None]]:
    vars_ = [str(v) for v in result.vars]
    return [
        {name: (str(row[i]) if row[i] is not None else None) for i, name in enumerate(vars_)}
        for row in result
    ]


def check_queries() -> None:
    manifest = json.loads((QUERIES_DIR / "expected-0.1.0.json").read_text(encoding="utf-8"))
    ttl_data = run_node("scripts/export-rdf.mjs", RELEASE)
    jsonld_data = run_node("scripts/export-jsonld.mjs", RELEASE)

    turtle = Graph().parse(data=ttl_data, format="turtle")
    jsonld = Graph().parse(data=jsonld_data, format="json-ld")
    assert len(turtle) == len(jsonld), f"Graph size mismatch: {len(turtle)} vs {len(jsonld)}"

    for entry in manifest["queries"]:
        rq_text = (QUERIES_DIR / entry["file"]).read_text(encoding="utf-8")
        rows_ttl = serialize_rows(turtle.query(rq_text))
        rows_jsonld = serialize_rows(jsonld.query(rq_text))
        assert rows_ttl == rows_jsonld, f"{entry['file']}: Turtle and JSON-LD query outputs differ"
        assert len(rows_ttl) == entry["expectedCount"], (
            f"{entry['file']}: expected {entry['expectedCount']} rows, got {len(rows_ttl)}"
        )
        for col in entry["statusColumns"]:
            assert all(row.get(col) in VALID_STATUSES for row in rows_ttl), (
                f"{entry['file']}: invalid or missing status in column {col}"
            )
        for key, expected_val in entry["firstRow"].items():
            actual_val = rows_ttl[0].get(key)
            assert actual_val == expected_val, (
                f"{entry['file']}: firstRow[{key}] expected {expected_val!r}, got {actual_val!r}"
            )

    summary_rows = serialize_rows(turtle.query((QUERIES_DIR / "status-summary.rq").read_text(encoding="utf-8")))
    assert sum(int(row["count"]) for row in summary_rows) == 668

    # Deliberate break 1: mark one § 66 SGB I statement as fachlich_bestaetigt and verify queries reflect it.
    mutated = Graph()
    for triple in turtle:
        mutated.add(triple)
    target_rel = URIRef(serialize_rows(turtle.query((QUERIES_DIR / "unreviewed-by-norm.rq").read_text(encoding="utf-8")))[0]["rel"])
    mutated.set((target_rel, MTL.expertStatus, Literal("fachlich_bestaetigt")))

    mutated_summary = serialize_rows(mutated.query((QUERIES_DIR / "status-summary.rq").read_text(encoding="utf-8")))
    counts = {(row["expertStatus"], row["evidenceStatus"]): int(row["count"]) for row in mutated_summary}
    assert counts == {("fachlich_bestaetigt", "ausstehend"): 1, ("offen", "ausstehend"): 667}, counts

    mutated_unreviewed = serialize_rows(mutated.query((QUERIES_DIR / "unreviewed-by-norm.rq").read_text(encoding="utf-8")))
    assert len(mutated_unreviewed) == 33, f"Expected 33 unreviewed rows after mutation, got {len(mutated_unreviewed)}"
    assert all(row["rel"] != str(target_rel) for row in mutated_unreviewed)

    # Deliberate break 2: add a bare plain triple without rdf:Statement; no query may return it.
    plain_graph = Graph()
    for triple in turtle:
        plain_graph.add(triple)
    plain_graph.add((
        URIRef("https://mappingthelaw.org/id/concept/SYNTHETIC_PLAIN_ONLY_A"),
        MTL.requires,
        URIRef("https://mappingthelaw.org/id/norm/sgb1_66"),
    ))
    for entry in manifest["queries"]:
        rq_text = (QUERIES_DIR / entry["file"]).read_text(encoding="utf-8")
        rows_plain = serialize_rows(plain_graph.query(rq_text))
        assert len(rows_plain) == entry["expectedCount"], (
            f"{entry['file']}: bare plain triple leaked into results"
        )

    print(
        f"RDFLib {rdflib.__version__}: {len(manifest['queries'])} SPARQL queries verified identically "
        f"on Turtle and JSON-LD ({len(turtle)} triples, deliberate breaks caught)."
    )


if __name__ == "__main__":
    check_queries()
