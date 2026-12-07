import { applyLanguage } from "./language.js";
import { render } from "preact";
import { App } from "./App.js";

applyLanguage({ title: "Mapping the Law · Explorer", description: "Mapping the Law: open, sourced legal knowledge on German social law, to be reviewed jointly by experts. Explorer." });
const root = document.getElementById("app");
if (root) render(<App />, root);
