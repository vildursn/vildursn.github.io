import { captionFromName, entries, fill, textFor, url } from './gallery';

export interface Artwork {
  src: string;
  caption?: string;
}

export async function loadArtworks(folder: string): Promise<Artwork[]> {
  const list = await Promise.all(
    entries(folder).map(async (e) => {
      const src = await url(e);
      if (!src) return null;
      const caption = textFor(folder, e.stem) ?? captionFromName(e.stem);
      return caption ? { src, caption } : { src };
    }),
  );
  return list.filter((a): a is Artwork => a !== null);
}

// Built from the files in src/gallery/ceramics/ (see the README there).
export const artworks: Artwork[] = fill([], () => loadArtworks('ceramics'));
