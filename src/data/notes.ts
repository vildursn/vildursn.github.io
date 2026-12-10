export interface Note {
  title?: string;
  date?: string;
  text?: string;
  image?: string;
}

// Entries for the notebook in the garden, one page each. Images go in public/notes/.
export const notes: Note[] = [];
