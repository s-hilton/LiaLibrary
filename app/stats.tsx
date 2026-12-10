import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EvilEye } from '@/components/EvilEye';
import { InDepthStats } from '@/components/InDepthStats';
import { Dagger } from '@/components/library/Dagger';
import { Body, Button, Icon, Page, Section, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { finishedByYear, finishedThisYear } from '@/lib/queries';

export default function StatsScreen() {
  const { books, design } = useLibrary();
  const p = usePalette();
  const year = new Date().getFullYear();
  const thisYear = finishedThisYear(books, year);
  const byYear = finishedByYear(books);
  const max = Math.max(1, ...byYear.map((y) => y.count));
  const owned = books.filter((b) => b.owned).length;
  const [inDepth, setInDepth] = useState(false);

  return (
    <Page>
      <View style={[styles.hero, { backgroundColor: p.accent }]}>
        <Dagger dagger={design.dagger} count={thisYear} height={110} stabbed={false} />
        <Text style={styles.heroLabel}>{thisYear === 1 ? 'book' : 'books'} finished in {year}</Text>
      </View>

      <Section title="Finished by year">
        {byYear.length === 0 ? (
          <Body muted>Finish a book and it’ll be counted here, by its finish date.</Body>
        ) : (
          byYear.map(({ year: y, count }) => (
            <Pressable
              key={y}
              onPress={() => router.push({ pathname: '/collection', params: { status: 'read', year: y } })}
              style={styles.yearRow}
              accessibilityLabel={`${y}: ${count} books`}>
              <Text style={[styles.year, { color: p.paperInk }]}>{y}</Text>
              <View style={[styles.track, { backgroundColor: shade(p.paper, -0.08) }]}>
                <View style={[styles.bar, { width: `${(count / max) * 100}%`, backgroundColor: p.accent }]} />
              </View>
              <Text style={[styles.count, { color: p.paperInk }]}>{count}</Text>
            </Pressable>
          ))
        )}
      </Section>

      <Section title="Physical copies">
        <Body>
          You own <Text style={{ fontWeight: '800' }}>{owned}</Text> of {books.length} {books.length === 1 ? 'book' : 'books'}.
        </Body>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Button label={`Owned (${owned})`} kind="secondary" icon="bookshelf" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/collection', params: { owned: '1' } })} />
          <Button label={`Not owned (${books.length - owned})`} kind="secondary" icon="cart-outline" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/collection', params: { owned: '0' } })} />
        </View>
      </Section>

      <Section title="Explore your books">
        <View style={{ gap: 10 }}>
          <Button label="Collection & filters" icon="filter-variant" onPress={() => router.push('/collection')} />
          <Button label="Authors I’ve Read" icon="account-multiple" kind="secondary" onPress={() => router.push('/authors')} />
        </View>
      </Section>

      {/* In Depth: genres, tags, ratings and spice, opened below so the page stays short until you want them. */}
      <Pressable
        onPress={() => setInDepth((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={inDepth ? 'Hide in depth stats' : 'Show in depth stats'}
        accessibilityState={{ expanded: inDepth }}
        style={({ pressed }) => [styles.inDepth, { borderColor: shade(p.paper, -0.18), backgroundColor: pressed ? shade(p.paper, -0.06) : shade(p.paper, -0.03) }]}>
        <EvilEye size={30} />
        <Text style={[styles.inDepthText, { color: p.paperInk }]}>In Depth</Text>
        <Icon name={inDepth ? 'chevron-up' : 'chevron-down'} size={22} color={p.paperInk} />
      </Pressable>
      {inDepth && <InDepthStats />}
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 14, alignItems: 'center', paddingVertical: 20 },
  heroLabel: { color: '#fff', fontSize: 15, opacity: 0.9, marginTop: 6 },
  yearRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  year: { width: 64, fontWeight: '700' },
  track: { flex: 1, height: 16, borderRadius: 8, overflow: 'hidden' },
  bar: { height: 16, borderRadius: 8 },
  count: { width: 32, textAlign: 'right', fontWeight: '700' },
  inDepth: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24, borderWidth: 1, borderRadius: 12, paddingVertical: 12 },
  inDepthText: { fontFamily: serif, fontSize: 18, fontWeight: '700' },
});
