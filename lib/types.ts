export type BookStatus = 'tbr' | 'reading' | 'read' | 'dnf' | 'custom';
export type ShelfKey = 'read' | 'tbr' | 'dnf' | 'custom';

export type Book = {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  spice: number | null;
  genre: string | null;
  rating: number | null; // 0.5–5 stars, in half-star steps
  owned: boolean;
  finished_on: string | null; // YYYY-MM-DD
  total_pages: number | null;
  progress_page: number | null;
  progress_percent: number | null;
  progress_updated_at: string | null;
  cover_url: string | null;
  source_key: string | null;
  created_at: string;
  tagIds: string[];
};

export type Tag = { id: string; name: string };

export type Library = {
  user_id: string;
  name: string;
  username: string;
  design: Partial<import('./design').Design>;
  custom_shelf_name: string | null;
  current_book_id: string | null;
};

export const SHELF_STATUS: Record<ShelfKey, BookStatus> = {
  read: 'read',
  tbr: 'tbr',
  dnf: 'dnf',
  custom: 'custom',
};
