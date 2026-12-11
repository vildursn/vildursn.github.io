import { entries, fill, parsePostcardName, textFor, url } from './gallery';

export interface Postcard {
  src: string; // front photo
  place?: string;
  date?: string;
  message?: string;
}

// Built from the files in src/gallery/postcards/ (see the README there).
export const postcards: Postcard[] = fill([], async () => {
  const cards = await Promise.all(
    entries('postcards').map(async (e) => {
      const src = await url(e);
      if (!src) return null;
      const card: Postcard = { src, ...parsePostcardName(e.stem) };
      const message = textFor('postcards', e.stem);
      if (message) card.message = message;
      return card;
    }),
  );
  return cards.filter((c): c is Postcard => c !== null);
});
