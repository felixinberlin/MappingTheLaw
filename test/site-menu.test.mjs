// SPDX-License-Identifier: Apache-2.0
// Acceptance tests for the site menu, written from a visitor's point of view.
// The site is the demo start page with its sections (hash routes), the graph
// explorer (explorer/) and the static reference application (reference/).
// Every page shows a menu that reaches every section: same sections, same
// order, same targets once resolved under a site base path, the current page
// marked with aria-current="page" where the page marks it.
//
// Offline: the reference page is read from the built site (apps/demo/dist);
// the demo and explorer menus are rendered by JavaScript, so their components
// are rendered to HTML here with the same props their entry files pass.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "apps/demo/dist");
const ORIGIN = "https://example.invalid";
const BASE = "/MappingTheLaw/";
const source = (path) => readFileSync(join(root, path), "utf8");

// ---- small HTML helpers (rendered output is well-formed) -------------------
const attrs = (tag) => Object.fromEntries(
  Array.from(tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g), ([, name, value]) => [name, value ?? ""]),
);
const decode = (text) => text.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
/** All <nav> elements of a document with their attributes and links. */
function navs(html) {
  return Array.from(html.matchAll(/<nav\b([^>]*)>([\s\S]*?)<\/nav>/g), ([, navAttrs, inner]) => ({
    attrs: attrs(navAttrs),
    links: Array.from(inner.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g), ([, a, text]) => {
      const at = attrs(a);
      return { href: decode(at.href ?? ""), current: at["aria-current"], text: text.replace(/<[^>]+>/g, "").trim() };
    }),
  }));
}
/** The site menu: the nav whose links point into the site (several entries). */
function siteMenu(html) {
  const menus = navs(html).filter((nav) => nav.links.length > 1);
  expect(menus, "exactly one site menu").toHaveLength(1);
  return menus[0];
}
/** Resolve a link from a page address to "path + hash", normalising index.html and the empty hash. */
function target(href, pageUrl) {
  const url = new URL(href, pageUrl);
  return url.pathname.replace(/index\.html$/, "") + (url.hash === "#" ? "" : url.hash);
}

// ---- what the site says about itself ----------------------------------------
// The demo's routes come from its own source (the Route type of App.tsx).
const appSource = source("apps/demo/src/App.tsx");
const demoRoutes = appSource.match(/export type Route\s*=\s*([^;]+);/)[1].match(/"([^"]+)"/g).map((s) => s.slice(1, -1));
// The other pages of the site are the folders of the build with their own index.html
// (release data pages under data/ are downloads, not sections; see the last describe).
const builtPages = readdirSync(dist).filter((name) =>
  statSync(join(dist, name)).isDirectory() && existsSync(join(dist, name, "index.html")));
// The explorer's entry file says which addresses it passes to its page frame.
const explorerEntry = source("apps/demo/explorer/main.tsx");
const DEMO = explorerEntry.match(/const DEMO = "([^"]*)"/)[1];
const referenceProp = explorerEntry.match(/referenceUrl=\{`\$\{DEMO\}([^`]*)`\}/)[1];
const explorerProps = { demoUrl: DEMO, referenceUrl: `${DEMO}${referenceProp}` };

const at = (path) => `${ORIGIN}${BASE}${path}`;

// ---- render each page -------------------------------------------------------
let routeFromHash;
const pages = {}; // name -> { url, html, current: expected marked target or null }

async function renderSite(language) {
  vi.resetModules();
  vi.stubGlobal("window", {
    location: { href: at(`?lang=${language}`), search: `?lang=${language}`, hash: "" },
    localStorage: { getItem: () => null, setItem: () => undefined },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  const demo = await import("../apps/demo/src/App.tsx");
  const explorer = await import("../apps/explorer/src/App.tsx");
  routeFromHash = demo.routeFromHash;
  const result = {};
  for (const route of demoRoutes) {
    result[`demo #${route}`] = { url: at(route === "start" ? "" : `#${route}`), html: renderToString(h(demo.App, { initialRoute: route })), route };
  }
  result.explorer = { url: at("explorer/"), html: renderToString(h(explorer.App, explorerProps)) };
  vi.unstubAllGlobals();
  return result;
}

