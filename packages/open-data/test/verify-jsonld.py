# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["rdflib==7.6.0"]
# ///
"""Read the public graph release and discovery exports with an independent RDF parser."""
import json
import os
from pathlib import Path
import subprocess
import sys
from urllib.parse import quote

from rdflib import Graph, Literal, Namespace, RDF, RDFS, URIRef, XSD

ROOT = Path(__file__).resolve().parents[3]
RELEASE = ROOT / os.environ.get("MTL_RELEASE", "data/releases/0.1.0")
BASE = "https://mappingthelaw.org/"
MTL = Namespace(BASE + "ns#")
SCHEMA = Namespace("https://schema.org/")


def load(name):
    return json.loads((RELEASE / (name + ".json")).read_text())


def output(*options):
    return subprocess.check_output(
        ["node", "scripts/export-jsonld.mjs", str(RELEASE), *options],
        cwd=ROOT, text=True,
    )


def id_for(kind, identifier):
    encoded = quote(identifier, safe="!'()*")
    return URIRef(f"{BASE}id/{kind}/{encoded}")


def endpoint(value):
    return id_for(*value.split(":", 1))


def graph(data):
    return Graph().parse(data=data, format="json-ld")


relations = load("relations")
manifest = load("manifest")
expected_status = {row["relationId"]: row["status"] for row in load("expert-status")}
rdf = graph(output())
assert len(set(rdf.subjects(RDF.type, RDF.Statement))) == len(relations) == manifest["counts"]["relations"]
for relation in relations:
    node = id_for("relation", relation["id"])
    subject = endpoint(relation["s"])
    predicate = MTL[relation["p"]]
    obj = endpoint(relation["o"])
    assert (node, RDF.subject, subject) in rdf
    assert (node, RDF.predicate, predicate) in rdf
    assert (node, RDF.object, obj) in rdf
    assert (node, MTL.expertStatus, Literal(expected_status[relation["id"]])) in rdf
    assert (subject, predicate, obj) not in rdf
    found = set()
    for evidence in rdf.objects(node, MTL.evidence):
        found.add((str(rdf.value(evidence, RDFS.label)), rdf.value(evidence, MTL.sourceCheckedOn)))
    expected = {
        (entry["fundstelle"], Literal(entry["quellenstand"], datatype=XSD.date) if entry["quellenstand"] else None)
        for entry in relation["evidence"]
    }
    assert found == expected

release_url = "https://example.invalid/release"
discovery = graph(output("--release-url", release_url, "--download-url", "https://example.invalid/graph.jsonld"))
assert (URIRef(release_url), RDF.type, SCHEMA.Dataset) in discovery
assert len(set(discovery.subjects(RDF.type, SCHEMA.DefinedTerm))) == len(load("concepts"))
assert len(set(discovery.subjects(RDF.type, SCHEMA.Legislation))) == sum(
    bool(norm["url"] and norm["quellenstand"]) for norm in load("norms")
)
assert not set(discovery.subjects(RDF.type, SCHEMA.GovernmentService))
print(f"RDFLib verified release {manifest['release']}, all {len(relations)} qualified relations, and the discovery export.")

if len(sys.argv) == 2:
    archive = Graph().parse(sys.argv[1], format="json-ld")
    classes = set(discovery.objects(None, RDF.type))
    properties = set(discovery.predicates()) - {RDF.type}
    assert all((identifier, RDF.type, RDFS.Class) in archive for identifier in classes)
    assert all((identifier, RDF.type, RDF.Property) in archive for identifier in properties)
    print("Every discovery type and property occurs in the supplied Schema.org vocabulary.")
