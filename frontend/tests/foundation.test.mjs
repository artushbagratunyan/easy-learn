import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

let server;
let App;
let catalog;
let initialResources;
before(async () => {
  server = await createServer({
    configFile: false,
    plugins: [react()],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  App = (await server.ssrLoadModule("/src/App.jsx")).default;
  const { createFixtureCatalog } = await server.ssrLoadModule("/src/services/catalogFixtures.js");
  catalog = createFixtureCatalog({ development: true });
  const tracks = await catalog.getTracks();
  initialResources = { worlds: { status: "ready", data: tracks } };
  for (const track of tracks) initialResources["world:" + track.slug] = { status: "ready", data: await catalog.getTrack(track.slug) };
});
after(async () => { await server?.close(); });

function render(path) {
  return renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: [path] },
      React.createElement(App, { catalog, initialResources })),
  );
}

test("home and world list expose real navigation and first exercise", () => {
  const home = render("/");
  assert.match(home, /Миры <em>кода<\/em>/);
  assert.match(home, /class="emblem" src="\/brand-mark\.png"/);
  for (const mark of ["html5", "css3", "javascript", "python"]) {
    assert.equal((home.match(new RegExp('href="/adventure/marks/' + mark + '\\.svg"', 'g')) || []).length, 2,
      'branded model rendered on the map and in the dock: ' + mark);
  }
  assert.doesNotMatch(home, /adventure\/portal\.webp/);
  assert.ok(home.includes('href="/missions/html-01"'));
  for (const path of ["/", "/worlds"]) {
    const html = render(path);
    assert.match(html, /class="world-network network-/);
    assert.equal((html.match(/class="network-station theme-/g) || []).length, 4);
    for (const slug of ["html", "css", "javascript", "python"]) {
      assert.ok(html.includes(`href="/worlds/${slug}"`), `${path}: ${slug}`);
    }
  }
});

for (const [slug, title] of Object.entries({
  html: "HTML Island", css: "CSS Kingdom",
  javascript: "JavaScript City", python: "Python Universe",
})) {
  test(`world route ${slug} renders its title and learning introduction`, () => {
    const html = render(`/worlds/${slug}`);
    assert.ok(html.includes(title));
    assert.ok(html.includes(initialResources["world:" + slug].data.description));
    assert.match(html, /class="world-model model-/);
    assert.match(html, /Миссии/);
    assert.doesNotMatch(html, /Страница не найдена/);
  });
}

test("unknown routes and unknown world slugs show recovery navigation", () => {
  for (const path of ["/does-not-exist", "/worlds/unknown", "/worlds/html/extra"]) {
    const html = render(path);
    assert.ok(html.includes("Страница не найдена"));
    assert.ok(html.includes("На главную"));
    assert.ok(html.includes('href="/"'));
  }
});

test("URL input is not reflected as trusted markup", () => {
  const html = render("/worlds/%3Cscript%3Ealert(1)%3C/script%3E");
  assert.ok(html.includes("Страница не найдена"));
  assert.ok(!html.includes("<script>alert(1)</script>"));
});

test("manifest and lock root agree on dependency declarations", async () => {
  const manifest = JSON.parse(await readFile("package.json", "utf8"));
  const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
  for (const field of ["name", "version", "dependencies", "devDependencies"]) {
    assert.deepEqual(lock.packages[""][field], manifest[field], field);
  }
});
