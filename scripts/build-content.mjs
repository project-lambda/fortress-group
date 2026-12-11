// Merges content/** into src/data/site.json (generated, git-ignored). Runs as predev, prebuild and `npm run content`.
// The public components keep importing from src/lib/data.ts; this is the only place that knows the content/ layout.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = join(root, "content");
const target = join(root, "src/data/site.json");

const readJson = (rel) => {
  try {
    return JSON.parse(readFileSync(join(contentDir, rel), "utf8"));
  } catch (e) {
    throw new Error(`content/${rel}: ${e.message}`);
  }
};

// Every <slug>.json in a collection folder; the file name must match the document's slug.
function readCollection(dir) {
  const abs = join(contentDir, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const doc = readJson(`${dir}/${f}`);
      const slug = f.slice(0, -5);
      if (doc.slug !== slug) throw new Error(`content/${dir}/${f}: slug "${doc.slug}" does not match the file name`);
      return doc;
    });
}

const byOrder = (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || (b.date ?? "").localeCompare(a.date ?? "") || a.slug.localeCompare(b.slug);
const byDateDesc = (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);

const projects = readCollection("projects").sort(byOrder);
const pages = Object.fromEntries(
  readdirSync(join(contentDir, "pages")).filter((f) => f.endsWith(".json")).sort().map((f) => [f.slice(0, -5), readJson(`pages/${f}`)]),
);

const site = {
  company: readJson("company.json"),
  settings: readJson("settings.json"),
  values: readJson("values.json"),
  areas: readJson("areas.json").map((a) => ({ ...a, count: projects.filter((p) => p.area === a.name).length })),
  awards: readJson("awards.json"),
  concerns: readJson("concerns.json"),
  directors: [...readJson("directors.json")].sort(byOrder),
  experts: [...readJson("experts.json")].sort(byOrder),
  projects,
  news: readCollection("news").filter((n) => n.published).sort(byDateDesc),
  concernPages: readCollection("concern-pages").sort(byOrder),
  pages,
};

// Validate with the shared zod schemas when this Node can load TypeScript directly (22.18+, 24+).
try {
  const { siteSchema, z } = await import("../src/lib/schemas/index.ts");
  const result = siteSchema.safeParse(site);
  if (!result.success) {
    console.error("content: validation failed\n" + z.prettifyError(result.error));
    process.exit(1);
  }
} catch (e) {
  if (e?.code === "ERR_UNKNOWN_FILE_EXTENSION" || e?.code === "ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING") {
    console.warn(`content: schema validation skipped (${process.version} cannot import TypeScript; use Node 22.18+ or 24+)`);
  } else {
    throw e;
  }
}

const json = JSON.stringify(site, null, 2) + "\n";
mkdirSync(dirname(target), { recursive: true });
if (!existsSync(target) || readFileSync(target, "utf8") !== json) {
  writeFileSync(target, json);
  console.log(`content: wrote src/data/site.json (${projects.length} projects, ${site.news.length} news, ${site.concernPages.length} concern pages)`);
} else {
  console.log("content: src/data/site.json is up to date");
}
