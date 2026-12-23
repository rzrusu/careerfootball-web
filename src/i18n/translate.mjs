// Turns a finished English page into another language.
//
// Pages are written in English only. Every piece of text on them is looked up
// in src/i18n/<language>.json, which maps the English text to its translation.
// Links and other tags inside a sentence become <1>…</1>, so a translation
// never holds HTML attributes. Text with no translation stays in English and
// is reported to `missing`.
import { parse, serialize } from 'parse5';
import { localPath } from './locales.mjs';

const SITE = ' | Pro Footballer Life';
const SKIP = new Set(['script', 'style', 'svg', 'pre', 'template', 'noscript', 'video']);
const INLINE = new Set(['a', 'b', 'br', 'code', 'em', 'i', 'small', 'span', 'strong']);
const ATTRIBUTES = ['alt', 'aria-label', 'placeholder'];
const SOFT_HYPHEN = '\u00ad'; // for headings on narrow screens, not for titles
const META = new Set(['description', 'og:title', 'og:description', 'twitter:title', 'twitter:description']);

const attr = (node, name) => node.attrs?.find((a) => a.name === name);
const isText = (node) => node.nodeName === '#text';
const hasLetters = (text) => /\p{L}/u.test(text);
const kept = (node) => attr(node, 'translate')?.value === 'no';

/** Whether a node can sit inside a translated sentence. */
const isInline = (node) =>
  isText(node) || (INLINE.has(node.nodeName) && !kept(node) && node.childNodes.every(isInline));

const words = (node) => (isText(node) ? node.value : (node.childNodes ?? []).map(words).join(''));

/** A run of nodes as one line of text, with its tags numbered. */
function toLine(nodes) {
  const tags = [];
  const write = (node) => {
    if (isText(node)) return node.value;
    const number = tags.push(node);
    const inside = node.childNodes.map(write).join('');
    return inside ? `<${number}>${inside}</${number}>` : `<${number}/>`;
  };
  const line = nodes.map(write).join('').replace(/\s+/g, ' ');
  return { line, tags };
}

const newText = (value, parentNode) => ({ nodeName: '#text', value, parentNode });

/** The nodes for a translated line, reusing the page's own tags. */
function fromLine(line, tags, parent) {
  const root = { childNodes: [], node: parent };
  const stack = [root];
  for (const part of line.split(/(<\/?\d+\/?>)/)) {
    if (!part) continue;
    const top = stack.at(-1);
    const tag = part.match(/^<(\/?)(\d+)(\/?)>$/);
    if (!tag) {
      top.childNodes.push(newText(part, top.node));
    } else if (tag[1]) {
      stack.pop();
      top.node.childNodes = top.childNodes;
    } else {
      const node = tags[Number(tag[2]) - 1];
      node.parentNode = top.node;
      top.childNodes.push(node);
      if (!tag[3]) stack.push({ childNodes: [], node });
    }
  }
  return root.childNodes;
}

export const tagsOf = (line) => (line.match(/<\/?\d+\/?>/g) ?? []).sort().join(' ');

export function translatePage(html, locale, strings, missing = () => {}) {
  const lookup = (text) => {
    const line = text.replace(/\s+/g, ' ').trim();
    if (!hasLetters(line)) return null;
    if (strings[line] === undefined) missing(line);
    return strings[line] ?? null;
  };

  const translateTitle = (text) => {
    const suffix = text.endsWith(SITE) ? SITE : '';
    const found = lookup(suffix ? text.slice(0, -SITE.length) : text);
    return found === null ? text : found + suffix;
  };

  /** Translates the sentence held by children [from, to) of a node. */
  function translateRun(parent, run) {
    // Icons and blank space at either end are not part of the sentence
    const real = (node) => hasLetters(words(node)) || (isText(node) && node.value.trim());
    const from = run.findIndex(real);
    if (from < 0) return run;
    const to = run.findLastIndex(real) + 1;
    const middle = run.slice(from, to);
    // A single tag around everything is looked at on its own
    if (middle.length === 1 && !isText(middle[0])) {
      walk(middle[0]);
      return run;
    }
    const { line, tags } = toLine(middle);
    const found = lookup(line);
    if (found === null) return run;
    const [before] = line.match(/^\s*/);
    const [after] = line.match(/\s*$/);
    return [...run.slice(0, from), ...fromLine(before + found + after, tags, parent), ...run.slice(to)];
  }

  function walk(node) {
    if (SKIP.has(node.nodeName) || kept(node)) return;
    for (const name of ATTRIBUTES) {
      const a = attr(node, name);
      const found = a && lookup(a.value);
      if (found) a.value = found;
    }
    // Lines a page's script shows later wait in data-text-… attributes
    for (const a of node.attrs ?? []) {
      if (a.name.startsWith('data-text-')) a.value = lookup(a.value) ?? a.value;
    }
    if (node.nodeName === 'title') {
      node.childNodes.forEach((child) => (child.value = translateTitle(child.value).replaceAll(SOFT_HYPHEN, '')));
      return;
    }
    if (node.nodeName === 'meta' && META.has((attr(node, 'name') ?? attr(node, 'property'))?.value)) {
      const content = attr(node, 'content');
      content.value = translateTitle(content.value).replaceAll(SOFT_HYPHEN, '');
      return;
    }

    const out = [];
    let run = [];
    const flush = () => {
      if (run.length) out.push(...(run.some((n) => isText(n) && hasLetters(n.value)) ? translateRun(node, run) : (run.forEach(walk), run)));
      run = [];
    };
    for (const child of node.childNodes ?? []) {
      if (isInline(child)) run.push(child);
      else {
        flush();
        walk(child);
        out.push(child);
      }
    }
    flush();
    if (node.childNodes) node.childNodes = out;
  }

  function links(node) {
    const href = node.nodeName === 'a' && !attr(node, 'data-keep') && attr(node, 'href');
    if (href) href.value = localPath(locale, href.value);
    node.childNodes?.forEach(links);
  }

  const page = parse(html);
  walk(page);
  links(page);
  return serialize(page);
}

/** Every line of a page that a translation needs, in reading order. */
export function linesOf(html) {
  const lines = new Set();
  translatePage(html, 'en', {}, (line) => lines.add(line));
  return [...lines];
}
