# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyshacl==0.40.2", "rdflib==7.6.0"]
# ///
"""Run the SHACL rules with pySHACL, break every rule on purpose, and compare them with npm run validate."""
import json
import logging
import os
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
import tempfile

from pyshacl import validate
from rdflib import BNode, Graph, Literal, Namespace, RDF, RDFS, SH, SKOS, URIRef, XSD
from rdflib.namespace import DCTERMS, PROV

logging.getLogger("rdflib.term").setLevel(logging.CRITICAL)  # one mistake is an impossible date on purpose
ROOT = Path(__file__).resolve().parents[2]
RELEASE = ROOT / os.environ.get("MTL_RELEASE", "data/releases/0.1.0")
MTL = Namespace("https://mappingthelaw.org/ns#")
RULE = Namespace("https://mappingthelaw.org/shapes#")
ID = "https://mappingthelaw.org/id/"
DAY = XSD.date


def node(*args):
    return subprocess.check_output(["node", *args], cwd=ROOT, text=True)


def load(data, kind="turtle"):
    return Graph().parse(data=data, format=kind)


def broken_rules(data, shapes):
    """The names of all rules that report something."""
    conforms, report, _ = validate(data, shacl_graph=shapes, inference="none", allow_warnings=False)
    # Only the results themselves. Their details come from unnamed parts of a rule.
    names = {str(shape).removeprefix(str(RULE)) for result in report.objects(None, SH.result)
             for shape in report.objects(result, SH.sourceShape)}
    assert conforms == (not names)
    return names


# --- Small changes to a graph

def put(subject, predicate, *values):
    """Replace all values of a property. Without values, remove it."""
    def change(graph):
        target = subject(graph)  # find it before anything changes
        graph.remove((target, predicate, None))
        for value in values:
            graph.add((target, predicate, value))
    return change


def also(subject, predicate, value):
    return lambda graph: graph.add((subject(graph), predicate, value))


def steps(*changes):
    def change(graph):
        for single in changes:
            single(graph)
    return change


def rename(subject, new):
    def change(graph):
        old = subject(graph)
        for s, p, o in list(graph.triples((old, None, None))):
            graph.remove((s, p, o))
            graph.add((new, p, o))
    return change


def remove_type(kind):
    return lambda graph: graph.remove((None, RDF.type, kind))


def relation(name):
    return lambda graph: next(graph.subjects(RDF.predicate, MTL[name]))


def part(owner, predicate):
    return lambda graph: next(graph.objects(owner(graph), predicate))


def concept(name):
    return lambda graph: URIRef(f"{ID}concept/{name}")


def text(value):
    return Literal(value, lang="de")


release = lambda graph: next(graph.subjects(RDF.type, SKOS.ConceptScheme))
norm = lambda graph: next(graph.subjects(RDF.type, MTL.Norm))
vote = lambda graph: next(graph.subjects(MTL.choice, Literal("ablehnen")))
requires, governed, broader, related = map(relation, ("requires", "governed_by", "broader_than", "related_to"))
evidence, cited, result = part(requires, MTL.evidence), part(broader, MTL.evidence), part(requires, MTL.modelResult)
pancake, dough = concept("PFANNKUCHEN"), concept("TEIG")
unknown = URIRef(f"{ID}concept/UNBEKANNT")
elsewhere = URIRef("https://example.invalid/")

# --- Every rule with at least one mistake. Each one may break only its own rule,
#     unless the third entry names others that must also notice it.

