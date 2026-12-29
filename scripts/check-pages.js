// Runs after `astro build`. Fails if a visitor could see square brackets, since
// those mark an answer that is still missing.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = join(import.meta.dirname, '../dist');
const pages = readdirSync(dist, { recursive: true }).filter((file) => file.endsWith('.html'));
const tag = /<(?:"[^"]*"|'[^']*'|[^'">])*>/g;
// Attributes a visitor can read or hear, including the search description.
const shown = /\s(?:content|placeholder|alt|title|aria-label)=("[^"]*"|'[^']*')/g;

let failed = pages.length === 0;
if (failed) console.error('No pages found in dist/.');

for (const page of pages) {
  const html = readFileSync(join(dist, page), 'utf8')
    .replace(/<!--.*?-->/gs, '')
    .replace(/<(script|style)\b.*?<\/\1>/gs, '')
    .replace(/&(?:#0*91|#x0*5b|lbrack|lsqb);/gi, '[')
    .replace(/&(?:#0*93|#x0*5d|rbrack|rsqb);/gi, ']');
  const attributes = (html.match(tag) ?? []).flatMap((t) => [...t.matchAll(shown)].map((m) => m[1]));
  const text = [html.replace(tag, '\n'), ...attributes].join('\n');
  for (const line of text.split('\n').filter((l) => /[[\]]/.test(l))) {
    failed = true;
    console.error(`Square brackets on ${relative(dist, join(dist, page))}: ${line.trim()}`);
  }
}

if (failed) process.exit(1);
console.log(`Checked ${pages.length} pages. No square brackets.`);
