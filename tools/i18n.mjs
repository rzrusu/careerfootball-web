// Keeps src/i18n/<language>.json in step with the English pages. After a build:
//
//   npm run i18n
//
// writes todo/<language>.json with the English lines that have no translation
// yet. Fill in the empty values and run it again: they move into the language
// file. It also drops lines that are no longer on any page, and names the
// translations whose <1>…</1> tags don't match the English.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { TRANSLATED } from '../src/i18n/locales.mjs';
import { linesOf, tagsOf } from '../src/i18n/translate.mjs';

const pages = readdirSync('dist', { recursive: true })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.html') && file !== '404.html' && !TRANSLATED.includes(file.split('/')[0]))
  .sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
if (!pages.length) throw new Error('No pages in dist. Run npm run build first.');
// Redirects are pages too, but nobody reads them
const html = pages.map((file) => readFileSync(`dist/${file}`, 'utf8')).filter((page) => !page.includes('http-equiv="refresh"'));
const lines = [...new Set(html.flatMap(linesOf))];

const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const write = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
let bad = 0;

for (const locale of TRANSLATED) {
  const file = `src/i18n/${locale}.json`;
  const todo = `todo/${locale}.json`;
  const old = read(file);
  const all = { ...old, ...Object.fromEntries(Object.entries(read(todo)).filter(([, text]) => text)) };
  const done = Object.fromEntries(lines.filter((line) => all[line]).map((line) => [line, all[line]]));
  const missing = lines.filter((line) => !all[line]);

  for (const [line, text] of Object.entries(done)) {
    if (tagsOf(line) === tagsOf(text)) continue;
    bad++;
    console.log(`${locale}: tags differ\n  ${line}\n  ${text}`);
  }
  write(file, done);
  if (missing.length) {
    mkdirSync('todo', { recursive: true });
    write(todo, Object.fromEntries(missing.map((line) => [line, ''])));
  } else rmSync(todo, { force: true });
  console.log(`${locale}: ${Object.keys(done).length} of ${lines.length} lines translated${missing.length ? `, the rest are in ${todo}` : ''}`);
}
process.exitCode = bad ? 1 : 0;
