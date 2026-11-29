// The explorer as the second page of the site, with the way back to the demo.
import { App } from "@mappingthelaw/explorer";
import { render } from "preact";

const root = document.getElementById("app");
if (root) render(<App demoUrl="../" />, root);
