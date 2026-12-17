// Builds the press kit zip from the files in src/assets/press, so it never drifts from the press page.
import { readFile, readdir } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import sharp from 'sharp';
import type { APIRoute } from 'astro';
import { TRAILER_URL, about, business, description, disclaimer, facts, features, links, stats, tagline, usage } from '../../data/press';

const root = 'Pro Footballer Life Press Kit';
const press = 'src/assets/press';
const store = 'src/assets/site/store';

// In-game screens with no captions, from the store screenshots
const screens = ['match-engine', 'match-one-two', 'training', 'life', 'country', 'shopping', 'trophy-room'];

function factSheet(site: URL) {
  const pad = Math.max(...facts.map(([k]) => k.length)) + 2;
  return [
    'PRO FOOTBALLER LIFE',
    tagline,
    '',
    'FACTS',
    ...facts.map(([k, v]) => `${`${k}:`.padEnd(pad)}${v}`),
    '',
    stats.map(([n, l]) => `${n} ${l.toLowerCase()}`).join(', '),
    '',
    'DESCRIPTION',
    ...description.flatMap((p) => [p, '']),
    'FEATURES',
    ...features.map(([title, text]) => `- ${title}. ${text}`),
    '',
    'FREE TO PLAY',
    business,
    '',
    'TRAILER',
    new URL(TRAILER_URL, site).href,
    '',
    'LINKS',
    ...links.map(([k, v]) => `${k}: ${v}`),
    '',
    'ABOUT HALF LANTERN',
    about,
    '',
    'USING THESE ASSETS',
    usage,
    '',
    disclaimer,
    '',
  ].join('\r\n');
}

// A zip with every file stored as-is: the images are compressed already
function zip(files: [string, Uint8Array][]) {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  // 14 December 2026, so the same files always give the same zip
  const date = ((2026 - 1980) << 9) | (12 << 5) | 14;

  for (const [name, data] of files) {
    const path = Buffer.from(`${root}/${name}`);
    const crc = crc32(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x0800, 6); // UTF-8 names
    header.writeUInt16LE(date, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(path.length, 26);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(date, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(path.length, 28);
    entry.writeUInt32LE(offset, 42);

    parts.push(header, path, data);
    central.push(entry, path);
    offset += header.length + path.length + data.length;
  }

  const size = central.reduce((sum, b) => sum + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...central, end]);
}

export const GET: APIRoute = async ({ site }) => {
  const file = (path: string) => readFile(path);
  const shots = (await readdir(`${press}/screenshots`)).filter((f) => f.endsWith('.jpg')).sort();

  const files: [string, Uint8Array][] = [
    ['Fact Sheet.txt', Buffer.from(factSheet(site!))],
    ['Logos/Pro Footballer Life Logo.png', await file(`${press}/logo.png`)],
    ['Logos/Half Lantern Logo (for dark backgrounds).png', await file(`${press}/half-lantern-logo.png`)],
    ['Icon/Pro Footballer Life Icon 1024.png', await file(`${press}/icon.png`)],
    ['Key Art/Key Art 5244x2950.jpg', await file(`${press}/key-art.jpg`)],
    ['Key Art/Key Art Wide 3840x1646.jpg', await file(`${press}/key-art-wide.jpg`)],
    ['Key Art/Banner 1024x500.jpg', await file(`${press}/feature-graphic.jpg`)],
    ...(await Promise.all(shots.map(async (f): Promise<[string, Uint8Array]> => [`Screenshots/Store/${f}`, await file(`${press}/screenshots/${f}`)]))),
    ...(await Promise.all(screens.map(async (s): Promise<[string, Uint8Array]> => [`Screenshots/In-Game/${s}.png`, await sharp(`${store}/${s}.webp`).png().toBuffer()]))),
  ];

  return new Response(zip(files), { headers: { 'Content-Type': 'application/zip' } });
};
