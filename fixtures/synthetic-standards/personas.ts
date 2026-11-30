// SPDX-License-Identifier: Apache-2.0
import type { ExpertProfile } from "@mappingthelaw/core";

/** Reusable fictional profiles. verified simulates eligibility in the vote engine. */
export const syntheticPersonas = {
  advice: { id: "exp-demo-beratung", role: "sozialberatung", verified: true, label: "Persona Beratung" },
  law: { id: "exp-demo-anwaltschaft", role: "anwaltschaft", verified: true, label: "Persona Anwaltschaft" },
  research: { id: "exp-demo-forschung", role: "wissenschaft", verified: true, label: "Persona Forschung" },
  administration: { id: "exp-demo-verwaltung", role: "verwaltung", verified: true, label: "Persona Verwaltung" },
  guest: { id: "exp-demo-gast", role: "sozialberatung", verified: false, label: "Persona Gast" },
} as const satisfies Record<string, ExpertProfile & { label: string }>;

export const syntheticExperts = Object.fromEntries(
  Object.values(syntheticPersonas).map(persona => [persona.id, persona]),
);
