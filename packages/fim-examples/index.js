// SPDX-License-Identifier: Apache-2.0
// The three published FIM examples, and nothing else: all other FIM data stays
// out of the applications until its rights are clear (decision E25). Plain
// JavaScript without a build: the applications' bundler resolves the JSON file.
import fimLinks from "../../data/links/fim-beispiele.json";

export const fimExamples = fimLinks;

/** Example services that name a norm of the release; an empty list says nothing about other services. */
export const fimExamplesForNorm = (normKey) => fimLinks.links.filter((link) => link.norms.some((norm) => norm.normKey === normKey));
