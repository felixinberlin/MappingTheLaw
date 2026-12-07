import { applyLanguage } from "@mappingthelaw/explorer/language";
import { render } from "preact";
import { App } from "./App.js";

applyLanguage({ title: "Mapping the Law · Demo", description: "Mapping the Law: open, sourced legal knowledge on German social law, reviewed jointly by experts. Demo." });
const root = document.getElementById("app");
if (root) render(<App />, root);
