import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, createMemoryRouter, RouterProvider } from "react-router-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

let server, App, catalog, resources, mission;
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()],
    optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom" });
  App = (await server.ssrLoadModule("/src/App.jsx")).default;
  const { createFixtureCatalog } = await server.ssrLoadModule("/src/services/catalogFixtures.js");
  catalog = createFixtureCatalog({ development: true });
  mission = await catalog.getMission("html-01");
  resources = { worlds: { status: "ready", data: await catalog.getTracks() },
    "mission:html-01": { status: "ready", data: mission },
    "lesson:html:html-foundations": { status: "ready", data: {
      lesson: await catalog.getLesson("html-foundations"), lessons: await catalog.getLessons("html") } } };
  for (const slug of ["html", "css", "javascript", "python"]) resources[`world:${slug}`] = { status: "ready", data: await catalog.getTrack(slug) };
});
after(async () => { await server?.close(); });
function render(path, initialResources = resources, options = {}) {
  return renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [path] },
    React.createElement(App, { catalog, initialResources, ...options })));
}
test("HTML world links to the mini-course and approved mission without invented progress", () => {
  const html = render("/worlds/html");
  for (const expected of ["Учебные цели", "Основы HTML", 'href="/worlds/html/lessons/html-foundations"', 'href="/missions/html-01"', "Зависимости", "Стартовый", "В источнике: 1"]) assert.ok(html.includes(expected), expected);
  assert.ok(!html.includes("XP")); assert.ok(!html.includes("разблокировано"));
});
for (const slug of ["css", "javascript", "python"]) {
  test(`${slug} uses the common world page and honest empty states`, () => {
    const html = render(`/worlds/${slug}`);
    assert.ok(html.includes("Уроки готовятся")); assert.ok(html.includes("Описания миссий готовятся"));
    assert.ok(!html.includes('href="/missions/html-01"'));
  });
}
test("mini-course shows source explanation and escaped code example", () => {
  const html = render("/worlds/html/lessons/html-foundations");
  assert.ok(html.includes("Основы HTML")); assert.ok(html.includes("Короткое объяснение"));
  assert.ok(html.includes("&lt;p&gt;")); assert.ok(html.includes("&lt;p&gt;Мой первый день.&lt;/p&gt;"));
  assert.ok(!html.includes("<li>Маяк</li>")); assert.ok(html.includes('href="/missions/html-01"'));
  assert.ok(html.includes('aria-label="Хлебные крошки"'));
});
test("mission renders public fields, HTML workspace and progressive hints", () => {
  const html = render("/missions/html-01");
  for (const expected of ["Первые слова", "Контекст", "Учебная цель", "Объяснение", "HTML даёт тексту смысл", "Преврати приветствие в абзац", "Твой остров", "Ожидаемое поведение", "Публичные критерии", "Добро пожаловать на остров!"]) assert.ok(html.includes(expected), expected);
  assert.ok(html.includes('<summary>Подробнее о задании</summary>'));
  assert.ok(html.includes("Восстановить заготовку"));
  assert.ok(html.includes("Проверить решение"));
  assert.ok(html.includes("&lt;div&gt;Добро пожаловать на остров!&lt;/div&gt;"));
  assert.ok(html.includes('<iframe title="Изолированный предпросмотр HTML" sandbox=""'));
  assert.ok(html.includes('<textarea aria-label="HTML-код решения"'));
  assert.ok(!html.includes("Успешно пройдено"));
  assert.ok(html.includes("Показать подсказку"));
  assert.ok(!html.includes("Для абзаца существует специальный HTML-тег."));
  assert.ok(html.indexOf('class="tag-anatomy"') < html.indexOf('id="code-title"'));
  for (const label of ["Открывающий тег", "Содержимое", "Закрывающий тег"]) assert.ok(html.includes(label));
  assert.ok(!html.includes('href="/missions/html-02"'));
  assert.ok(!html.includes("Продолжить обучение"));
});

