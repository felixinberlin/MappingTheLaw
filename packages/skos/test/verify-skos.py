# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["rdflib==7.6.0"]
# ///
"""Read the pancake example with RDFLib and check the SKOS label rules S13 and S14 without our code."""
from collections import Counter
from pathlib import Path
import subprocess

from rdflib import Graph, Literal, RDF, SKOS, URIRef

ROOT = Path(__file__).resolve().parents[3]
BASE = "https://example.invalid/pfannkuchen/"
ROLES = (SKOS.prefLabel, SKOS.altLabel, SKOS.hiddenLabel)


def run(*options):
    result = subprocess.run(["node", "fixtures/pfannkuchen/run.ts", *options], cwd=ROOT, text=True, capture_output=True, check=True)
    return result.stdout, result.stderr


def problems(graph):
    found = set()
    for subject in set(graph.subjects()):
        labels = {role: set(graph.objects(subject, role)) for role in ROLES}
        if any(labels[a] & labels[b] for a in ROLES for b in ROLES if a != b):
            found.add("S13")
        if any(count > 1 for count in Counter(label.language for label in labels[SKOS.prefLabel]).values()):
            found.add("S14")
    return found


turtle_text, warnings = run()
graph = Graph().parse(data=turtle_text, format="turtle")
ntriples = Graph().parse(data=run("ntriples")[0], format="nt")
assert set(graph) == set(ntriples)
assert warnings.strip() == "warning: shared_preferred_label (concepts 0, 1)"
flat, round_one = URIRef(BASE + "flach"), URIRef(BASE + "rund")
assert set(graph.subjects(RDF.type, SKOS.Concept)) == {flat, round_one}
assert set(graph.subjects(SKOS.prefLabel, Literal("Pfannkuchen", lang="de"))) == {flat, round_one}
assert set(graph.subjects(SKOS.prefLabel, Literal("Krapfen", lang="de-AT"))) == {round_one}
assert not {SKOS.broader, SKOS.narrower, SKOS.related, SKOS.exactMatch, SKOS.closeMatch} & set(graph.predicates())
assert problems(graph) == set()

# The check itself must notice both mistakes.
for triple, rule in (((flat, SKOS.hiddenLabel, Literal("Eierkuchen", lang="de")), "S13"),
                     ((flat, SKOS.prefLabel, Literal("Flädle", lang="de")), "S14")):
    changed = Graph()
    for entry in graph:
        changed.add(entry)
    changed.add(triple)
    assert problems(changed) == {rule}
print(f"RDFLib: {len(graph)} triples in both formats, two separate pancakes, and no conflict with S13 or S14.")
