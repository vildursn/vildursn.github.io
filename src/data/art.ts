import { captionFromName, entries, fill, sized, textFor, type Sized } from './gallery';

export interface Artwork extends Sized {
  caption?: string;
}

export async function loadArtworks(folder: string): Promise<Artwork[]> {
  const list = await Promise.all(
    entries(folder).map(async (e) => {
      const img = await sized(e);
      if (!img) return null;
      const caption = textFor(folder, e.stem) ?? captionFromName(e.stem);
      return caption ? { ...img, caption } : img;
    }),
  );
  return list.filter((a): a is Artwork => a !== null);
}

// Built from the files in src/gallery/ceramics/ (see the README there).
export const artworks: Artwork[] = fill([], () => loadArtworks('ceramics'));