RELEASE_MISTAKES = [
    ("one-release", "two releases", steps(*[also(lambda g: elsewhere, p, v) for p, v in (
        (RDF.type, SKOS.ConceptScheme), (DCTERMS.title, text("x")), (MTL.knownAt, Literal("2026-11-30", datatype=DAY)),
        (DCTERMS.license, URIRef("http://creativecommons.org/licenses/by/4.0/")))])),
    ("one-release", "no release", remove_type(SKOS.ConceptScheme), {"concept-scheme"}),
    ("has-concepts", "no concepts", remove_type(SKOS.Concept), {"relation-subject", "relation-direction"}),
    ("has-relations", "no relations", remove_type(RDF.Statement)),
    ("release-title", "no title", put(release, DCTERMS.title)),
    ("release-license", "no licence", put(release, DCTERMS.license)),
    ("release-license", "another licence", put(release, DCTERMS.license, elsewhere)),
    ("release-date", "not a date", put(release, MTL.knownAt, Literal("gestern"))),
    ("release-date", "an impossible date", put(release, MTL.knownAt, Literal("2026-02-30", datatype=DAY))),
    ("concept-scheme", "in no release", put(dough, SKOS.inScheme)),
    ("concept-notation", "no identifier", put(dough, SKOS.notation)),
    ("concept-label", "no label", put(dough, SKOS.prefLabel)),
    ("concept-label", "an empty label", put(dough, SKOS.prefLabel, text(" "))),
    ("concept-label", "a label without language", put(dough, SKOS.prefLabel, Literal("Teig"))),
    ("concept-label-language", "two preferred labels", also(dough, SKOS.prefLabel, text("Masse"))),
    ("concept-label-roles", "preferred and alternative", also(dough, SKOS.altLabel, text("Teig"))),
    ("concept-label-roles", "preferred and hidden", also(dough, SKOS.hiddenLabel, text("Teig"))),
    ("concept-other-label-roles", "alternative and hidden", steps(
        also(dough, SKOS.altLabel, text("Masse")), also(dough, SKOS.hiddenLabel, text("Masse")))),
    ("norm-label", "no citation", put(norm, RDFS.label)),
    ("norm-link", "a foreign link", put(norm, RDFS.seeAlso, elsewhere)),
    ("norm-date", "not a date", put(norm, MTL.sourceCheckedOn, Literal("2026"))),
    ("relation-subject", "no subject", put(related, RDF.subject)),
    ("relation-subject", "an unknown concept", put(related, RDF.subject, unknown)),
    ("relation-subject", "reversed: from a norm to a concept", steps(
        lambda g: g.set((governed(g), RDF.subject, norm(g))), lambda g: g.set((governed(g), RDF.object, pancake(g)))), {"relation-direction"}),
    ("relation-type", "no type", put(related, RDF.predicate)),
    ("relation-type", "an unknown type", put(related, RDF.predicate, MTL.tastes_better_than)),
    ("relation-one-object", "no object", put(related, RDF.object)),
    ("relation-one-object", "two objects", also(related, RDF.object, pancake(None))),
    ("relation-expert-status", "no status", put(related, MTL.expertStatus)),
    ("relation-expert-status", "an unknown status", put(related, MTL.expertStatus, Literal("lecker"))),
    ("relation-expert-status", "two statuses", also(related, MTL.expertStatus, Literal("strittig"))),
    ("relation-evidence-status", "no status", put(related, MTL.evidenceStatus)),
    ("relation-evidence-status", "an unknown status", put(related, MTL.evidenceStatus, Literal("vielleicht"))),
    ("relation-curated", "a text instead of true or false", put(related, MTL.curatedByProject, Literal("ja"))),
    ("relation-address", "an address not made from the content", rename(related, URIRef(f"{ID}relation/1"))),
    ("relation-address", "no address", rename(related, BNode())),
    ("relation-direction", "governed by a concept", put(governed, RDF.object, dough(None))),
    ("relation-direction", "a norm where a concept belongs", lambda g: g.set((related(g), RDF.object, norm(g)))),
    ("relation-direction", "an object that is not in the file", put(related, RDF.object, unknown)),
    ("relation-validity", "no mode", put(related, MTL.validityMode)),
    ("relation-validity", "an unknown mode", put(related, MTL.validityMode, Literal("immer"))),
    ("relation-validity", "bounded without an end", put(requires, MTL.validUntil)),
    ("relation-validity", "open-ended with an end", put(governed, MTL.validUntil, Literal("2026-12-31", datatype=DAY))),
    ("relation-validity", "no period but a date", put(broader, MTL.validFrom, Literal("2026-01-01", datatype=DAY))),
    ("relation-period", "ends before it starts", put(requires, MTL.validUntil, Literal("2025-01-01", datatype=DAY))),
    ("relation-checked-evidence", "checked without any evidence", put(related, MTL.evidenceStatus, Literal("geprueft"))),
    ("relation-checked-evidence", "checked because a model cited it", put(broader, MTL.evidenceStatus, Literal("geprueft"))),
    ("relation-evidence", "no kind", put(cited, MTL.kind)),
    ("relation-evidence", "an unknown kind", put(cited, MTL.kind, Literal("oma"))),
    ("relation-evidence", "no citation", put(evidence, RDFS.label)),
    ("relation-evidence", "a foreign link", put(evidence, RDFS.seeAlso, elsewhere)),
    ("relation-evidence", "not a date", put(evidence, MTL.sourceCheckedOn, Literal("neulich"))),
    ("relation-model-result", "more answers than models", put(result, MTL.answered, Literal(4))),
    ("relation-model-result", "a negative number", put(result, MTL.reject, Literal(-1))),
    ("relation-model-result", "no warning that it is no expert review", put(result, RDFS.comment)),
    ("relation-model-result", "a single model's answer", also(result, MTL.answerOfOneModel, Literal("ja"))),
    ("relation-closed", "a model score on the relation", also(related, MTL.score, Literal("0.99", datatype=XSD.decimal))),
    ("no-plain-facts", "a plain relation", also(pancake, MTL.requires, dough(None))),
    ("no-plain-facts", "a plain SKOS relation", also(pancake, SKOS.exactMatch, dough(None))),
    ("no-plain-facts", "a plain relation from something else", also(lambda g: elsewhere, SKOS.broader, dough(None))),
]

