import { featuredPhotos } from './featured';

export interface Postcard {
  src: string; // front photo
  place?: string;
  date?: string;
  message?: string;
}

// Postcards for the mailbox in the garden. The photos from the front page strip are reused here;
// add more by pushing entries below (front photos in public/postcards/).
export const postcards: Postcard[] = [
  ...featuredPhotos.map((p) => ({ src: p.src, message: p.caption })),
];
