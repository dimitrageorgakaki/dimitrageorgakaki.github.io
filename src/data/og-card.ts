// Draws the 1200x630 link-preview picture of a blog post. A post with `image` in its front matter
// uses that file from src/assets/blog/; otherwise a card with the post's title is generated.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import opentype, { type Font } from 'opentype.js';
import sharp from 'sharp';
import { site } from './site';

const W = 1200;
const H = 630;
const MARGIN = 90;
// The light theme colours from src/styles/tokens.css
const paper = '#f5f7fb';
const ink = '#1a1d24';
const muted = '#5b6370';
const accent = '#1f5fd1';

// Text is turned into shapes with the bundled font, so the card looks the same on every machine.
let fontPromise: Promise<Font> | undefined;
const loadFont = () =>
  (fontPromise ??= readFile(resolve('node_modules/@fontsource/comic-neue/files/comic-neue-latin-700-normal.woff')).then((b) =>
    opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer),
  ));

function wrap(font: Font, text: string, size: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && font.getAdvanceWidth(next, size) <= W - 2 * MARGIN) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

async function titleCard(title: string): Promise<Buffer> {
  const font = await loadFont();
  const missing = [...title].filter((c) => c.trim() && font.charToGlyphIndex(c) === 0);
  if (missing.length) {
    throw new Error(`The title card font cannot draw "${missing.join('')}" in "${title}". Change the title or set "image" on the post.`);
  }

  // Use the largest size at which the title fits.
  const fits = (size: number) => {
    const lines = wrap(font, title, size);
    return lines.length * size * 1.2 <= 360 && lines.every((l) => font.getAdvanceWidth(l, size) <= W - 2 * MARGIN);
  };
  let size = 84;
  while (size > 36 && !fits(size)) size -= 4;

  const draw = (text: string, x: number, y: number, s: number, fill: string) =>
    `<path fill="${fill}" d="${font.getPath(text, x, y, s).toPathData(2)}"/>`;
  const lines = wrap(font, title, size);
  const top = 90 + (360 - lines.length * size * 1.2) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${paper}"/>
    <rect width="${W}" height="16" fill="${accent}"/>
    ${lines.map((l, i) => draw(l, MARGIN, top + i * size * 1.2 + size * 0.9, size, ink)).join('')}
    <rect x="${MARGIN}" y="492" width="120" height="8" rx="4" fill="${accent}"/>
    ${draw(site.name, MARGIN, 560, 36, muted)}
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

// Your own picture is fitted inside the frame, never cropped; spare space gets the paper colour.
async function ownPicture(file: string): Promise<Buffer> {
  return sharp(resolve('src/assets/blog', file))
    .rotate()
    .resize({ width: W, height: H, fit: 'contain', background: paper })
    .flatten({ background: paper })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}

export const ogCard = (title: string, image?: string) => (image ? ownPicture(image) : titleCard(title));
