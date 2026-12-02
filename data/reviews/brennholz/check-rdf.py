# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyshacl==0.40.2", "rdflib==7.6.0"]
# ///
"""Run independent SHACL and retrieval checks on both local draft exports."""
from pathlib import Path
import subprocess

from pyshacl import validate
from rdflib import Graph, Literal, Namespace, URIRef
from rdflib.compare import isomorphic
from rdflib.namespace import RDF, SKOS

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MTL = Namespace("https://mappingthelaw.org/ns#")
ID = Namespace("https://mappingthelaw.org/id/")


def load(export_format, parser_format):
    data = subprocess.check_output(
        ["node", "scripts/brennholz-review.ts", "--format", export_format], cwd=ROOT, text=True
    )
    return Graph().parse(data=data, format=parser_format)


graph = load("jsonld", "json-ld")
assert isomorphic(graph, load("turtle", "turtle")), "Turtle differs from JSON-LD"
ok, _, report = validate(graph, shacl_graph=Graph().parse(ROOT / "schemas/shacl/release.shapes.ttl"))
assert ok, report

query = """
PREFIX mtl: <https://mappingthelaw.org/ns#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
SELECT ?concept ?norm ?fachstatus WHERE {
  ?concept skos:prefLabel ?label .
  FILTER CONTAINS(LCASE(STR(?label)), "brennholz")
  ?statement a rdf:Statement ; rdf:subject ?concept ; rdf:predicate mtl:governed_by ;
    rdf:object ?norm ; mtl:expertStatus ?fachstatus .
}
"""
anchors = {(s, o, status) for s, o, status in graph.query(query)}
fuel = ID["concept/CONCEPT_SGB2_KD_ONETIME_HEATING"]
assert anchors == {
    (fuel, ID["norm/sgb2_22_1"], Literal("offen")),
    (fuel, ID["norm/sgb2_22_1s1"], Literal("offen")),
}, anchors
assert (fuel, MTL.governed_by, None) not in graph, "Unqualified edge"
assert (fuel, SKOS.prefLabel, None) in graph
assert all(graph.value(statement, MTL.expertStatus) == Literal("offen")
           for statement in graph.subjects(RDF.type, RDF.Statement))

# A missing expert status must fail the same independent shapes.
edge = next(graph.subjects(RDF.subject, URIRef(fuel)))
graph.remove((edge, MTL.expertStatus, None))
assert not validate(graph, shacl_graph=Graph().parse(ROOT / "schemas/shacl/release.shapes.ttl"))[0]
print("JSON-LD and Turtle match. SHACL passed and rejected the missing-status case. SPARQL found both § 22 anchors.")
