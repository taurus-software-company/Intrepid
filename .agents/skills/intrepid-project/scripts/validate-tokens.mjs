#!/usr/bin/env node
// scripts/validate-tokens.mjs
//
// Fails if it finds hard-coded hex colors, raw pixel font sizes, or raw pixel
// border radii in the frontend source outside of the token definition files.
//
// Usage:
//   node scripts/validate-tokens.mjs src/
//   node scripts/validate-tokens.mjs src/ --json
//
// Exit codes:
//   0 — no violations
//   1 — violations found
//   2 — argument or filesystem error

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';

const args = process.argv.slice(2);
const ROOT = args.find((a) => !a.startsWith('--')) || 'src';
const JSON_OUT = args.includes('--json');

// Files allowed to define raw token values. Everything else must use var(--…).
const TOKEN_FILES = new Set([
  'src/styles/tokens.css',
  'src/styles/tokens.ts',
  'src/ui/tokens.css',
  'src/ui/tokens.ts',
  'src/features/tools/tokens.ts',
]);

const EXTENSIONS = new Set(['.tsx', '.ts', '.css', '.jsx', '.js']);

const SKIP_DIRS = new Set([
  'node_modules', 'dist', '.vite', 'coverage', '.next', '.turbo',
]);

const RULES = [
  {
    name: 'hex-color',
    pattern: /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g,
    message:
      'Hard-coded hex color. Use a var(--…) token from references/design-tokens.md.',
  },
  {
    name: 'raw-font-size',
    pattern: /font-size\s*:\s*\d+(?:\.\d+)?px/g,
    message:
      'Hard-coded pixel font size. Use var(--text-…) from the type scale.',
  },
  {
    name: 'raw-radius',
    pattern: /border-radius\s*:\s*\d+(?:\.\d+)?px/g,
    message:
      'Hard-coded border radius. Use var(--radius-…) from the token set.',
  },
  {
    name: 'raw-color',
    pattern: /\b(?:color|background|background-color|border-color|outline-color)\s*:\s*(?!var\(|inherit|transparent|currentColor|none)[a-zA-Z]+/g,
    message:
      'Named color used instead of a token. Use var(--…) from the palette.',
  },
];

function isSkipped(path) {
  const parts = path.split(/[\\/]/);
  return parts.some((p) => SKIP_DIRS.has(p));
}

async function walk(dir, results = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (isSkipped(full)) continue;
    if (entry.isDirectory()) {
      await walk(full, results);
    } else if (EXTENSIONS.has(extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

function scanFile(contents) {
  const violations = [];
  const lines = contents.split('\n');
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0;
      let match;
      while ((match = rule.pattern.exec(line)) !== null) {
        violations.push({
          rule: rule.name,
          line: i + 1,
          column: match.index + 1,
          snippet: line.trim().slice(0, 120),
          message: rule.message,
        });
      }
    }
  });
  return violations;
}

async function main() {
  let rootStat;
  try {
    rootStat = await stat(ROOT);
  } catch {
    console.error(`error: cannot stat root "${ROOT}"`);
    process.exit(2);
  }
  if (!rootStat.isDirectory()) {
    console.error(`error: "${ROOT}" is not a directory`);
    process.exit(2);
  }

  const files = await walk(ROOT);
  const all = [];

  for (const file of files) {
    const rel = relative(process.cwd(), file).replace(/\\/g, '/');
    if (TOKEN_FILES.has(rel)) continue;
    const contents = await readFile(file, 'utf8');
    const violations = scanFile(contents);
    for (const v of violations) {
      all.push({ file: rel, ...v });
    }
  }

  if (JSON_OUT) {
    console.log(JSON.stringify(all, null, 2));
  } else if (all.length === 0) {
    console.log(`ok: no token violations in ${files.length} files`);
  } else {
    for (const v of all) {
      console.error(`${v.file}:${v.line}:${v.column} [${v.rule}] ${v.message}`);
      console.error(`  ${v.snippet}`);
    }
    console.error(`\n${all.length} violation(s) in ${files.length} files`);
  }

  process.exit(all.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
