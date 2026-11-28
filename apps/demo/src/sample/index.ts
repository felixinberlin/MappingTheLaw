import raw from "./mitwirkung.json" with { type: "json" };
import { validateSample } from "./validate.js";

/** The review package "Mitwirkung 1", checked once when the module loads. */
export const sample = validateSample(raw);
