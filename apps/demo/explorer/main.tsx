// The explorer as the second page of the site, with the ways back to the demo.
import { applyLanguage } from "@mappingthelaw/explorer/language";
import { App, type AppHrefs } from "@mappingthelaw/explorer";
import { render } from "preact";

const DEMO = "../";

async function loadApp(): Promise<AppHrefs> {
  const [{ listLinks }, { sample }] = await Promise.all([import("@mappingthelaw/graph-links"), import("../src/sample/index.js")]);
  const links = listLinks(sample);
  const address = (hash: string | null) => (hash === null ? null : `${DEMO}${hash}`);
  return { relation: (id) => address(links.relation(id)), norm: (key) => address(links.norm(key)) };
}

applyLanguage({ title: "Mapping the Law · Explorer", description: "Mapping the Law: open, sourced legal knowledge on German social law, to be reviewed jointly by experts. Explorer." });
const root = document.getElementById("app");
if (root) render(<App demoUrl={DEMO} referenceUrl={`${DEMO}reference/`} loadApp={loadApp} />, root);