beforeAll(async () => {
  expect(existsSync(join(dist, "index.html")), "apps/demo/dist is built (npm run build)").toBe(true);
  Object.assign(pages, await renderSite("de"));
  pages.reference = { url: at("reference/"), html: readFileSync(join(dist, "reference/index.html"), "utf8") };
}, 60_000);
afterEach(() => vi.unstubAllGlobals());

const menuTargets = (name) => siteMenu(pages[name].html).links.map((link) => target(link.href, pages[name].url));
const pageNames = () => Object.keys(pages);

describe("the set of sections, derived from the site itself", () => {
  it("finds the demo routes and the built pages it expects", () => {
    expect(demoRoutes).toContain("start");
    expect(demoRoutes.length).toBeGreaterThan(1);
    expect(builtPages).toEqual(expect.arrayContaining(["explorer", "reference"]));
  });

  it("the start page's menu reaches every demo section and every built page", () => {
    const targets = menuTargets("demo #start");
    const routesReached = targets.filter((t) => t.startsWith(`${BASE}#`)).map((t) => routeFromHash(t.slice(BASE.length)));
    expect(new Set(routesReached)).toEqual(new Set(demoRoutes.filter((r) => r !== "start")));
    for (const page of builtPages.filter((p) => p !== "data")) expect(targets, page).toContain(`${BASE}${page}/`);
    expect(new Set(targets).size, "no duplicate entries").toBe(targets.length);
  });
});

