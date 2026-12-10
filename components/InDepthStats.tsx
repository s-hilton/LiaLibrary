// The In Depth part of the stats page: genres, tags, star ratings and spice, for the books you
// finished this year or for everything in your library.
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Chip, ChipRow, Icon, Section, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import { bookBreakdown, finishedIn, type Tally } from '@/lib/queries';

/** One labelled bar, its length relative to the biggest in its list. */
export function BarRow({ label, count, max, color, labelWidth = 64, icon }: { label: string; count: number; max: number; color: string; labelWidth?: number; icon?: ReactNode }) {
  const p = usePalette();
  return (
    <View style={styles.row} accessibilityLabel={`${label}: ${count}`}>
      <View style={[styles.labelBox, { width: labelWidth }]}>
        {icon ?? <Text style={[styles.label, { color: p.paperInk }]} numberOfLines={1}>{label}</Text>}
      </View>
      <View style={[styles.track, { backgroundColor: shade(p.paper, -0.08) }]}>
        {count > 0 && <View style={[styles.bar, { width: `${(count / Math.max(1, max)) * 100}%`, backgroundColor: color }]} />}
      </View>
      <Text style={[styles.count, { color: p.paperInk }]}>{count}</Text>
    </View>
  );
}

function Tallies({ list, color, empty }: { list: Tally[]; color: string; empty: string }) {
  const max = Math.max(1, ...list.map((t) => t.count));
  if (!list.length) return <Body muted>{empty}</Body>;
  return (
    <>
      {list.map((t) => (
        <BarRow key={t.label} label={t.label} count={t.count} max={max} color={color} labelWidth={128} />
      ))}
    </>
  );
}

function Symbols({ n, name, color }: { n: number; name: 'star' | 'fire'; color: string }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name={name} size={13} color={i <= n ? color : shade(p.paper, -0.18)} />
      ))}
    </View>
  );
}

const STAR = '#e0a526';
const FLAME = '#e2561f';

export function InDepthStats() {
  const { books, tags } = useLibrary();
  const p = usePalette();
  const year = new Date().getFullYear();
  const [scope, setScope] = useState<'year' | 'all'>('year');
  const tagNames = useMemo(() => new Map(tags.map((t) => [t.id, t.name])), [tags]);
  const shown = scope === 'year' ? finishedIn(books, year) : books;
  const s = useMemo(() => bookBreakdown(shown, tagNames), [shown, tagNames]);
  const what = scope === 'year' ? `books finished in ${year}` : 'books in your library';
  const ratingMax = Math.max(1, ...s.ratings.map((r) => r.count));
  const spiceMax = Math.max(1, ...s.spice.map((r) => r.count));

  return (
    <View style={{ marginTop: 14 }}>
      <ChipRow>
        <Chip label={`Finished in ${year}`} icon="calendar-check" selected={scope === 'year'} onPress={() => setScope('year')} />
        <Chip label="Whole library" icon="bookshelf" selected={scope === 'all'} onPress={() => setScope('all')} />
      </ChipRow>
      <Body muted style={{ marginTop: 8 }}>
        {s.total} {what}.
      </Body>

      {s.total === 0 ? (
        <Body muted style={{ marginTop: 12 }}>
          {scope === 'year' ? 'Finish a book this year and its genre, tags and rating will show here.' : 'Add some books and their genres, tags and ratings will show here.'}
        </Body>
      ) : (
        <>
          <Section title="Genres">
            <Tallies list={s.genres} color={p.accent} empty="No genres yet." />
          </Section>

          <Section title="Tags">
            <Tallies list={s.tags} color={shade(p.accent, 0.25)} empty="No tags yet." />
          </Section>

          <Section
            title="Your ratings"
            right={s.averageRating != null && (
              <View style={styles.average}>
                <Icon name="star" size={16} color={STAR} />
                <Text style={[styles.averageText, { color: p.paperInk }]}>{s.averageRating.toFixed(1)} average</Text>
              </View>
            )}>
            {s.ratings.map((r) => (
              <BarRow key={r.level} label={`${r.level} stars`} count={r.count} max={ratingMax} color={STAR} labelWidth={80} icon={<Symbols n={r.level} name="star" color={STAR} />} />
            ))}
            {s.unrated > 0 && <Body muted style={{ marginTop: 4, fontSize: 13 }}>{s.unrated} not rated yet. Rate a book from its page with Edit details.</Body>}
          </Section>

          <Section title="Spice">
            {s.spice.map((r) => (
              <BarRow
                key={r.level}
                label={r.level === 0 ? 'No spice' : `${r.level} flames`}
                count={r.count}
                max={spiceMax}
                color={FLAME}
                labelWidth={80}
                icon={r.level === 0 ? undefined : <Symbols n={r.level} name="fire" color={FLAME} />}
              />
            ))}
            {s.noSpice > 0 && <Body muted style={{ marginTop: 4, fontSize: 13 }}>{s.noSpice} with no spice level set.</Body>}
          </Section>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  labelBox: { justifyContent: 'center' },
  label: { fontWeight: '700', fontSize: 14 },
  track: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden' },
  bar: { height: 14, borderRadius: 7 },
  count: { width: 32, textAlign: 'right', fontWeight: '700' },
  average: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  averageText: { fontWeight: '700', fontSize: 14 },
});
