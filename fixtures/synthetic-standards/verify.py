# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["rdflib==7.6.0", "sssom==0.4.19"]
# ///
"""Verify the demo exports with RDFLib and sssom-py independently of the TS parsers."""
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import subprocess
from urllib.parse import quote

from rdflib import Graph, Literal, Namespace, RDF, URIRef, XSD
from rdflib.namespace import PROV
from sssom.parsers import parse_sssom_table
from sssom.validators import validate

ROOT = Path(__file__).resolve().parents[2]
payload = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", """
        import { standardsExports } from "./fixtures/synthetic-standards/exports.ts";
        import { assessScenario, scenarios } from "./fixtures/synthetic-standards/fixture.ts";
        console.log(JSON.stringify({
          ...standardsExports(),
          votes: scenarios[3].votes,
          currentDigest: assessScenario(scenarios[3]).relationDigest,
        }));
    """],
    cwd=ROOT,
))
mtl = Namespace("https://mappingthelaw.org/vocab/")
graph = Graph().parse(data=payload["provenance"], format="turtle")
simulated = Literal(True)
assert len(set(graph.subjects(mtl.synthetic, simulated))) == len(payload["votes"])


def entity(*parts):
    return URIRef("https://mappingthelaw.org/id/" + "/".join(quote(part, safe="") for part in parts))


for entry in payload["votes"]:
    vote = entry["vote"]
    citation = vote["citation"]
    node = entity("vote", vote["id"])
    agent = entity("expert", vote["expertId"])
    target = entity("relation", vote["relationId"], vote["relationDigest"])
    source = entity("citation", citation["quellenstand"], sha256(citation["fundstelle"].encode()).hexdigest())
    assert (node, PROV.wasAttributedTo, agent) in graph
    assert (agent, RDF.type, PROV.Agent) in graph
    assert set(graph.objects(node, PROV.wasDerivedFrom)) == {target, source}
    assert (source, mtl.sourceCheckedOn, Literal(citation["quellenstand"], datatype=XSD.date)) in graph
    assert (source, mtl.normKey, Literal(citation["normKey"])) in graph
    assert (node, mtl.choice, Literal(vote["choice"])) in graph
    assert (node, mtl.sequence, Literal(entry["order"])) in graph
    assert graph.value(node, PROV.generatedAtTime).datatype == XSD.dateTime
    assert graph.value(node, mtl.synthetic) == simulated
    assert graph.value(node, mtl.gitCommit) is None
    assert vote["relationDigest"] != payload["currentDigest"]

mapping_set = parse_sssom_table(StringIO(payload["mappingsTsv"]), sep="\t", propagate=False)
validate(mapping_set)
assert mapping_set.metadata["mapping_set_version"] == "0.1.0"
rows = {row.subject_id: row for row in mapping_set.df.itertuples()}
assert set(rows) == {"testa:unterlagen-einreichen", "testa:bescheid-pruefen"}
assert rows["testa:unterlagen-einreichen"].predicate_id == "skos:closeMatch"
assert rows["testa:unterlagen-einreichen"].other == "mtl_review_status=proposed"
exact = rows["testa:bescheid-pruefen"]
assert exact.predicate_id == "skos:exactMatch"
assert exact.reviewer_id == "demo:exp-demo-anwaltschaft"
assert exact.other == (
    "mtl_review_status=reviewed|mtl_reviewed_at=2026-11-29|"
    "mtl_reviewed_source=https://example.invalid/demo/review/bescheid"
)
print("RDFLib and sssom-py verified the synthetic PROV-O and SSSOM exports.")
