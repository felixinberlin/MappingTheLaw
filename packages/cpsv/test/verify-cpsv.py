# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyshacl==0.40.2", "rdflib==7.6.0"]
# ///
"""Verify @mappingthelaw/cpsv Turtle output against pinned official CPSV-AP 3.1.0 SHACL shapes."""
from pathlib import Path
import subprocess

from pyshacl import validate
from rdflib import Graph, Literal, Namespace, RDF

ROOT = Path(__file__).resolve().parents[3]
SHAPES_PATH = ROOT / "schemas/shacl/external/cpsv-ap-3.1.0.shacl.ttl"
CPSV = Namespace("http://purl.org/vocab/cpsv#")
M8G = Namespace("http://data.europa.eu/m8g/")
DCT = Namespace("http://purl.org/dc/terms/")


def run_cpsv_turtle() -> str:
    script = """
      import { toTurtle } from "@mappingthelaw/rdf";
      import { cpsvServicesToGraph } from "@mappingthelaw/cpsv";
      const result = cpsvServicesToGraph([{
        id: "https://example.invalid/service/99007030000000",
        identifier: "99007030000000",
        name: "Einstiegsgeld zur Eingliederung in Arbeit",
        description: "Synthetische Leistungsbeschreibung für CPSV-AP 3.1.0.",
        competentAuthority: {
          id: "https://example.invalid/org/musterbehoerde",
          name: "Musterbehörde",
          spatial: { id: "https://example.invalid/atu/de" },
        },
        legalResources: [{ id: "https://example.invalid/norm/sgb2_16b" }],
      }]);
      if (result.skippedServices !== 0) throw new Error("Unexpected skipped service");
      process.stdout.write(toTurtle(result.graph));
    """
    return subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT, text=True)


def main() -> None:
    shapes = Graph().parse(SHAPES_PATH, format="turtle")
    ttl = run_cpsv_turtle()
    data = Graph().parse(data=ttl, format="turtle")

    conforms, _, report = validate(data, shacl_graph=shapes)
    assert conforms, f"Expected CPSV-AP 3.1.0 conformance, got:\n{report}"

    # Deliberate breaks: each must be rejected by the official CPSV-AP 3.1.0 SHACL shapes.
    breaks = [
        ("missing competentAuthority", lambda g: g.remove((None, M8G.hasCompetentAuthority, None))),
        ("missing dct:description", lambda g: g.remove((None, DCT.description, None))),
        ("missing authority dct:spatial", lambda g: g.remove((None, DCT.spatial, None))),
        (
            "untagged dct:title (not rdf:langString)",
            lambda g: g.set((next(g.subjects(RDF.type, CPSV.PublicService)), DCT.title, Literal("Ohne Sprache"))),
        ),
    ]
    for label, mutate in breaks:
        broken = Graph()
        for t in data:
            broken.add(t)
        mutate(broken)
        ok, _, _ = validate(broken, shacl_graph=shapes)
        assert not ok, f"Official CPSV-AP 3.1.0 SHACL did not reject: {label}"

    print(
        f"pySHACL: CPSV-AP 3.1.0 official shapes accepted @mappingthelaw/cpsv output "
        f"({len(data)} triples) and rejected all {len(breaks)} deliberate mistakes."
    )


if __name__ == "__main__":
    main()
