// Visiting a friend's library: the podium room and bookcases show their library instead of yours,
// read only (see app/friend/[id].tsx).
import type { ReactNode } from 'react';

import type { Design } from './design';
import type { Book, Library } from './types';

export type Visit = {
  /** Whose library: keeps their bookcases' scroll and zoom apart from yours. */
  id: string;
  library: Library;
  books: Book[];
  design: Design;
  /**
   * Tapping one of their books shows its details (nothing opens to change it); `fromShelf` when
   * its cover was tapped on a bookshelf, which also shows its synopsis.
   */
  onBookPress: (book: Book, fromShelf?: boolean) => void;
  /** The bar across the top while visiting, in place of your own. */
  topBar: ReactNode;
};

/** The books someone is reading, most recently read first, as their podium shows them. */
export const readingNow = (books: Book[]) =>
  books
    .filter((b) => b.status === 'reading')
    .sort((a, b) => (b.progress_updated_at ?? b.created_at).localeCompare(a.progress_updated_at ?? a.created_at));
