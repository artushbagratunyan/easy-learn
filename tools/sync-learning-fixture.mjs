import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Copy only the approved html-01 fields, never answers or private validation.
export async function buildHtmlFixture() {
  const source = (await readFile(new URL("../docs/learning/wave-0-content.md", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
  const section = source.split("## html-01 — Семантический маяк")[1]?.split("## Единый формат")[0];
  if (!section) throw new Error("Approved html-01 source section not found");
  const paragraph = (label) => {
    const match = section.match(new RegExp(`\\*\\*${label}\\.\\*\\* ([^\\n]+)`));
    if (!match) throw new Error(`Missing source paragraph: ${label}`);
    return match[1];
  };
  const blocks = [...section.matchAll(/```html\n([\s\S]*?)\n```/g)].map((m) => m[1]);
  if (blocks.length !== 2) throw new Error("Expected example and starter code");
  const hints = [...section.split("**Подсказки по шагам.**")[1].split("**Критерии")[0].matchAll(/^\d\. (.+)$/gm)].map((m) => m[1]);
  const criteria = [...section.split("**Критерии проверки")[1].split("Правила спецификации")[0].matchAll(/^- (.+)$/gm)].map((m) => m[1]);
  return {
    id: "html-01", track: "html", lesson: "html-foundations", title: "Семантический маяк",
    objective: paragraph("Цель"), description: paragraph("Контекст"),
    instructions: paragraph("Задание"), explanation: paragraph("Объяснение"),
    starter_code: blocks[1], hints, expected_behavior: paragraph("Ожидаемое поведение"),
    check_type: "html_structure", public_criteria: criteria, order: 1,
    difficulty: "starter", prerequisites: [],
  };
}
export async function buildLessonContent() {
  const source = (await readFile(new URL("../docs/learning/wave-0-content.md", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
  const section = source.split("## html-01 — Семантический маяк")[1];
  const example = section.match(/```html\n([\s\S]*?)\n```/)[1];
  return `${(await buildHtmlFixture()).explanation}\n\nНапример, список двух мест выглядит так:\n\n\`\`\`html\n${example}\n\`\`\``;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = new URL("../frontend/src/features/learning/fixtures/html-01.json", import.meta.url);
  const output = JSON.stringify({ mission: await buildHtmlFixture(), lessonContent: await buildLessonContent() }, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    if ((await readFile(target, "utf8")).replace(/\r\n/g, "\n") !== output) throw new Error("Learning fixture differs from approved source; regenerate it explicitly");
  } else { await writeFile(target, output); }
}
