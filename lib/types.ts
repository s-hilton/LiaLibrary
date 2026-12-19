/** Your own bookcases: up to three, each with a name you choose. */
export const CUSTOM_SHELVES = ['custom', 'custom2', 'custom3'] as const;
export type CustomShelf = (typeof CUSTOM_SHELVES)[number];
export type BookStatus = 'tbr' | 'reading' | 'read' | 'dnf' | CustomShelf;
export type ShelfKey = 'read' | 'tbr' | 'dnf' | CustomShelf;

export type Book = {
  id: string;
  title: string;
  author: string;
  /** A particular version ("Special edition", "Audiobook"); copies with different editions may share a bookcase. */
  edition: string | null;
  status: BookStatus;
  spice: number | null;
  /** Where the spice level came from: Readark, an AI estimate, or null when you set it. */
  spice_source: 'readark' | 'ai' | null;
  /** When spice was last looked for and none found. */
  spice_checked_at: string | null;
  genre: string | null;
  rating: number | null; // 0.5–5 stars, in half-star steps
  owned: boolean;
  signed: boolean;
  /** Where it was signed, if you said. */
  signed_where: string | null;
  /** You have more than one copy. */
  multiple_copies: boolean;
  /** How many copies, if you said (2 or more). */
  copy_count: number | null;
  /** Links for the copies: shop pages, photos, anything. */
  copy_links: string[];
  /** The day you started reading it (set when it goes onto Currently Reading; blank for imports). */
  started_on: string | null; // YYYY-MM-DD
  finished_on: string | null; // YYYY-MM-DD
  total_pages: number | null;
  progress_page: number | null;
  progress_percent: number | null;
  /** Progress as time (audiobooks, or going by the clock): minutes left to go, or minutes in. */
  progress_minutes: number | null;
  progress_time_kind: 'left' | 'elapsed' | null;
  /** How long the whole book is, in minutes, if you said: turns time into a percentage. */
  total_minutes: number | null;
  progress_updated_at: string | null;
  cover_url: string | null;
  /** When a cover was last looked for and none found. */
  cover_checked_at: string | null;
  source_key: string | null;
  /** When it was or will be released: '2027', '2027-03' or '2027-03-04' (lib/releases.ts). */
  release_date: string | null;
  /** You typed the release date yourself, so the background lookup leaves it alone. */
  release_manual: boolean;
  /** When the release date was last looked up (also when none was found). */
  release_checked_at: string | null;
  /** When the app first saw a book you were waiting for come out. */
  release_noticed_at: string | null;
  /** You popped its "out now" bubble in the podium room. */
  release_popped: boolean;
  /** The series it's in, e.g. "A Court of Thorns and Roses"; null when none (or not known yet). */
  series: string | null;
  /** Its number in that series (1, 2, 2.5…), if known. */
  series_position: number | null;
  /** When the series was looked up (lib/seriesFinder.ts), or set by hand or by an import; null: not yet. */
  series_checked_at: string | null;
  /** You said another book is to come after this one: the app keeps an eye out for it (lib/sequelFinder.ts). */
  sequel_awaited_at: string | null;
  /** When the catalogues were last asked about the next book. */
  sequel_checked_at: string | null;
  /** The next book, once a catalogue lists it. */
  sequel_found: SequelFound | null;
  created_at: string;
  tagIds: string[];
};

/** The book that comes next, as a catalogue (Hardcover) lists it. */
export type SequelFound = {
  title: string;
  author: string;
  /** '2027', '2027-03' or '2027-03-04'; null if not dated yet. */
  released: string | null;
  cover: string | null;
  series: string | null;
  position: number | null;
  /** The source_key it gets when added to your library. */
  key: string;
};

export type Tag = { id: string; name: string };

export type Library = {
  user_id: string;
  name: string;
  username: string;
  design: Partial<import('./design').Design>;
  custom_shelf_name: string | null;
  custom_shelf_name_2: string | null;
  custom_shelf_name_3: string | null;
  current_book_id: string | null;
  /** When the walkthrough was finished or skipped; null for a new library, so it plays once. */
  tour_seen_at?: string | null;
  /** Days in a row with reading logged (lib/streak.ts), and the last of them ('YYYY-MM-DD'). */
  streak_count?: number;
  streak_day?: string | null;
};

export const SHELF_STATUS: Record<ShelfKey, BookStatus> = {
  read: 'read',
  tbr: 'tbr',
  dnf: 'dnf',
  custom: 'custom',
  custom2: 'custom2',
  custom3: 'custom3',
};

/** The column holding each of your own bookcases' names. */
export const CUSTOM_SHELF_COLUMN = {
  custom: 'custom_shelf_name',
  custom2: 'custom_shelf_name_2',
  custom3: 'custom_shelf_name_3',
} as const satisfies Record<CustomShelf, keyof Library>;
