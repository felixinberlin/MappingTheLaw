# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyshacl==0.40.2", "rdflib==7.6.0"]
# ///
"""Verify dcatCatalog output against pinned official DCAT-AP 3.0.0 SHACL shapes and Release 0.1.0 checksums."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess

from pyshacl import validate
from rdflib import Graph, Literal, Namespace, RDF, SKOS, URIRef
from rdflib.namespace import DCAT, DCTERMS

ROOT = Path(__file__).resolve().parents[3]
RELEASE = ROOT / "data/releases/0.1.0"
SHAPES_PATH = ROOT / "schemas/shacl/external/dcat-ap-3.0.0.shacl.ttl"
DCATDE = Namespace("http://dcat-ap.de/def/dcatde/")
SPDX = Namespace("http://spdx.org/rdf/terms#")


def build_dcat_jsonld() -> dict:
    manifest = json.loads((RELEASE / "manifest.json").read_text(encoding="utf-8"))
    files = []
    for name, title in (
        ("concepts.json", "Begriffe (JSON)"),
        ("norms.json", "Normen (JSON)"),
        ("relations.json", "Verbindungen (JSON)"),
    ):
        raw = (RELEASE / name).read_bytes()
        digest = sha256(raw).hexdigest()
        assert manifest["files"][name] == f"sha256:{digest}", name
        files.append({
            "name": name,
            "title": title,
            "mediaType": "application/json",
            "bytes": len(raw),
            "sha256": digest,
        })

    payload = {
        "release": "0.1.0",
        "knownAt": manifest["knownAt"],
        "issued": "2026-11-29",
        "description": "Offener Wissensgraph zum Sozialrecht (Release 0.1.0, CC BY 4.0).",
        "filesUrl": "https://example.invalid/data-v0.1.0/",
        "homepage": "https://example.invalid/",
        "contactUrl": "https://example.invalid/#kontakt",
        "files": files,
    }
    script = """
      import { dcatCatalog } from "@mappingthelaw/open-data";
      const input = JSON.parse(process.argv[1]);
      process.stdout.write(JSON.stringify(dcatCatalog(input)));
    """
    out = subprocess.check_output(
        ["node", "--input-type=module", "-e", script, json.dumps(payload)],
        cwd=ROOT,
        text=True,
    )
    return json.loads(out)


def main() -> None:
    shapes = Graph().parse(SHAPES_PATH, format="turtle")
    doc = build_dcat_jsonld()
    data = Graph().parse(data=json.dumps(doc), format="json-ld")

    conforms, _, report = validate(data, shacl_graph=shapes)
    assert conforms, f"Expected DCAT-AP 3.0.0 conformance, got:\n{report}"

    # DCAT-AP.de 3.0 checks: CC-BY 4.0 URI, attribution text present, no contributorID, real checksums.
    assert not list(data.triples((None, DCATDE.contributorID, None)))
    dists = list(data.subjects(RDF.type, DCAT.Distribution))
    assert len(dists) == 3
    for dist in dists:
        assert data.value(dist, DCTERMS.license) == URIRef("http://dcat-ap.de/def/licenses/cc-by/4.0")
        assert data.value(dist, DCATDE.licenseAttributionByText) == Literal("Mapping the Law", lang="de")
        checksum = data.value(dist, SPDX.checksum)
        assert checksum is not None and data.value(checksum, SPDX.checksumValue) is not None

    # Deliberate breaks: each must be rejected by the official DCAT-AP 3.0.0 SHACL shapes.
    breaks = [
        ("missing dcterms:title on Dataset", lambda g: g.remove((next(g.subjects(RDF.type, DCAT.Dataset)), DCTERMS.title, None))),
        ("missing dcat:accessURL on Distribution", lambda g: g.remove((next(g.subjects(RDF.type, DCAT.Distribution)), DCAT.accessURL, None))),
        (
            "missing skos:prefLabel on theme Concept",
            lambda g: g.remove((URIRef("http://publications.europa.eu/resource/authority/data-theme/JUST"), SKOS.prefLabel, None)),
        ),
    ]
    for label, mutate in breaks:
        broken = Graph()
        for t in data:
            broken.add(t)
        mutate(broken)
        ok, _, _ = validate(broken, shacl_graph=shapes)
        assert not ok, f"Official DCAT-AP 3.0.0 SHACL did not reject: {label}"

    print(
        f"pySHACL: DCAT-AP 3.0.0 official shapes accepted dcatCatalog output for Release 0.1.0 "
        f"({len(data)} triples, 3 distributions with verified SHA-256) and rejected all {len(breaks)} deliberate mistakes."
    )


if __name__ == "__main__":
    main()