real_commit = steps(put(vote, MTL.synthetic), put(vote, MTL.timeSource, Literal("git-committer")), put(vote, MTL.gitCommit, Literal("a" * 40)))


def drop_source(is_citation):
    def change(graph):
        subject = vote(graph)
        for source in list(graph.objects(subject, PROV.wasDerivedFrom)):
            if ((source, MTL.sourceCheckedOn, None) in graph) == is_citation:
                graph.remove((subject, PROV.wasDerivedFrom, source))
    return change


def objection(choice):
    return steps(drop_source(True), lambda graph: graph.set((vote(graph), MTL.choice, Literal(choice))))


VOTE_MISTAKES = [
    ("vote-choice", "an unknown choice", lambda g: g.set((vote(g), MTL.choice, Literal("vielleicht")))),
    ("vote-expert", "nobody", put(vote, PROV.wasAttributedTo)),
    ("vote-expert", "a name", put(vote, PROV.wasAttributedTo, Literal("Max Mustermann"))),
    ("vote-sequence", "no position", put(vote, MTL.sequence)),
    ("vote-sequence", "position 0", put(vote, MTL.sequence, Literal(0))),
    ("vote-time", "a day instead of a time", put(vote, PROV.generatedAtTime, Literal("2026-11-29", datatype=DAY))),
    ("vote-relation", "no relation", drop_source(False)),
    *[("vote-objection-citation", f"{choice} without a citation", objection(choice)) for choice in ("ablehnen", "alternative", "eingrenzen")],
    ("vote-time-source", "synthetic, but not marked", put(vote, MTL.synthetic)),
    ("vote-time-source", "synthetic with a commit", put(vote, MTL.gitCommit, Literal("a" * 40))),
    ("vote-time-source", "real without a commit", steps(real_commit, put(vote, MTL.gitCommit))),
]


def check_rules(name, shapes, good, mistakes):
    rules = {str(rule).removeprefix(str(RULE)) for rule in shapes.subjects(SH.message, None)}
    assert broken_rules(good, shapes) == set(), name
    for rule, mistake, change, *others in mistakes:
        graph = Graph()
        for triple in good:
            graph.add(triple)
        before = set(graph)
        change(graph)
        assert set(graph) != before, f"{rule}: the mistake '{mistake}' changed nothing"
        found = broken_rules(graph, shapes)
        assert found == {rule} | (others[0] if others else set()), f"{rule}, {mistake}: {sorted(found)}"
    tested = {mistake[0] for mistake in mistakes}
    assert tested == rules, f"rules without a mistake: {sorted(rules - tested)}, unknown: {sorted(tested - rules)}"
    print(f"pySHACL: {name}: {len(mistakes)} mistakes found, each by the right rule, and all {len(rules)} rules tested.")


release_shapes = Graph().parse(Path(__file__).with_name("release.shapes.ttl"))
vote_shapes = Graph().parse(Path(__file__).with_name("votes.shapes.ttl"))
for shapes in (release_shapes, vote_shapes):
    assert validate(Graph(), shacl_graph=shapes, meta_shacl=True, inference="none") is not None  # the rules are valid SHACL
    assert not set(shapes.subjects(SH.sparql, None))  # SHACL Core only

check_rules("release", release_shapes, load(node("fixtures/shacl/release.ts")), RELEASE_MISTAKES)
votes = load(node("--input-type=module", "-e", 'import { standardsExports } from "./fixtures/synthetic-standards/exports.ts"; process.stdout.write(standardsExports().provenance)'))
check_rules("votes", vote_shapes, votes, VOTE_MISTAKES)

# Votes that are fine although they look different.
for change in (real_commit, steps(drop_source(True), lambda graph: graph.set((vote(graph), MTL.choice, Literal("enthalten"))))):
    graph = Graph()
    for triple in votes:
        graph.add(triple)
    change(graph)
    assert broken_rules(graph, vote_shapes) == set()

