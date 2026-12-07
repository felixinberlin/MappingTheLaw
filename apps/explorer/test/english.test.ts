// The English words of the site (decision E21, revised 07.12.2026): complete, and
// with the same placeholders as the German, so no number or name gets lost.
import { germanGraphLoaderText } from "@mappingthelaw/graph-loader";
import { GRAPH_TEXT_KEYS } from "@mappingthelaw/graph-viewer";
import { germanPackageText, PREDICATES } from "@mappingthelaw/package-text";
import { germanRelationDetailsText } from "@mappingthelaw/relation-details";
import { germanVoteFormText } from "@mappingthelaw/vote-form";
import { describe, expect, it } from "vitest";
import {
  GRAPH_LOADER_TEXT_EN, GRAPH_TEXT_EN_KEYS, PACKAGE_TEXT_EN, PREDICATE_WORDS_EN, RELATION_DETAILS_TEXT_EN, VOTE_FORM_TEXT_EN,
} from "../src/language.js";

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

function samePlaceholders(german: Readonly<Record<string, unknown>>, english: Readonly<Record<string, unknown>>) {
  expect(Object.keys(english).sort()).toEqual(Object.keys(german).sort());
  for (const [key, value] of Object.entries(german)) {
    if (typeof value !== "string") continue;
    const own = english[key];
    expect(typeof own, key).toBe("string");
    expect(placeholders(own as string), key).toEqual(placeholders(value));
  }
}

describe("English words", () => {
  it("cover every text of the graph viewer", () => {
    expect(GRAPH_TEXT_KEYS.filter((key) => !GRAPH_TEXT_EN_KEYS.includes(key))).toEqual([]);
  });

  it("cover every relation type, with {s} and {o} in each sentence", () => {
    expect(Object.keys(PREDICATE_WORDS_EN).sort()).toEqual(Object.keys(PREDICATES).sort());
    for (const [p, words] of Object.entries(PREDICATE_WORDS_EN)) expect(placeholders(words.sentence), p).toEqual(["o", "s"]);
  });

  it("keep the placeholders of each package's German table", () => {
    samePlaceholders(germanPackageText, PACKAGE_TEXT_EN);
    samePlaceholders(germanRelationDetailsText, RELATION_DETAILS_TEXT_EN);
    samePlaceholders(germanGraphLoaderText, GRAPH_LOADER_TEXT_EN);
    samePlaceholders(germanVoteFormText, VOTE_FORM_TEXT_EN);
    samePlaceholders(germanVoteFormText.problems, VOTE_FORM_TEXT_EN.problems);
  });
});
