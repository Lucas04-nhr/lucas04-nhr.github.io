#!/usr/bin/env node
// Check Markdown frontmatter against the rules in AGENTS.md
// ("Content Placement and Metadata"). Errors exit with code 1; warnings do not.
//
// Usage: node scripts/lint-frontmatter.mjs [file.md ...]
// Without arguments, every page under docs/ is checked. Site-wide rules
// (duplicate permalinks, tag spelling, series order) always use all pages.

import { Buffer } from "node:buffer";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { isScalar, LineCounter, parse, parseDocument } from "yaml";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");

// Collection directory -> required permalink prefix (collections.ts).
const COLLECTION_PREFIX = {
  blog: "/blog/",
  guide: "/docs/",
  tools: "/tools/",
  legal: "/legal/",
};

const PERMALINK_RE = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/;
const DATETIME_RE = /^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
const DATE_RE = /^(\d{4})\/(\d{2})\/(\d{2})$/;

// Keys that other site generators use; Plume ignores them.
const WRONG_KEYS = {
  date: "createTime",
  created: "createTime",
  createdAt: "createTime",
  create_time: "createTime",
  createtime: "createTime",
  updated: "(remove; updates come from git)",
  lastUpdated: "(remove; updates come from git)",
  slug: "permalink",
  url: "permalink",
  tag: "tags",
  categories: "tags (categories are disabled)",
  category: "tags (categories are disabled)",
  summary: "excerpt",
  abstract: "excerpt",
  series_order: "seriesOrder",
};

// ---------------------------------------------------------------- helpers

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    }
    else if (entry.name.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

async function loadSeriesIds() {
  const file = path.join(docsDir, ".vuepress", "series.ts");
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const mod = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
  return new Set(Object.keys(mod.series?.items ?? {}));
}

function validDate(y, m, d) {
  const date = new Date(Date.UTC(+y, +m - 1, +d));
  return date.getUTCFullYear() === +y && date.getUTCMonth() === +m - 1 && date.getUTCDate() === +d;
}

/** Quoted scalar that would parse to the same string without quotes. */
function needlessQuotes(node) {
  if (!isScalar(node) || typeof node.value !== "string") {
    return false;
  }
  if (node.type !== "QUOTE_DOUBLE" && node.type !== "QUOTE_SINGLE") {
    return false;
  }
  const value = node.value;
  if (value === "" || value.includes("\n") || value !== value.trim()) {
    return false;
  }
  try {
    return parse(`k: ${value}`)?.k === value;
  }
  catch {
    return false;
  }
}

function readPage(file) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  const inDocs = path.relative(docsDir, file).split(path.sep);
  const page = {
    file,
    rel,
    collection: inDocs.length > 1 ? inDocs[0] : null,
    archived: inDocs[0] === "blog" && inDocs[1] === "Archived",
    data: null,
    lines: {},
    quoted: [],
    error: null,
  };

  const text = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!match) {
    page.error = { line: 1, message: "missing YAML frontmatter" };
    return page;
  }

  const lineCounter = new LineCounter();
  const doc = parseDocument(match[1], { lineCounter });
  if (doc.errors.length > 0) {
    const err = doc.errors[0];
    page.error = { line: (err.linePos?.[0]?.line ?? 0) + 1, message: `invalid YAML: ${err.message.split("\n")[0]}` };
    return page;
  }

  page.data = doc.toJS() ?? {};
  if (typeof page.data !== "object" || Array.isArray(page.data)) {
    page.error = { line: 2, message: "frontmatter must be a mapping" };
    return page;
  }

  for (const item of doc.contents?.items ?? []) {
    const key = String(item.key?.value ?? item.key);
    const offset = item.key?.range?.[0] ?? 0;
    page.lines[key] = lineCounter.linePos(offset).line + 1; // +1 for the opening ---
    if (needlessQuotes(item.value)) {
      page.quoted.push(key);
    }
  }
  return page;
}

// ---------------------------------------------------------------- checks

const problems = [];

function report(level, page, key, message) {
  const line = key == null ? 1 : (page.lines[key] ?? 1);
  problems.push({ level, rel: page.rel, line, message });
}

