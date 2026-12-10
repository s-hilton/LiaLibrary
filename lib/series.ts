// Finding which series a book belongs to from its title, so books of one series can stand together
// on a bookcase. Pure functions only.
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

export type SeriesInfo = { key: string; number: number | null };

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

  // "The Fourth Pack Series" and "Fourth Pack" are one series.
  const key = squash(name.replace(/^the\s+/i, '').replace(/\s+(series|saga|trilogy|chronicles|cycle)$/i, ''));
  if (!key || /^\d+$/.test(key)) return null;
  return { key, number: Number.isFinite(number) ? number : null };
}

/**
 * The same books with each series gathered together, in series order, where its first book stands.
 * Books outside a series (or alone in theirs) keep their places.
 */
export function gatherSeries<T extends { title: string }>(books: T[]): T[] {
  const info = books.map((b) => seriesOf(b.title));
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
