import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Wave 3.0 public content only; legacy Hayk material remains in the history doc.
async function publicContent() {
  return JSON.parse(await readFile(new URL("../docs/learning/html-01-v2.json", import.meta.url), "utf8"));
}
export async function buildHtmlFixture() { return (await publicContent()).mission; }
export async function buildLessonContent() { return (await publicContent()).lessonContent; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = new URL("../frontend/src/features/learning/fixtures/html-01.json", import.meta.url);
  const output = JSON.stringify({ mission: await buildHtmlFixture(), lessonContent: await buildLessonContent() }, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    if ((await readFile(target, "utf8")).replace(/\r\n/g, "\n") !== output) throw new Error("Learning fixture differs from approved source; regenerate it explicitly");
  } else { await writeFile(target, output); }
}
