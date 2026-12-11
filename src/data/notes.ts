import { entries, fill, noteFiles, parseFrontMatter, url } from './gallery';

export interface Note {
  title?: string;
  date?: string;
  text?: string;
  image?: string;
}

// Built from the .md files in src/gallery/notes/ (see the README there).
const pictures = entries('notes');

export const notes: Note[] = fill([], () =>
  Promise.all(
  noteFiles().map(async (f): Promise<Note> => {
    const { data, body } = parseFrontMatter(f.raw);
    const note: Note = {};
    let text = body.trim();
    let title = data.title;
    if (!title && !f.raw.trimStart().startsWith('---')) {
      const lines = text.split(/\r?\n/);
      const first = lines.findIndex((l) => l.trim());
      if (first >= 0) {
        title = lines[first].replace(/^#+\s*/, '').trim();
        text = lines.slice(first + 1).join('\n').trim();
      }
    }
    if (title) note.title = title;
    if (data.date) note.date = data.date;
    if (text) note.text = text;
    const want = (data.image ?? '').normalize('NFC').toLowerCase();
    const pic = (want && pictures.find((p) => p.file.toLowerCase() === want)) || pictures.find((p) => p.stem.toLowerCase() === f.stem.toLowerCase());
    if (data.image && !pic) console.warn(`\n[gallery] WARNING: notes/${f.file} refers to image "${data.image}" which is not in the notes folder.\n`);
    if (pic) {
      const src = await url(pic, 1200);
      if (src) note.image = src;
    }
    return note;
  }),
  ),
);
