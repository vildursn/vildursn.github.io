import { getImage } from 'astro:assets';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const IMG = /\.(jpe?g|png|webp|avif|gif)$/i;
const TXT = /\.(txt|md)$/i;

const images = import.meta.glob<ImageMetadata>(
  '/src/gallery/**/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,AVIF,GIF}',
  { eager: true, import: 'default' },
);
const texts = import.meta.glob<string>('/src/gallery/**/*.{txt,md,TXT,MD}', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const nfc = (s: string) => s.normalize('NFC');
const warned: Set<string> = ((globalThis as any).__galleryWarned ??= new Set<string>());
const warn = (msg: string) => {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(`\n[gallery] WARNING: ${msg}\n`);
};

const pending: Promise<unknown>[] = [];
// Image processing can't run while a module is still loading, so the data arrays are filled in
// the background; pages await this once before reading them.
export const galleryReady = () => Promise.all(pending);
export function fill<T>(target: T[], build: () => Promise<T[]>): T[] {
  pending.push(build().then((items) => void target.push(...items)));
  return target;
}

export interface Entry {
  folder: string;
  file: string;
  stem: string;
  meta: ImageMetadata;
}

const ignored = (name: string) => name.startsWith('.') || name.startsWith('_') || /^readme(\.|$)/i.test(name);
const stemOf = (name: string) => name.replace(/\.[^.]+$/, '');
const natural = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });

function files(folder: string) {
  let all: string[] = [];
  try {
    all = readdirSync(join(process.cwd(), 'src', 'gallery', folder));
  } catch {
    warn(`folder src/gallery/${folder} is missing`);
  }
  for (const f of all) {
    if (ignored(f)) continue;
    if (/\.(heic|heif)$/i.test(f)) warn(`${folder}/${f} is HEIC, which browsers cannot show. Export it as JPG and upload that instead. Skipped.`);
    else if (!IMG.test(f) && !TXT.test(f)) warn(`${folder}/${f} is not a supported file type (use jpg, png, webp, gif, avif, or txt/md). Skipped.`);
  }
}

export function entries(folder: string): Entry[] {
  files(folder);
  const prefix = `/src/gallery/${folder}/`;
  return Object.entries(images)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, meta]) => ({ folder, file: nfc(k.slice(prefix.length)), stem: nfc(stemOf(k.slice(prefix.length))), meta }))
    .filter((e) => !ignored(e.file))
    .sort((a, b) => natural(a.file, b.file));
}

export function textFor(folder: string, stem: string, exts = ['txt', 'md']): string | undefined {
  const prefix = `/src/gallery/${folder}/`;
  for (const [k, v] of Object.entries(texts)) {
    if (!k.startsWith(prefix)) continue;
    const name = nfc(k.slice(prefix.length));
    if (nfc(stemOf(name)).toLowerCase() === stem.toLowerCase() && exts.includes(name.split('.').pop()!.toLowerCase())) return v.trim();
  }
}

export function noteFiles(): { file: string; stem: string; raw: string }[] {
  const prefix = '/src/gallery/notes/';
  return Object.entries(texts)
    .filter(([k]) => k.startsWith(prefix) && /\.md$/i.test(k))
    .map(([k, raw]) => ({ file: nfc(k.slice(prefix.length)), stem: nfc(stemOf(k.slice(prefix.length))), raw }))
    .filter((n) => !ignored(n.file))
    .sort((a, b) => natural(a.file, b.file));
}

export async function url(e: Entry, width = 1600): Promise<string> {
  try {
    if (/\.gif$/i.test(e.file)) return e.meta.src;
    const img = await getImage({ src: e.meta, width: Math.min(width, e.meta.width), format: 'webp', quality: 80 });
    return img.src;
  } catch (err) {
    warn(`${e.folder}/${e.file} could not be processed (${(err as Error).message}). Skipped.`);
    return '';
  }
}

export interface Sized {
  src: string;
  thumb: string;
  display: string;
  width: number;
  height: number;
}

export async function sized(e: Entry): Promise<Sized | null> {
  const [src, display, thumb] = await Promise.all([url(e), url(e, 1200), url(e, 480)]);
  if (!src) return null;
  return { src, display, thumb, width: e.meta.width, height: e.meta.height };
}

const ORDER = /^(\d{4}-\d{2}-\d{2}|\d{1,4})(?=[_\- ]|$)[_\- ]*/;
const CAMERA = /^(IMG|DSC|DSCF|PXL|MVIMG|PHOTO|IMAGE|BILDE)[_\- ]?[\d_\-]*$/i;

export function captionFromName(stem: string): string | undefined {
  let s = stem.replace(ORDER, '').trim();
  if (!s || CAMERA.test(s) || /^[\d_\- ]+$/.test(s)) return;
  s = s.replace(/_/g, ' ');
  if (!s.includes(' ')) s = s.replace(/-/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s.charAt(0).toLocaleUpperCase() + s.slice(1);
}

export function parsePostcardName(stem: string): { date?: string; place?: string; message?: string } {
  const parts = stem.split('_').map((p) => p.trim());
  let date: string | undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(parts[0])) date = parts.shift();
  else if (/^\d{1,3}$/.test(parts[0])) parts.shift();
  const rest = parts.filter(Boolean);
  const out: { date?: string; place?: string; message?: string } = {};
  if (date) out.date = date;
  if (rest.length >= 2) {
    out.place = rest[0];
    out.message = rest.slice(1).join(' ');
  } else if (rest.length === 1) {
    if (rest[0].includes(' ')) out.message = rest[0];
    else if (date) out.place = rest[0];
  }
  return out;
}

export function parseFrontMatter(raw: string): { data: Record<string, string>; body: string } {
  const m = raw.replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_-]+)\s*:\s*(.*)$/);
    if (kv) data[kv[1].toLowerCase()] = kv[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { data, body: m[2] };
}
