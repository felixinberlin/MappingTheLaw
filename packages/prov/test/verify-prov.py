# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["rdflib==7.6.0"]
# ///
"""Verify @mappingthelaw/prov Turtle output independently with RDFLib 7.6.0."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from urllib.parse import quote

import rdflib
from rdflib import Graph, Literal, Namespace, RDF, URIRef, XSD
from rdflib.namespace import PROV

ROOT = Path(__file__).resolve().parents[3]
MTL = Namespace("https://mappingthelaw.org/ns#")
HEX_A = "a" * 64
HEX_B = "b" * 64
HEX_C = "c" * 64
HEX_D = "d" * 64
HEX_E = "e" * 64
HEX_F = "f" * 64


def entity(*segments: str) -> URIRef:
    return URIRef("https://mappingthelaw.org/id/" + "/".join(quote(seg, safe="") for seg in segments))


def assert_synthetic_graph(graph: Graph, votes: list[dict], drift_id: str, rev_id: str) -> None:
    for v in votes:
        vote_node = entity("vote", v["id"])
        expert_node = entity("expert", v["expertId"])
        rel_node = entity("relation", v["relationId"], v["relationDigest"])
        cit = v["citation"]
        cit_node = entity("citation", cit["quellenstand"], sha256(cit["fundstelle"].encode("utf-8")).hexdigest())
        assert (vote_node, RDF.type, PROV.Entity) in graph, f"Missing Entity type on {v['id']}"
        assert (expert_node, RDF.type, PROV.Agent) in graph, f"Missing Agent type on {v['expertId']}"
        assert (vote_node, PROV.wasAttributedTo, expert_node) in graph, f"Missing attribution on {v['id']}"
        assert set(graph.objects(vote_node, PROV.wasDerivedFrom)) == {rel_node, cit_node}
        assert (vote_node, MTL.choice, Literal(v["choice"])) in graph, f"Unexpected choice on {v['id']}"
        assert (vote_node, MTL.sequence, Literal(v["sequence"])) in graph
        assert graph.value(vote_node, PROV.generatedAtTime).datatype == XSD.dateTime
        assert (cit_node, MTL.sourceCheckedOn, Literal(cit["quellenstand"], datatype=XSD.date)) in graph
        assert (cit_node, MTL.normKey, Literal(cit["normKey"])) in graph

    drift_node = entity("ledger-record", drift_id)
    rev_node = entity("ledger-record", rev_id)
    assert (drift_node, MTL.recordKind, Literal("drift_observation")) in graph
    assert (rev_node, MTL.recordKind, Literal("revocation")) in graph
    assert (rev_node, MTL.revokes, drift_node) in graph


def main() -> None:
    # 1. Release 0.1.0 has 0 expert votes: verify RDFLib parses 0 triples cleanly.
    rel_ttl = subprocess.check_output(
        ["node", "scripts/export-prov.mjs", "data/releases/0.1.0"],
        cwd=ROOT,
        text=True,
    )
    rel_graph = Graph().parse(data=rel_ttl, format="turtle")
    assert len(rel_graph) == 0, f"Expected 0 triples for Release 0.1.0, got {len(rel_graph)}"

    # 2. Synthetic dispute + outdated source + ledger revocation rendered via @mappingthelaw/prov.
    votes = [
        {
            "id": "vote-dispute-1",
            "relationId": f"rel:sha256:{HEX_A}",
            "relationDigest": f"sha256:{HEX_B}",
            "expertId": "exp-sozial",
            "choice": "zustimmen",
            "sequence": 1,
            "citation": {"fundstelle": "§ 66 Abs. 1 SGB I (Übung)", "quellenstand": "2026-10-01", "normKey": "sgb1_66"},
        },
        {
            "id": "vote-dispute-2",
            "relationId": f"rel:sha256:{HEX_A}",
            "relationDigest": f"sha256:{HEX_B}",
            "expertId": "exp-anwalt",
            "choice": "ablehnen",
            "sequence": 2,
            "citation": {"fundstelle": "§ 66 Abs. 3 SGB I (Übung)", "quellenstand": "2026-11-23", "normKey": "sgb1_66"},
        },
    ]
    ledger = [
        {
            "format": "trust-record-v1",
            "id": HEX_C,
            "kind": "drift_observation",
            "recordedAt": "2026-11-24",
            "actor": {"role": "automation", "ref": "drift-check"},
            "sourceId": "sgb1_66",
            "recordedDigest": HEX_D,
            "observedTextDigest": HEX_E,
        },
        {
            "format": "trust-record-v1",
            "id": HEX_F,
            "kind": "revocation",
            "recordedAt": "2026-11-25",
            "actor": {"role": "maintainer", "ref": "curator-1"},
            "target": HEX_C,
        },
    ]
    script = """
      import { renderProvenance } from "@mappingthelaw/prov";
      const data = JSON.parse(process.argv[1]);
      const origins = new Map([
        ["vote-dispute-1", { synthetic: true, time: "2026-11-29T10:00:01.000Z" }],
        ["vote-dispute-2", { commit: "1".repeat(40), time: "2026-11-29T10:00:02.000Z" }],
      ]);
      process.stdout.write(renderProvenance(data.votes, data.ledger, origins));
    """
    syn_ttl = subprocess.check_output(
        ["node", "--input-type=module", "-e", script, json.dumps({"votes": votes, "ledger": ledger})],
        cwd=ROOT,
        text=True,
    )
    assert "(Übung)" not in syn_ttl, "Raw citation string leaked into PROV-O Turtle!"
    syn_graph = Graph().parse(data=syn_ttl, format="turtle")
    assert_synthetic_graph(syn_graph, votes, HEX_C, HEX_F)

    # 3. Deliberate breaks: drop prov:wasAttributedTo and tamper mtl:choice -> must fail checks.
    broken_attr = Graph()
    for t in syn_graph:
        if t[1] != PROV.wasAttributedTo:
            broken_attr.add(t)
    try:
        assert_synthetic_graph(broken_attr, votes, HEX_C, HEX_F)
        raise AssertionError("Expected missing attribution to fail!")
    except AssertionError as err:
        assert "Missing attribution" in str(err)

    broken_choice = Graph()
    for t in syn_graph:
        broken_choice.add(t)
    broken_choice.set((entity("vote", "vote-dispute-2"), MTL.choice, Literal("zustimmen")))
    try:
        assert_synthetic_graph(broken_choice, votes, HEX_C, HEX_F)
        raise AssertionError("Expected tampered choice to fail!")
    except AssertionError as err:
        assert "Unexpected choice" in str(err)

    print(
        f"RDFLib {rdflib.__version__}: Release 0.1.0 PROV-O export has 0 triples (0 votes); "
        f"synthetic dispute + outdated-source + revocation graph ({len(syn_graph)} triples) verified and deliberate breaks caught."
    )


if __name__ == "__main__":
    main()