# The limit of every form check: a statement can be wrong, but well formed. "Pancake is
# the broader term for baked goods" is the wrong way round, and the rules accept it.
graph = load(node("fixtures/shacl/release.ts"))
wrong = broader(graph)
graph.set((wrong, RDF.subject, pancake(graph)))
graph.set((wrong, RDF.object, concept("BACKWARE")(graph)))
assert broken_rules(graph, release_shapes) == set()

# An empty or foreign file must not pass just because there is nothing to check.
nothing = {"one-release", "has-concepts", "has-relations"}
assert broken_rules(Graph(), release_shapes) == nothing
assert broken_rules(load("<https://example.invalid/a> <https://example.invalid/b> 1 ."), release_shapes) == nothing

# The selected release, in two formats, and its votes.
manifest = json.loads((RELEASE / "manifest.json").read_text())
count = manifest["counts"]["relations"]
for data, kind in ((node("scripts/export-rdf.mjs", str(RELEASE)), "turtle"), (node("scripts/export-jsonld.mjs", str(RELEASE)), "json-ld")):
    graph = load(data, kind)
    assert len(set(graph.subjects(RDF.type, RDF.Statement))) == count
    assert broken_rules(graph, release_shapes) == set()
assert broken_rules(load(node("scripts/export-prov.mjs", str(RELEASE))), vote_shapes) == set()
print(f"pySHACL: release {manifest['release']} passes as Turtle and JSON-LD, with all {count} relations. An empty file does not.")


# --- npm run validate must refuse the same mistakes in the JSON files.

def tampered(file, change, export=False):
    """Exit code of npm run validate, or of the RDF export, for a changed copy of the release."""
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        shutil.copytree(ROOT / "schemas", root / "schemas")
        target = root / "data/releases/0.1.0"
        shutil.copytree(ROOT / "data/releases/0.1.0", target)
        data = json.loads((target / file).read_text())
        change(data)
        (target / file).write_text(json.dumps(data))
        if file != "manifest.json":  # a correct checksum, so that only the mistake is left
            manifest = json.loads((target / "manifest.json").read_text())
            manifest["files"][file] = "sha256:" + sha256((target / file).read_bytes()).hexdigest()
            (target / "manifest.json").write_text(json.dumps(manifest))
        command = ["scripts/export-rdf.mjs", str(target)] if export else ["scripts/validate.mjs", "--root", str(root)]
        run = subprocess.run(["node", *command], cwd=ROOT, text=True, capture_output=True)
        assert "checksum differs" not in run.stdout and "Digest mismatch" not in run.stderr
        return run.returncode


def first(mode=None, with_evidence=False):
    return lambda data: next(r for r in data if (mode is None or r["applicability"]["mode"] == mode) and (not with_evidence or r["evidence"]))


SHARED = [
    ("release-license", "another licence", "manifest.json", lambda d: d.update(license="MIT")),
    ("release-date", "not a date", "manifest.json", lambda d: d.update(knownAt="gestern")),
    ("concept-label", "an empty label", "concepts.json", lambda d: d[0].update(label=" ")),
    ("relation-direction", "an object that is not in the file", "relations.json", lambda d: d[0].update(o="concept:UNBEKANNT")),
    ("relation-expert-status", "no status", "expert-status.json", lambda d: d.pop()),
    ("relation-evidence-status", "an unknown status", "relations.json", lambda d: d[0].update(evidenceStatus="vielleicht")),
    ("relation-validity", "bounded without an end", "relations.json", lambda d: first("bounded")(d)["applicability"].pop("until")),
    ("relation-evidence", "an unknown kind", "relations.json", lambda d: first(with_evidence=True)(d)["evidence"][0].update(kind="oma")),
    ("relation-evidence", "a foreign link", "relations.json", lambda d: first(with_evidence=True)(d)["evidence"][0].update(url="https://example.invalid/")),
]
assert tampered("concepts.json", lambda data: None) == 0
shacl = {(rule, mistake) for rule, mistake, *_ in RELEASE_MISTAKES}
for rule, mistake, file, change in SHARED:
    assert (rule, mistake) in shacl, f"not tested with SHACL: {rule}, {mistake}"
    assert tampered(file, change) == 1, f"npm run validate accepts: {rule}, {mistake}"

# The exchange schema allows any https link for a norm. The RDF export accepts only
# gesetze-im-internet.de, and so does the rule for its output.
foreign = ("norms.json", lambda data: data[0].update(url="https://example.invalid/"))
assert ("norm-link", "a foreign link") in shacl
assert tampered(*foreign) == 0 and tampered(*foreign, export=True) == 1
assert tampered("concepts.json", lambda data: None, export=True) == 0
print(f"npm run validate refuses the same {len(SHARED)} shared mistakes.")
