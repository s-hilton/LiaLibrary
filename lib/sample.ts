import type { Book } from './types';

/** Placeholder books for design previews before your shelves have any. */
export const SAMPLE_BOOKS: Book[] = [
  'A Court of Ink', 'The Ivy Gate', 'Moth & Ember', 'Sixth Letter', 'The Glass Orchard', 'Small Gods of Rain',
  'Crown of Hollow', 'Night Library', 'Saltwater Vows', 'Wren', 'The Clockmaker’s Daughter', 'Ashes',
].map((title, i) => ({
  id: `sample-${i}`, title, author: '', edition: null, status: 'tbr', spice: null, spice_source: null, spice_checked_at: null, genre: null, rating: null, owned: false, signed: false, signed_where: null, multiple_copies: false, copy_count: null, copy_links: [], started_on: null, finished_on: null, total_pages: null,
  progress_page: null, progress_percent: null, progress_minutes: null, progress_time_kind: null, total_minutes: null, progress_updated_at: null, cover_url: null, cover_checked_at: null, source_key: null, release_date: null, release_manual: false, release_checked_at: null, release_noticed_at: null, release_popped: false, series: null, series_position: null, series_checked_at: null, sequel_awaited_at: null, sequel_checked_at: null, sequel_found: null, created_at: '', tagIds: [],
}));