describe.each(["de", "en"])("site menu (interface language %s)", (language) => {
  let site;
  beforeAll(async () => {
    site = language === "de" ? pages : { ...(await renderSite("en")), reference: pages.reference };
  }, 60_000);
  const menu = (name) => siteMenu(site[name].html);
  const targetsOf = (name) => menu(name).links.map((link) => target(link.href, site[name].url));

  it("is a nav landmark with an accessible label on every page", () => {
    for (const name of Object.keys(site)) {
      const label = menu(name).attrs["aria-label"] ?? menu(name).attrs["aria-labelledby"];
      expect(label?.trim(), name).toBeTruthy();
    }
  });

  it("offers the same sections in the same order with the same targets on every page", () => {
    const reference = targetsOf("demo #start");
    expect(reference.length).toBeGreaterThan(1);
    for (const name of Object.keys(site)) expect(targetsOf(name), name).toEqual(reference);
  });

  it("names each section the same on every page in the same language", () => {
    const texts = (name) => menu(name).links.map((link) => link.text);
    for (const name of Object.keys(site).filter((n) => n !== "reference")) expect(texts(name), name).toEqual(texts("demo #start"));
    // Guard: the English rendering really is English (otherwise this block would test German twice).
    const german = siteMenu(pages["demo #start"].html).links.map((link) => link.text);
    if (language === "en") expect(texts("demo #start")).not.toEqual(german);
  });

  it("marks only the current page as current", () => {
    for (const [name, page] of Object.entries(site)) {
      const marked = menu(name).links.filter((link) => link.current !== undefined);
      for (const link of marked) expect(link.current, name).toBe("page");
      const self = target("", page.url).replace(/#.*$/, "") + (page.route && page.route !== "start" ? `#${page.route}` : "");
      if (name === "demo #start") {
        expect(marked, "the start page is not a menu entry").toEqual([]);
        continue;
      }
      expect(marked, `${name} marks one entry`).toHaveLength(1);
      expect(target(marked[0].href, page.url), name).toBe(self);
    }
  });

  it("points every entry at something the built site has", () => {
    for (const [name, page] of Object.entries(site)) {
      for (const link of menu(name).links) {
        const url = new URL(link.href, page.url);
        expect(url.origin, `${name}: ${link.href}`).toBe(ORIGIN);
        expect(url.pathname.startsWith(BASE), `${name}: ${link.href} stays under the base path`).toBe(true);
        const path = url.pathname.slice(BASE.length);
        const file = path === "" || path.endsWith("/") ? `${path}index.html` : path;
        expect(existsSync(join(dist, file)), `${name}: ${link.href} -> ${file}`).toBe(true);
        if (url.hash && url.hash !== "#") {
          expect(file, `${name}: ${link.href} hash only on the demo`).toBe("index.html");
          expect(routeFromHash(url.hash), `${name}: ${link.href} is a known section`).not.toBe("start");
        }
      }
    }
  });
});

describe("pages under other addresses", () => {
  it("the explorer opened with a release (?release=…) or as index.html keeps the same menu targets", () => {
    const reference = menuTargets("demo #start");
    for (const url of [at("explorer/?release=0.1.0"), at("explorer/index.html")]) {
      const targets = siteMenu(pages.explorer.html).links.map((link) => target(link.href, url));
      expect(targets, url).toEqual(reference);
    }
  });
  it("the demo opened as index.html keeps the same menu targets", () => {
    const targets = siteMenu(pages["demo #start"].html).links.map((link) => target(link.href, at("index.html")));
    expect(targets).toEqual(menuTargets("demo #start"));
  });
  it("the reference page's menu works under any base path, including the site root", () => {
    for (const base of ["/", "/a/b/"]) {
      const url = `${ORIGIN}${base}reference/`;
      const targets = siteMenu(pages.reference.html).links.map((link) => target(link.href, url));
      expect(targets).toEqual(menuTargets("demo #start").map((t) => base + t.slice(BASE.length)));
    }
  });
});

describe("the brand link leads home from every page", () => {
  it.each([["demo #start"], ["explorer"], ["reference"]])("%s", (name) => {
    const brand = pages[name].html.match(/<a\b[^>]*class="brand"[^>]*>/)?.[0];
    expect(brand, "brand link").toBeTruthy();
    expect(target(decode(attrs(brand).href), pages[name].url)).toBe(BASE);
  });
});

describe("built site", () => {
  it("the reference page loads no scripts", () => {
    const html = pages.reference.html;
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toMatch(/<(iframe|object|embed|frame)\b/i);
    expect(html).not.toMatch(/<link\b[^>]*rel="(modulepreload|preload|prefetch|import)"/i);
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html).not.toMatch(/(?:href|src|action)\s*=\s*"\s*javascript:/i);
    expect(html).not.toMatch(/<link\b[^>]*rel="stylesheet"/i); // styles are inline, nothing is fetched
  });
  it("the built demo and explorer bundles contain the menu that is rendered here", () => {
    const assets = readdirSync(join(dist, "assets")).filter((f) => f.endsWith(".js"));
    const js = assets.map((f) => readFileSync(join(dist, "assets", f), "utf8")).join("\n");
    expect(js.match(/site-nav/g)?.length, "demo and explorer menus").toBeGreaterThanOrEqual(2);
    for (const entry of ["index.html", "explorer/index.html"]) {
      const script = readFileSync(join(dist, entry), "utf8").match(/<script type="module"[^>]*src="([^"]+)"/)[1];
      expect(existsSync(new URL(script, `file://${join(dist, entry)}`).pathname), entry).toBe(true);
    }
    const explorerScript = readFileSync(join(dist, "explorer/index.html"), "utf8").match(/<script type="module"[^>]*src="([^"]+)"/)[1];
    const explorerJs = readFileSync(new URL(explorerScript, `file://${join(dist, "explorer/index.html")}`).pathname, "utf8");
    expect(explorerJs).toMatch(/demoUrl:/);
    expect(explorerJs).toMatch(/referenceUrl:/);
  });
});

// Other published pages: the release data pages also carry a <nav> named like
// the site menu. The requirement names three pages; this records how they compare.
describe("release data pages", () => {
  const releases = existsSync(join(dist, "data/releases")) ? readdirSync(join(dist, "data/releases")) : [];
  it.each(releases)("data/releases/%s/: a nav named like the site menu offers the site's sections", (version) => {
    const url = at(`data/releases/${version}/`);
    const html = readFileSync(join(dist, "data/releases", version, "index.html"), "utf8");
    const label = siteMenu(pages.reference.html).attrs["aria-label"];
    for (const nav of navs(html).filter((n) => n.attrs["aria-label"] === label)) {
      expect(nav.links.map((link) => target(link.href, url))).toEqual(menuTargets("demo #start"));
    }
  });
});
