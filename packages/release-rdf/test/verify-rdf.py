# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["rdflib==7.6.0"]
# ///
"""Compare the JSON-LD, N-Triples and Turtle graphs with RDFLib and check the vocabulary."""
import json
from pathlib import Path
import subprocess

from rdflib import BNode, Graph, Literal, Namespace, OWL, RDF, RDFS, URIRef
from rdflib.compare import isomorphic

ROOT = Path(__file__).resolve().parents[3]
RELEASE = "data/releases/0.1.0"
MTL = Namespace("https://mappingthelaw.org/ns#")


def run(script, *options):
    return subprocess.check_output(["node", f"scripts/{script}", *options], cwd=ROOT, text=True)


def parse(data, kind):
    return Graph().parse(data=data, format=kind)


def parts(graph):
    """Split into triples without blank nodes and one small graph per owner of blank nodes.

    Every blank node must have exactly one owner with an IRI, and no blank
    nodes of its own. The whole graphs are then the same exactly when all
    parts are the same.
    """
    fixed, owned = set(), {}
    for subject, predicate, obj in graph:
        if isinstance(subject, BNode):
            assert not isinstance(obj, BNode)
            owners = list(graph.subjects(None, subject))
            assert len(owners) == 1 and isinstance(owners[0], URIRef)
            owned.setdefault(owners[0], Graph()).add((subject, predicate, obj))
        elif isinstance(obj, BNode):
            owned.setdefault(subject, Graph()).add((subject, predicate, obj))
        else:
            fixed.add((subject, predicate, obj))
    return fixed, owned


def same(first, second):
    (fixed_a, owned_a), (fixed_b, owned_b) = parts(first), parts(second)
    return fixed_a == fixed_b and owned_a.keys() == owned_b.keys() and all(
        isomorphic(owned_a[owner], owned_b[owner]) for owner in owned_a
    )


jsonld = parse(run("export-jsonld.mjs", RELEASE), "json-ld")
turtle = parse(run("export-rdf.mjs", RELEASE), "turtle")
ntriples = parse(run("export-rdf.mjs", RELEASE, "--format", "ntriples"), "nt")
assert len(jsonld) == len(turtle) == len(ntriples)
assert same(jsonld, turtle)
assert same(jsonld, ntriples)

# The comparison must notice one changed status, and one changed source date in a blank node.
for predicate, value in ((MTL.expertStatus, Literal("strittig")), (MTL.sourceCheckedOn, Literal("1999-01-01"))):
    changed = Graph()
    for triple in turtle:
        changed.add(triple)
    node = next(s for s in changed.subjects(predicate, None) if isinstance(s, BNode) == (predicate == MTL.sourceCheckedOn))
    changed.set((node, predicate, value))
    assert not same(jsonld, changed)

relations = json.loads((ROOT / RELEASE / "relations.json").read_text())
predicates = {MTL[relation["p"]] for relation in relations}
for graph in (turtle, ntriples):
    statements = set(graph.subjects(RDF.type, RDF.Statement))
    assert len(statements) == len(relations) == 668
    assert all(len(list(graph.objects(statement, MTL.expertStatus))) == 1 for statement in statements)
    assert not predicates & set(graph.predicates())

vocabulary = parse(run("export-rdf.mjs", "--vocabulary"), "turtle")
assert isomorphic(vocabulary, parse(run("export-rdf.mjs", "--vocabulary", "--format", "ntriples"), "nt"))
provenance = parse(subprocess.check_output(
    ["node", "--input-type=module", "-e",
     'import { standardsExports } from "./fixtures/synthetic-standards/exports.ts"; process.stdout.write(standardsExports().provenance);'],
    cwd=ROOT, text=True,
), "turtle")
used = {term for graph in (turtle, provenance) for triple in graph for term in triple if isinstance(term, URIRef) and term.startswith(str(MTL))}
for term in used:
    assert vocabulary.value(term, RDF.type) in {OWL.Class, OWL.ObjectProperty, OWL.DatatypeProperty}, term
    assert vocabulary.value(term, RDFS.label) and vocabulary.value(term, RDFS.comment), term
rules = {RDFS.domain, RDFS.range, RDFS.subClassOf, RDFS.subPropertyOf, OWL.disjointWith, OWL.equivalentClass, OWL.equivalentProperty, OWL.inverseOf, OWL.sameAs}
assert not rules & set(vocabulary.predicates())
print(f"RDFLib: the same {len(jsonld)} triples in JSON-LD, N-Triples and Turtle, all 668 relations with their status.")
print(f"RDFLib: all {len(used)} used mtl: terms are described, without rules for conclusions.")
