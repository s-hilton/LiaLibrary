// Finding which series a book belongs to, so books of one series can stand together on a bookcase:
// from its series and series_position (looked up on Hardcover by lib/seriesFinder.ts, kept from an
// import, or typed in), else from its title. Pure functions only.
//
// Titles carry the series in a bracket at the end: "Order (Nightmare Misfits Book 3)",
// "Validus Vale Academy: Book One (Essence Bound Series 1)", "A Court of Thorns and Roses (…, #1)",
// or just "Sunshine (Cosmic Bonds)".

/** Words that make a bracket name a version of the book rather than its series. */
const VERSION_WORDS = /edition|deluxe|special|collector|anniversary|illustrated|signed|sprayed|exclusive|limited|annotated|hardcover|hardback|paperback|audio|ebook|kindle|bonus|omnibus|box(ed)? ?set|translation|\bnovel\b|\buk\b|\bus\b/i;

const WORD_NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NUM = String.raw`(\d+(?:\.\d+)?|${Object.keys(WORD_NUMBERS).join('|')})`;
/** Where a book sits in its series, at the end of a bracket or title: "Book 3", "#1", "Series 2", "Vol. 4". */
const POSITION = new RegExp(String.raw`[,:\s]*(?:#\s*|\b(?:book|vol(?:ume)?\.?|part|no\.?)\s*)${NUM}\s*$`, 'i');
const TRAILING_NUMBER = new RegExp(String.raw`\s+${NUM}\s*$`, 'i');

const toNumber = (s: string) => WORD_NUMBERS[s.toLowerCase()] ?? Number(s);

const squash = (s: string) => s.toLowerCase().replace(/&/g, ' and ').normalize('NFKD').replace(/[^a-z0-9]+/g, '');

/** `key` matches the same series however it's written; `name` is how this title writes it. */
export type SeriesInfo = { key: string; name: string; number: number | null };

/** The key a series name is matched by: "The Fourth Pack Series" and "Fourth Pack" are one series. */
export const seriesKey = (name: string) => squash(name.trim().replace(/^the\s+/i, '').replace(/\s+(series|saga|trilogy|chronicles|cycle)$/i, ''));

/** The series a title names, and the book's place in it if given; null when it names none. */
export function seriesOf(title: string): SeriesInfo | null {
  const m = title.trim().match(/^(.*?)\s*[([]([^()[\]]+)[)\]]\s*$/);
  if (!m) return null;
  const [, rest, note] = m;
  if (VERSION_WORDS.test(note)) return null;

  let name = note.trim();
  let number: number | null = null;
  const pos = name.match(POSITION) ?? (/\b(series|saga|trilogy|chronicles|cycle)\s+\S+$/i.test(name) ? name.match(TRAILING_NUMBER) : null);
  if (pos) {
    number = toNumber(pos[1]);
    name = name.slice(0, pos.index).trim();
  } else {
    // "Warrior Princess Assassin Book 3 (Braided Fate)": the place is in the title itself.
    const inTitle = rest.match(POSITION);
    if (inTitle) number = toNumber(inTitle[1]);
  }

  const key = seriesKey(name);
  if (!key || /^\d+$/.test(key)) return null;
  return { key, name: name.replace(/[,:\s]+$/, ''), number: Number.isFinite(number) ? number : null };
}

type SeriesFields = { title: string; series?: string | null; series_position?: number | null };

/** A book's series: the one saved for it, else the one its title names. */
export function bookSeries(b: SeriesFields): SeriesInfo | null {
  const key = b.series ? seriesKey(b.series) : '';
  if (key) return { key, name: b.series!.trim(), number: b.series_position ?? seriesOf(b.title)?.number ?? null };
  return seriesOf(b.title);
}

/**
 * The same books with each series gathered together, in series order, where its first book stands.
 * Books outside a series (or alone in theirs) keep their places.
 */
export function gatherSeries<T extends SeriesFields>(books: T[]): T[] {
  const info = books.map(bookSeries);
  const members = new Map<string, number[]>();
  info.forEach((s, i) => s && members.set(s.key, [...(members.get(s.key) ?? []), i]));

  const placed = new Set<number>();
  const out: T[] = [];
  books.forEach((b, i) => {
    if (placed.has(i)) return;
    const group = info[i] ? members.get(info[i]!.key)! : [i];
    // Numbered books in order; unnumbered ones after them, in the order they were.
    const order = [...group].sort((a, c) => (info[a]?.number ?? Infinity) - (info[c]?.number ?? Infinity) || a - c);
    for (const j of order) {
      placed.add(j);
      out.push(books[j]);
    }
  });
  return out;
}
