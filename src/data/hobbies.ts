import { fill } from './gallery';
import { loadArtworks, type Artwork } from './art';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

// Built from the files in src/gallery/hobbies/<season>/ (see the README there).
export const hobbies: Record<(typeof SEASONS)[number], Artwork[]> = Object.fromEntries(
  SEASONS.map((s) => [s, fill([], () => loadArtworks(`hobbies/${s}`))]),
) as Record<(typeof SEASONS)[number], Artwork[]>;