test("future missions and unsupported revisions have no working editor", () => {
  for (const change of [{ id: "html-02", prerequisites: ["html-01"] }, { content_version: 1 }, { check_type: "unknown" }]) {
    const data = { ...mission, ...change };
    const html = render(`/missions/${data.id}`, { [`mission:${data.id}`]: { status: "ready", data } });
    assert.ok(!html.includes('<textarea'));
    assert.ok(!html.includes('<iframe'));
    assert.ok(html.includes("Редактор пока недоступен"));
  }
});
test("all learning routes render loading state before receiving data", () => {
  for (const path of ["/worlds", "/worlds/html", "/worlds/html/lessons/html-foundations", "/missions/html-01"]) {
    const html = render(path, {});
    assert.ok(html.includes('role="status"')); assert.ok(html.includes('aria-busy="true"'));
    assert.ok(html.includes("Загружаем учебный путь"));
  }
});
test("HTTP, network and format error UI offers retry without exposing diagnostics", () => {
  for (const kind of ["http", "network", "format", "not_found"]) {
    const html = render("/missions/html-01", { "mission:html-01": { status: "error", error: { kind, message: "SECRET STACK TRACE" } } });
    assert.ok(html.includes('role="alert"')); assert.ok(html.includes("Повторить загрузку"));
    assert.ok(!html.includes("SECRET")); assert.ok(!html.includes("Первые слова"));
  }
});
test("unknown route IDs and wrong lesson-world relationship show Not Found", () => {
  for (const path of ["/worlds/no-world", "/missions/html-99", "/worlds/html/lessons/invalid.value", "/unknown"]) {
    assert.ok(render(path).includes("Страница не найдена"), path);
  }
  const mismatch = { "lesson:css:html-foundations": resources["lesson:html:html-foundations"] };
  const html = render("/worlds/css/lessons/html-foundations", mismatch);
  assert.ok(html.includes("Страница не найдена")); assert.ok(!html.includes("&lt;li&gt;Маяк"));
});
test("unknown but well-formed lesson and mission IDs preserve the source 404 state", () => {
  for (const [path, key] of [["/missions/html-02", "mission:html-02"], ["/worlds/html/lessons/missing", "lesson:html:missing"]]) {
    const html = render(path, { [key]: { status: "error", error: { kind: "not_found" } } });
    assert.ok(html.includes("Материал не найден")); assert.ok(!html.includes("Публичные критерии"));
  }
});
test("no published worlds displays empty state rather than fabricated cards", () => {
  const html = render("/worlds", { worlds: { status: "ready", data: [] } });
  assert.ok(html.includes("Миры ещё не опубликованы")); assert.ok(!html.includes('class="world-card'));
});
test("fixture source is explicit and API mode never shows fixture notice", () => {
  assert.ok(render("/").includes("Демонстрационные данные Wave 0"));
  const apiHtml = render("/worlds", {}, { catalog: undefined });
  assert.ok(!apiHtml.includes("Демонстрационные данные Wave 0"));
  assert.ok(apiHtml.includes("Загружаем учебный путь"));
});
test("API text and code with HTML payloads remain escaped in every mission zone", () => {
  const payload = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
  const unsafe = { ...mission, title: payload, description: payload, explanation: payload, starter_code: payload,
    hints: [payload], public_criteria: [payload] };
  const html = render("/missions/html-01", { "mission:html-01": { status: "ready", data: unsafe } });
  assert.ok(html.includes("&lt;img")); assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!/<img src=x/i.test(html));
  assert.ok(!/<script\b/i.test(html));
});
test("final mission connects all four worlds without a fifth-world route", () => {
  const final = { ...mission, id: "final-01", title: "Тестовая итоговая миссия", track: null, lesson: null, order: 29,
    related_tracks: ["html", "css", "javascript", "python"], prerequisites: ["html-07", "css-07", "javascript-07", "python-07"] };
  const html = render("/missions/final-01", { "mission:final-01": { status: "ready", data: final } });
  for (const slug of final.related_tracks) assert.ok(html.includes(`href="/worlds/${slug}"`));
  assert.ok(!html.includes("/worlds/final")); assert.ok(!html.includes("/lessons/null"));
});
test("every link in the minimal World → Lesson → Mission path has a renderable target", () => {
  for (const path of ["/worlds", "/worlds/html", "/worlds/html/lessons/html-foundations", "/missions/html-01"]) {
    for (const [, href] of render(path).matchAll(/<a\b[^>]*href="([^"#]+)"/g)) {
      if (href.includes("#")) continue;
      const target = render(href);
      assert.ok(!target.includes("Страница не найдена"), `${path} → ${href}`);
      assert.ok(!target.includes('role="alert"'), `${path} → ${href}`);
    }
  }
});
test("router history navigates back and forward through the learning path in memory", async () => {
  const router = createMemoryRouter([{ path: "*", element: React.createElement(App, { catalog, initialResources: resources }) }], {
    initialEntries: ["/worlds/html", "/worlds/html/lessons/html-foundations", "/missions/html-01"], initialIndex: 2,
  });
  const output = () => renderToStaticMarkup(React.createElement(RouterProvider, { router }));
  try {
    assert.ok(output().includes("Публичные критерии"));
    await router.navigate(-1); assert.equal(router.state.location.pathname, "/worlds/html/lessons/html-foundations");
    assert.ok(output().includes("Короткое объяснение"));
    await router.navigate(-1); assert.equal(router.state.location.pathname, "/worlds/html");
    assert.ok(output().includes("Учебные цели"));
    await router.navigate(1); assert.ok(output().includes("Короткое объяснение"));
    await router.navigate(1); assert.ok(output().includes("Публичные критерии"));
  } finally { router.dispose(); }
});
