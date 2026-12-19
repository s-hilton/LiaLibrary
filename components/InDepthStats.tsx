// The In Depth part of the stats page, laid out as a reading-stats dashboard: headline numbers,
// then a card per chart (books per month or how your shelves split, genres, ratings in half
// stars, book lengths, tags and spice), for the books you finished this year or your whole library.
//
// Charts follow one system: thin marks with 4px rounded ends on a shared baseline, 2px gaps
// between fills, every figure printed in text (never colour alone), and a fixed colour per
// genre or shelf so switching between "this year" and "whole library" never repaints one.
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ReadingCalendar } from '@/components/ReadingCalendar';
import { Body, Chip, ChipRow, formatRating, Icon, type IconName, Stars, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { bookBreakdown, customShelves, daysLabel, finishedIn, readingTimes, shelfLabel, tally, type Tally } from '@/lib/queries';
import type { Book, BookStatus } from '@/lib/types';

// Categorical colours, in a fixed order checked for colour-blind separation on the parchment.
const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'];
const STAR = '#e0a526';
const FLAME = '#e2561f';
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TOP_GENRES = 5; // the rest fold into "Other"

function Card({ title, note, right, children }: { title: string; note?: string; right?: ReactNode; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: shade(p.paper, -0.03), borderColor: shade(p.paper, -0.1) }]}>
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, { color: p.paperInk }]}>{title}</Text>
        {right}
      </View>
      {children}
      {!!note && <Text style={[styles.note, { color: p.paperInk }]}>{note}</Text>}
    </View>
  );
}

