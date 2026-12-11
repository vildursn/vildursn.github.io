import { fill } from './gallery';
import { loadArtworks, type Artwork } from './art';

// Built from the files in src/gallery/watercolours/ (see the README there).
export const watercolours: Artwork[] = fill([], () => loadArtworks('watercolours'));
