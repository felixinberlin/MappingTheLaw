# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "pyshacl==0.40.2",
#   "rdflib==7.6.0",
# ]
# ///
# SPDX-License-Identifier: Apache-2.0
"""Independent pySHACL + RDFLib SPARQL verification for synthetic walkthrough artifacts."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from pyshacl import validate
from rdflib import Graph

ROOT = Path(__file__).resolve().parents[2]
SHAPES = ROOT / "schemas" / "shacl"
QUERIES = ROOT / "queries"


def check_shacl(data_path: Path, data_format: str, shapes_path: Path, label: str) -> None:
    data_graph = Graph().parse(data_path, format=data_format)
    shapes_graph = Graph().parse(shapes_path, format="turtle")
    conforms, _, report_text = validate(
        data_graph,
        shacl_graph=shapes_graph,
        inference="none",
        abort_on_first=False,
    )
    if not conforms:
        raise AssertionError(f"SHACL failed for {label} against {shapes_path.name}:\n{report_text}")
    print(f"OK SHACL {label}: {len(data_graph)} triples conform to {shapes_path.name}")


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: uv run fixtures/synthetic-walkthrough/verify-walkthrough.py <out-dir>", file=sys.stderr)
        return 1

    out_dir = Path(sys.argv[1]).resolve()
    check_shacl(out_dir / "graph.ttl", "turtle", SHAPES / "release.shapes.ttl", "graph.ttl")
    check_shacl(out_dir / "provenance.ttl", "turtle", SHAPES / "votes.shapes.ttl", "provenance.ttl")
    check_shacl(out_dir / "cpsv.ttl", "turtle", SHAPES / "external" / "cpsv-ap-3.1.0.shacl.ttl", "cpsv.ttl")
    check_shacl(out_dir / "cccev.ttl", "turtle", SHAPES / "external" / "cccev-2.1.0.shacl.ttl", "cccev.ttl")
    check_shacl(out_dir / "dcat.jsonld", "json-ld", SHAPES / "external" / "dcat-ap-3.0.0.shacl.ttl", "dcat.jsonld")

    ttl_graph = Graph().parse(out_dir / "graph.ttl", format="turtle")
    jsonld_graph = Graph().parse(out_dir / "graph.json", format="json-ld")
    nt_graph = Graph().parse(out_dir / "graph.nt", format="nt")
    if len(ttl_graph) != len(jsonld_graph) or len(ttl_graph) != len(nt_graph):
        raise AssertionError(
            f"RDF triple count mismatch: ttl={len(ttl_graph)}, jsonld={len(jsonld_graph)}, nt={len(nt_graph)}"
        )

    for rq_file in sorted(QUERIES.glob("*.rq")):
        query = rq_file.read_text(encoding="utf-8")
        rows_ttl = sorted(tuple(str(c) for c in row) for row in ttl_graph.query(query))
        rows_json = sorted(tuple(str(c) for c in row) for row in jsonld_graph.query(query))
        if rows_ttl != rows_json:
            raise AssertionError(f"SPARQL mismatch between Turtle and JSON-LD for {rq_file.name}")
        if rq_file.name == "status-summary.rq":
            statuses = {row[0] for row in rows_ttl}
            expected = {
                "fachlich_bestaetigt",
                "strittig",
                "korrektur_vorgeschlagen",
                "fachlich_abgelehnt",
                "offen",
            }
            if statuses != expected:
                raise AssertionError(f"Expected all 5 expertStatus buckets, got {sorted(statuses)}")
        print(f"OK SPARQL {rq_file.name}: {len(rows_ttl)} rows (Turtle == JSON-LD)")

    summary = json.loads((out_dir / "summary.json").read_text(encoding="utf-8"))
    print(f"Walkthrough verification passed for synthetic release {summary['release']}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