function checkPage(page, seriesIds) {
  if (page.error) {
    problems.push({ level: "error", rel: page.rel, line: page.error.line, message: page.error.message });
    return;
  }
  const fm = page.data;
  const isBlogPost = page.collection === "blog" && !page.archived;

  for (const [key, suggestion] of Object.entries(WRONG_KEYS)) {
    if (key in fm) {
      report("error", page, key, `unsupported key "${key}"; use ${suggestion}`);
    }
  }

  for (const key of page.quoted) {
    report("error", page, key, `"${key}" is quoted but does not need quotes`);
  }

  // title
  if (typeof fm.title !== "string" || fm.title.trim() === "") {
    report("error", page, "title", "missing \"title\"");
  }

  // permalink
  const prefix = COLLECTION_PREFIX[page.collection];
  if (fm.permalink == null) {
    if (prefix) {
      report("error", page, null, "missing \"permalink\"");
    }
  }
  else if (typeof fm.permalink !== "string" || !PERMALINK_RE.test(fm.permalink)) {
    report("error", page, "permalink", `permalink "${fm.permalink}" must be lowercase kebab-case segments with leading and trailing "/"`);
  }
  else if (prefix && !fm.permalink.startsWith(prefix)) {
    report("error", page, "permalink", `permalink in docs/${page.collection}/ must start with "${prefix}"`);
  }

  // createTime
  if (fm.createTime == null) {
    if (page.collection === "blog") {
      report("error", page, null, "missing \"createTime\"");
    }
  }
  else {
    const value = String(fm.createTime);
    const full = DATETIME_RE.exec(value);
    const dateOnly = page.archived ? DATE_RE.exec(value) : null;
    const m = full ?? dateOnly;
    if (typeof fm.createTime !== "string" || !m) {
      report("error", page, "createTime", `createTime "${value}" must be "YYYY/MM/DD HH:mm:ss"`);
    }
    else if (!validDate(m[1], m[2], m[3]) || (full && (+m[4] > 23 || +m[5] > 59 || +m[6] > 59))) {
      report("error", page, "createTime", `createTime "${value}" is not a real date and time`);
    }
  }

  // excerpt and tags
  if (isBlogPost && (typeof fm.excerpt !== "string" || fm.excerpt.trim() === "")) {
    report("error", page, "excerpt", "missing \"excerpt\" (required for posts in docs/blog/)");
  }

  if (fm.tags == null) {
    if (isBlogPost) {
      report("error", page, null, "missing \"tags\" (required for posts in docs/blog/)");
    }
  }
  else if (!Array.isArray(fm.tags) || fm.tags.some(t => typeof t !== "string" || t.trim() === "")) {
    report("error", page, "tags", "\"tags\" must be a YAML list of non-empty strings");
  }
  else if (new Set(fm.tags).size !== fm.tags.length) {
    report("error", page, "tags", "\"tags\" contains duplicates");
  }

  // series
  if (fm.series != null) {
    if (typeof fm.series !== "string" || !seriesIds.has(fm.series)) {
      report("error", page, "series", `series "${fm.series}" is not declared in docs/.vuepress/series.ts`);
    }
    if (fm.password != null) {
      report("error", page, "series", "password-protected pages must not belong to a series");
    }
  }
  else if (fm.seriesOrder != null) {
    report("error", page, "seriesOrder", "\"seriesOrder\" is set without \"series\"");
  }
}

function checkSite(pages, targets) {
  const valid = pages.filter(p => !p.error);
  const isTarget = p => targets.has(p.file);

  // Duplicate permalinks.
  const byPermalink = Map.groupBy(valid.filter(p => typeof p.data.permalink === "string"), p => p.data.permalink);
  for (const [link, group] of byPermalink) {
    if (group.length < 2) {
      continue;
    }
    for (const page of group.filter(isTarget)) {
      const others = group.filter(p => p !== page).map(p => p.rel).join(", ");
      report("error", page, "permalink", `permalink "${link}" is also used by ${others}`);
    }
  }

  // Tags that differ only in case or spacing from an existing tag.
  const spellings = new Map();
  for (const page of valid) {
    for (const tag of Array.isArray(page.data.tags) ? page.data.tags : []) {
      if (typeof tag !== "string") {
        continue;
      }
      const norm = tag.toLowerCase().replace(/[\s_-]+/g, " ").trim();
      if (!spellings.has(norm)) {
        spellings.set(norm, new Map());
      }
      const counts = spellings.get(norm);
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  for (const page of valid.filter(isTarget)) {
    for (const tag of Array.isArray(page.data.tags) ? page.data.tags : []) {
      if (typeof tag !== "string") {
        continue;
      }
      const counts = spellings.get(tag.toLowerCase().replace(/[\s_-]+/g, " ").trim());
      if (counts.size < 2) {
        continue;
      }
      const [preferred] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (tag !== preferred) {
        report("error", page, "tags", `tag "${tag}" differs from the existing tag "${preferred}"`);
      }
    }
  }

  // seriesOrder must be set on all chapters of a series or on none.
  const bySeries = Map.groupBy(valid.filter(p => typeof p.data.series === "string"), p => p.data.series);
  for (const [id, group] of bySeries) {
    const withOrder = group.filter(p => p.data.seriesOrder != null);
    if (withOrder.length === 0 || withOrder.length === group.length) {
      continue;
    }
    for (const page of group.filter(p => p.data.seriesOrder == null && isTarget(p))) {
      report("error", page, "series", `series "${id}" uses seriesOrder on some chapters; set it on every chapter or none`);
    }
  }

  // Identical createTime values often mean a timestamp was copied from a neighbor.
  const byTime = Map.groupBy(valid.filter(p => typeof p.data.createTime === "string" && DATETIME_RE.test(p.data.createTime)), p => p.data.createTime);
  for (const [time, group] of byTime) {
    if (group.length < 2) {
      continue;
    }
    for (const page of group.filter(isTarget)) {
      const others = group.filter(p => p !== page).map(p => p.rel).join(", ");
      report("warning", page, "createTime", `createTime "${time}" is identical to ${others}; use the real creation time unless this page is a copy`);
    }
  }
}

// ---------------------------------------------------------------- main

const allFiles = walk(docsDir);
const args = process.argv.slice(2);
const targets = new Set(args.length === 0
  ? allFiles
  : args.map(a => path.resolve(a)).filter(f => f.endsWith(".md") && f.startsWith(docsDir + path.sep)));

const seriesIds = await loadSeriesIds();
const pages = allFiles.map(readPage);
for (const page of pages.filter(p => targets.has(p.file))) {
  checkPage(page, seriesIds);
}
checkSite(pages, targets);

problems.sort((a, b) => a.rel.localeCompare(b.rel) || a.line - b.line);
for (const p of problems) {
  console.log(`${p.rel}:${p.line} ${p.level} ${p.message}`);
}

const errors = problems.filter(p => p.level === "error").length;
const warnings = problems.length - errors;
console.log(`\n${targets.size} file(s) checked: ${errors} error(s), ${warnings} warning(s)`);
process.exitCode = errors > 0 ? 1 : 0;
