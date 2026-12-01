# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyshacl==0.40.2", "rdflib==7.6.0"]
# ///
"""Verify @mappingthelaw/cccev Turtle output against pinned official CCCEV 2.1.0 SHACL shapes."""
from pathlib import Path
import subprocess

from pyshacl import validate
from rdflib import Graph, Literal, Namespace, RDF, SKOS

ROOT = Path(__file__).resolve().parents[3]
SHAPES_PATH = ROOT / "schemas/shacl/external/cccev-2.1.0.shacl.ttl"
M8G = Namespace("http://data.europa.eu/m8g/")


def run_cccev_turtle() -> str:
    script = """
      import { toTurtle } from "@mappingthelaw/rdf";
      import { cccevRequirementsToGraph } from "@mappingthelaw/cccev";
      const result = cccevRequirementsToGraph([{
        id: "https://example.invalid/requirement/uebungsnachweis",
        name: "Vorlage eines Übungsnachweises",
        description: "Synthetische Anforderung für CCCEV 2.1.0.",
        synthetic: true,
        review: { status: "reviewed", reviewedBy: "exp-demo", reviewedAt: "2026-12-01" },
        referenceFramework: { id: "https://example.invalid/framework/sgb1-60", label: "§ 60 SGB I (Beispiel)" },
        evidenceTypeLists: [{
          id: "https://example.invalid/etl/nachweise",
          name: "Mögliche Nachweise",
          description: "Synthetische Nachweisliste.",
          evidenceTypes: [{
            id: "https://example.invalid/evidence-type/bescheinigung",
            classificationId: "https://example.invalid/concept/attestation",
          }],
        }],
      }]);
      if (result.skippedRequirements !== 0) throw new Error("Unexpected skipped requirement");
      process.stdout.write(toTurtle(result.graph));
    """
    return subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT, text=True)


def main() -> None:
    shapes = Graph().parse(SHAPES_PATH, format="turtle")
    ttl = run_cccev_turtle()
    data = Graph().parse(data=ttl, format="turtle")

    conforms, _, report = validate(data, shacl_graph=shapes)
    assert conforms, f"Expected CCCEV 2.1.0 conformance, got:\n{report}"

    # Deliberate breaks: each must be rejected by the official CCCEV 2.1.0 SHACL shapes.
    breaks = [
        (
            "language-tagged Requirement skos:prefLabel (CCCEV expects xsd:string)",
            lambda g: g.set((next(g.subjects(RDF.type, M8G.Requirement)), SKOS.prefLabel, Literal("Mit Sprache", lang="de"))),
        ),
        (
            "missing ReferenceFramework rdf:type",
            lambda g: g.remove((next(g.subjects(RDF.type, M8G.ReferenceFramework)), RDF.type, M8G.ReferenceFramework)),
        ),
        (
            "missing EvidenceType rdf:type",
            lambda g: g.remove((next(g.subjects(RDF.type, M8G.EvidenceType)), RDF.type, M8G.EvidenceType)),
        ),
    ]
    for label, mutate in breaks:
        broken = Graph()
        for t in data:
            broken.add(t)
        mutate(broken)
        ok, _, _ = validate(broken, shacl_graph=shapes)
        assert not ok, f"Official CCCEV 2.1.0 SHACL did not reject: {label}"

    print(
        f"pySHACL: CCCEV 2.1.0 official shapes accepted @mappingthelaw/cccev output "
        f"({len(data)} triples) and rejected all {len(breaks)} deliberate mistakes."
    )


if __name__ == "__main__":
    main()
