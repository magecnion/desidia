// Lists the provisional content still in content/ before launch (M5): lorem ipsum, the provisional
// email, project photos shared by several projects (the provisional ones are a copy of another
// project's photo), and the collective's content that is still missing.
// Not part of `pnpm test`: until the collective sends its content this is expected to fail.
// Usage: pnpm launch:check  (honours CONTENT_DIR)
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { resolveContentDirectory } from "./content-path.mjs";

export const PROVISIONAL_EMAIL = "asociaciondesidia@gmail.com";

/** Every string in a JSON value with its dotted path, such as `es.images.0`. */
function* strings(value, path = []) {
  if (typeof value === "string") yield [path.join("."), value];
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value))
      yield* strings(child, [...path, key]);
  }
}

/**
 * @param {{ file: string, data: unknown }[]} files content files, `file` relative to content/
 * @returns {{ file: string, field: string, problem: string }[]}
 */
export function pendingContent(files) {
  const pending = [];
  const projectImages = files
    .filter(({ file }) => file.startsWith("projects/"))
    .flatMap(({ data }) => [
      ...new Set(/** @type {any} */ (data)?.es?.images ?? []),
    ]);
  const shared = (image) =>
    projectImages.filter((other) => other === image).length;
  for (const { file, data } of files) {
    for (const [field, value] of strings(data)) {
      if (/lorem ipsum/i.test(value))
        pending.push({ file, field, problem: "lorem ipsum" });
      if (value.includes(PROVISIONAL_EMAIL))
        pending.push({ file, field, problem: "email provisional" });
      if (
        file.startsWith("projects/") &&
        /^es\.images\.\d+$/.test(field) &&
        shared(value) > 1
      ) {
        pending.push({
          file,
          field,
          problem: `foto repetida en ${shared(value)} proyectos`,
        });
      }
    }
    if (file === "site.json") {
      const es = /** @type {any} */ (data)?.es ?? {};
      if (!es.festival_image)
        pending.push({
          file,
          field: "es.festival_image",
          problem: "falta la imagen del festival",
        });
      if (!es.team?.length)
        pending.push({
          file,
          field: "es.team",
          problem: "falta el equipo permanente",
        });
    }
  }
  return pending;
}

async function contentFiles(directory) {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const path = join(entry.parentPath, entry.name);
    files.push({
      file: relative(directory, path),
      data: JSON.parse(await readFile(path, "utf8")),
    });
  }
  return files.sort((a, b) => a.file.localeCompare(b.file));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pending = pendingContent(
    await contentFiles(await resolveContentDirectory()),
  );
  for (const { file, field, problem } of pending)
    console.log(`${file}  ${field}  ${problem}`);
  console.log(
    pending.length
      ? `\n${pending.length} pending`
      : "No provisional content left.",
  );
  process.exitCode = pending.length ? 1 : 0;
}
