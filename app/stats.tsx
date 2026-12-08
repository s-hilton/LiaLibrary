import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Icon, Page, Section, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { finishedByYear, finishedThisYear } from '@/lib/queries';

export default function StatsScreen() {
  const { books } = useLibrary();
  const p = usePalette();
  const year = new Date().getFullYear();
  const thisYear = finishedThisYear(books, year);
  const byYear = finishedByYear(books);
  const max = Math.max(1, ...byYear.map((y) => y.count));
  const owned = books.filter((b) => b.owned).length;

  return (
    <Page>
      <View style={[styles.hero, { backgroundColor: p.accent }]}>
        <Icon name="knife" size={30} color="#fff" />
        <Text style={styles.heroNum}>{thisYear}</Text>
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
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 14, alignItems: 'center', paddingVertical: 20 },
  heroNum: { color: '#fff', fontFamily: serif, fontSize: 56, fontWeight: '800', lineHeight: 64 },
  heroLabel: { color: '#fff', fontSize: 15, opacity: 0.9 },
  yearRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  year: { width: 64, fontWeight: '700' },
  track: { flex: 1, height: 16, borderRadius: 8, overflow: 'hidden' },
  bar: { height: 16, borderRadius: 8 },
  count: { width: 32, textAlign: 'right', fontWeight: '700' },
});