function StatTile({ value, label, icon }: { value: string; label: string; icon: ReactNode }) {
  const p = usePalette();
  return (
    <View style={[styles.tile, { backgroundColor: shade(p.paper, -0.03), borderColor: shade(p.paper, -0.1) }]} accessibilityLabel={`${label}: ${value}`}>
      {icon}
      <Text style={[styles.tileValue, { color: p.paperInk }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={[styles.tileLabel, { color: p.paperInk }]} numberOfLines={2}>{label}</Text>
    </View>
  );
}

/** Vertical bars on one baseline, each with its count above and its label below. */
function Columns({ data, color, height = 96 }: { data: { key: string; label: ReactNode; count: number; name: string }[]; color: string; height?: number }) {
  const p = usePalette();
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <View>
      <View style={[styles.columns, { height: height + 18, borderBottomColor: shade(p.paper, -0.18) }]}>
        {data.map((d) => (
          <View key={d.key} style={styles.column} accessible accessibilityLabel={`${d.name}: ${d.count}`}>
            {d.count > 0 && <Text style={[styles.columnCount, { color: p.paperInk }]}>{d.count}</Text>}
            <View style={[styles.columnBar, { height: d.count ? Math.max(3, (d.count / max) * height) : 0, backgroundColor: color }]} />
          </View>
        ))}
      </View>
      <View style={styles.columnLabels}>
        {data.map((d) => (
          <View key={d.key} style={styles.column}>
            {typeof d.label === 'string' ? <Text style={[styles.columnLabel, { color: p.paperInk }]}>{d.label}</Text> : d.label}
          </View>
        ))}
      </View>
    </View>
  );
}

/** One whole split into parts: a thin segmented bar, then a row per part with its figures. */
function Split({ parts }: { parts: { label: string; count: number; color: string }[] }) {
  const p = usePalette();
  const total = parts.reduce((sum, x) => sum + x.count, 0) || 1;
  const shown = parts.filter((x) => x.count > 0);
  return (
    <View>
      <View style={styles.split} accessible accessibilityLabel={shown.map((x) => `${x.label} ${Math.round((x.count / total) * 100)}%`).join(', ')}>
        {shown.map((x) => (
          <View key={x.label} style={{ flex: x.count, backgroundColor: x.color, borderRadius: 4 }} />
        ))}
      </View>
      {shown.map((x) => (
        <View key={x.label} style={styles.legendRow}>
          <View style={[styles.swatch, { backgroundColor: x.color }]} />
          <Text style={[styles.legendName, { color: p.paperInk }]} numberOfLines={1}>{x.label}</Text>
          <Text style={[styles.legendCount, { color: p.paperInk }]}>{x.count}</Text>
          <Text style={[styles.legendShare, { color: p.paperInk }]}>{Math.round((x.count / total) * 100)}%</Text>
        </View>
      ))}
    </View>
  );
}

/** Ranked bars: a name, a bar and a count per row, bars sharing one start line. */
function Ranked({ list, color, max: limit = 8 }: { list: Tally[]; color: string; max?: number }) {
  const p = usePalette();
  const rows = list.slice(0, limit);
  const top = Math.max(1, ...rows.map((t) => t.count));
  return (
    <View>
      {rows.map((t) => (
        <View key={t.label} style={styles.rankRow} accessible accessibilityLabel={`${t.label}: ${t.count}`}>
          <Text style={[styles.rankName, { color: p.paperInk }]} numberOfLines={1}>{t.label}</Text>
          <View style={styles.rankTrack}>
            <View style={[styles.rankBar, { width: `${(t.count / top) * 100}%`, backgroundColor: color }]} />
          </View>
          <Text style={[styles.rankCount, { color: p.paperInk }]}>{t.count}</Text>
        </View>
      ))}
      {list.length > limit && <Text style={[styles.note, { color: p.paperInk }]}>And {list.length - limit} more.</Text>}
    </View>
  );
}

/** How long finished books took, from their start and finish dates. */
function ReadingTime({ books, scope, year }: { books: Book[]; scope: 'year' | 'all'; year: number }) {
  const p = usePalette();
  const t = useMemo(() => readingTimes(books), [books]);
  const [all, setAll] = useState(false);
  if (!t.timed.length) {
    return (
      <Card title="How long books took">
        <Body muted>Books get a start date when you move them to Currently Reading. Finish one and how long it took shows here.</Body>
      </Card>
    );
  }
  const avg = t.averageDays!;
  const top = Math.max(...t.timed.map((x) => x.days));
  const missing = books.filter((b) => b.status === 'read').length - t.timed.length;
  return (
    <Card
      title="How long books took"
      note={missing > 0 ? `${missing} finished ${missing === 1 ? 'book has' : 'books have'} no start date (imported, or finished before start dates were kept).` : undefined}>
      <View style={styles.tiles}>
        <StatTile value={avg < 10 ? avg.toFixed(1) : String(Math.round(avg))} label="days per book, on average" icon={<Icon name="timer-sand" size={20} color={p.accent} />} />
        <StatTile value={t.pagesPerDay != null ? String(Math.round(t.pagesPerDay)) : '–'} label="pages a day" icon={<Icon name="file-document-outline" size={20} color={p.accent} />} />
      </View>
      {t.fastest && (
        <Text style={[styles.timeLine, { color: p.paperInk }]}>
          <Text style={{ fontWeight: '700' }}>Fastest: </Text>
          {t.fastest.book.title} · {daysLabel(t.fastest.days)}
        </Text>
      )}
      {t.slowest && t.slowest.book.id !== t.fastest?.book.id && (
        <Text style={[styles.timeLine, { color: p.paperInk }]}>
          <Text style={{ fontWeight: '700' }}>Longest: </Text>
          {t.slowest.book.title} · {daysLabel(t.slowest.days)}
        </Text>
      )}
      <Text style={[styles.timeHead, { color: p.paperInk }]}>{scope === 'year' ? `Finished in ${year}` : 'Most recently finished'}</Text>
      {(all ? t.timed : t.timed.slice(0, 10)).map((x) => (
        <View key={x.book.id} style={styles.rankRow} accessible accessibilityLabel={`${x.book.title}: ${daysLabel(x.days)}`}>
          <Text style={[styles.rankName, { color: p.paperInk }]} numberOfLines={1}>{x.book.title}</Text>
          <View style={styles.rankTrack}>
            <View style={[styles.rankBar, { width: `${Math.max(4, (x.days / top) * 100)}%`, backgroundColor: p.accent }]} />
          </View>
          <Text style={[styles.timeDays, { color: p.paperInk }]}>{daysLabel(x.days)}</Text>
        </View>
      ))}
      {t.timed.length > 10 && (
        <Pressable onPress={() => setAll((v) => !v)} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.more, { color: p.accent }]}>{all ? 'Show fewer' : `Show all ${t.timed.length}`}</Text>
        </Pressable>
      )}
    </Card>
  );
}

export function InDepthStats() {
  const { books, tags, library } = useLibrary();
  const p = usePalette();
  const year = new Date().getFullYear();
  const [scope, setScope] = useState<'year' | 'all'>('year');
  const tagNames = useMemo(() => new Map(tags.map((t) => [t.id, t.name])), [tags]);
  const shown = useMemo(() => (scope === 'year' ? finishedIn(books, year) : books), [scope, books, year]);
  const s = useMemo(() => bookBreakdown(shown, tagNames), [shown, tagNames]);

  // Genre colours come from the whole library, so they stay put when you switch scope.
  const genreColor = useMemo(() => {
    const top = tally(books, (b) => (b.genre ? [b.genre] : []), '').filter((t) => t.label).slice(0, TOP_GENRES);
    return new Map(top.map((t, i) => [t.label, SERIES[i]]));
  }, [books]);
  const genreParts = useMemo(() => {
    const parts: { label: string; count: number; color: string }[] = [];
    let other = 0;
    let none = 0;
    for (const g of s.genres) {
      if (g.label === 'No genre') none = g.count;
      else if (genreColor.has(g.label)) parts.push({ ...g, color: genreColor.get(g.label)! });
      else other += g.count;
    }
    // Keep the colours in their fixed order along the bar, the order checked for colour blindness.
    parts.sort((a, b) => SERIES.indexOf(a.color) - SERIES.indexOf(b.color));
    if (other) parts.push({ label: 'Other genres', count: other, color: shade(p.paper, -0.35) });
    if (none) parts.push({ label: 'No genre', count: none, color: shade(p.paper, -0.18) });
    return parts;
  }, [s.genres, genreColor, p.paper]);

  // Read, reading, TBR, DNF, then your own bookcases (a seventh colour for a third one of yours).
  const shelfOrder: BookStatus[] = ['read', 'reading', 'tbr', 'dnf', ...customShelves(library).map((c) => c.shelf)];
  const shelfParts = shelfOrder.map((st, i) => ({
    label: shelfLabel(st, library),
    count: shown.filter((b) => b.status === st).length,
    color: SERIES[i] ?? '#8a5cd8',
  }));

  const scopeChips = (
    <ChipRow>
      <Chip label={`Finished in ${year}`} icon="calendar-check" selected={scope === 'year'} onPress={() => setScope('year')} />
      <Chip label="Whole library" icon="bookshelf" selected={scope === 'all'} onPress={() => setScope('all')} />
    </ChipRow>
  );

  const calendar = (
    <Card title={scope === 'year' ? `What you read, day by day in ${year}` : 'What you read, any month'}>
      <ReadingCalendar books={books} scope={scope} colors={SERIES} />
    </Card>
  );

  if (s.total === 0) {
    return (
      <View style={styles.wrap}>
        {scopeChips}
        <Body muted style={{ marginTop: 12 }}>
          {scope === 'year' ? `Finish a book in ${year} and its stats will show here.` : 'Add some books and their stats will show here.'}
        </Body>
        {calendar}
      </View>
    );
  }

  const tileIcon = (name: IconName, color: string) => <Icon name={name} size={20} color={color} />;
  const ratedCount = s.total - s.unrated;

  return (
    <View style={styles.wrap}>
      {scopeChips}

      <View style={styles.tiles}>
        <StatTile value={String(s.total)} label={scope === 'year' ? `books finished in ${year}` : 'books in your library'} icon={tileIcon('book-open-page-variant', p.accent)} />
        <StatTile value={s.pages ? s.pages.toLocaleString() : '–'} label={scope === 'year' ? 'pages read' : 'pages on your shelves'} icon={tileIcon('file-document-outline', p.accent)} />
        <StatTile value={s.averageRating != null ? s.averageRating.toFixed(2) : '–'} label="average rating" icon={tileIcon('star', STAR)} />
        <StatTile value={s.averagePages != null ? String(s.averagePages) : '–'} label="pages per book" icon={tileIcon('ruler', p.accent)} />
      </View>

      {scope === 'year' ? (
        <Card title={`Books finished each month of ${year}`}>
          <Columns color={p.accent} data={s.byMonth.map((count, m) => ({ key: String(m), label: MONTHS[m], count, name: MONTH_NAMES[m] }))} />
        </Card>
      ) : (
        <Card title="Your library by shelf">
          <Split parts={shelfParts} />
        </Card>
      )}

      <ReadingTime books={shown} scope={scope} year={year} />

      {calendar}

      <Card title="Genres" note={s.genres.some((g) => g.label === 'No genre') ? 'Set a genre on a book from its page, with Edit details.' : undefined}>
        <Split parts={genreParts} />
      </Card>

      <Card
        title="Ratings"
        right={s.averageRating != null && (
          <View style={styles.avg}>
            <Stars value={Math.round(s.averageRating * 2) / 2} size={14} />
            <Text style={[styles.avgText, { color: p.paperInk }]}>{s.averageRating.toFixed(2)}</Text>
          </View>
        )}
        note={`${ratedCount} of ${s.total} rated.${s.unrated ? ' Rate a book from its page, with Edit details.' : ''}`}>
        <Columns
          color={STAR}
          data={s.ratings.map((r) => ({
            key: String(r.step),
            name: `${formatRating(r.step)} stars`,
            count: r.count,
            label: (
              <View style={styles.starLabel}>
                <Text style={[styles.columnLabel, { color: p.paperInk }]}>{formatRating(r.step)}</Text>
                {Number.isInteger(r.step) && <Icon name="star" size={9} color={STAR} />}
              </View>
            ),
          }))}
        />
      </Card>

      <Card title="Book length">
        <Ranked list={s.lengths.filter((l) => l.count > 0 || l.label !== 'No page count')} color={p.accent} />
      </Card>

      <Card title="Tags">
        {s.tags.length === 1 && s.tags[0].label === 'No tags' ? <Body muted>None of these books have tags yet.</Body> : <Ranked list={s.tags.filter((t) => t.label !== 'No tags')} color={shade(p.accent, 0.15)} />}
      </Card>

      <Card title="Spice" note={s.noSpice ? `${s.noSpice} with no spice level set.` : undefined}>
        <Columns
          color={FLAME}
          height={72}
          data={s.spice.map((r) => ({
            key: String(r.level),
            name: r.level ? `${r.level} flames` : 'No spice',
            count: r.count,
            label: (
              <View style={styles.starLabel}>
                <Text style={[styles.columnLabel, { color: p.paperInk }]}>{r.level}</Text>
                {r.level > 0 && <Icon name="fire" size={9} color={FLAME} />}
              </View>
            ),
          }))}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14, gap: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', borderWidth: 1, borderRadius: 12, padding: 12, gap: 2 },
  tileValue: { fontFamily: serif, fontSize: 28, fontWeight: '700', marginTop: 2 },
  tileLabel: { fontSize: 12, opacity: 0.7 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 },
  cardTitle: { fontFamily: serif, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  note: { fontSize: 12, opacity: 0.65, marginTop: 10 },
  columns: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1 },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  columnBar: { width: '72%', maxWidth: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  columnCount: { fontSize: 11, fontWeight: '700', marginBottom: 2 },
  columnLabels: { flexDirection: 'row', gap: 2, marginTop: 4 },
  columnLabel: { fontSize: 11, opacity: 0.75 },
  starLabel: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  split: { flexDirection: 'row', height: 8, gap: 2, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  legendName: { flex: 1, fontSize: 14 },
  legendCount: { width: 32, textAlign: 'right', fontWeight: '700', fontSize: 14 },
  legendShare: { width: 40, textAlign: 'right', fontSize: 13, opacity: 0.65 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  rankName: { width: 118, fontSize: 14 },
  rankTrack: { flex: 1, height: 10 },
  rankBar: { height: 10, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  rankCount: { width: 30, textAlign: 'right', fontWeight: '700', fontSize: 14 },
  more: { fontSize: 13, fontWeight: '700', marginTop: 10 },
  timeLine: { fontSize: 14, marginTop: 10 },
  timeHead: { fontSize: 13, fontWeight: '700', opacity: 0.75, marginTop: 14, marginBottom: 2 },
  timeDays: { width: 62, textAlign: 'right', fontWeight: '700', fontSize: 13 },
  avg: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  avgText: { fontWeight: '700', fontSize: 14 },
});
