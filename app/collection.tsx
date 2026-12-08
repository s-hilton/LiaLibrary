import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { BookRow } from '@/components/BookRow';
import { Body, Button, Chip, ChipRow, Field, Heading, Page, Section } from '@/components/ui';
import { useLibrary } from '@/lib/library';
import { filterBooks, shelfLabel, STATUS_LABEL } from '@/lib/queries';
import type { BookStatus } from '@/lib/types';

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function CollectionScreen() {
  const params = useLocalSearchParams<{ status?: string; owned?: string; year?: string }>();
  const { books, tags, library } = useLibrary();
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [statuses, setStatuses] = useState<BookStatus[]>(params.status ? [params.status as BookStatus] : []);
  const [spice, setSpice] = useState<number[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [owned, setOwned] = useState<boolean | null>(params.owned === '1' ? true : params.owned === '0' ? false : null);
  const [year, setYear] = useState<string | null>(params.year ?? null);

  const results = useMemo(() => {
    const list = filterBooks(books, { text, author, statuses, spice, tagIds, owned }).filter(
      (b) => !year || (year === 'No date' ? !b.finished_on : b.finished_on?.startsWith(year))
    );
    return list.sort((a, b) => a.title.localeCompare(b.title));
  }, [books, text, author, statuses, spice, tagIds, owned, year]);

  const allStatuses: BookStatus[] = ['reading', 'tbr', 'read', 'dnf', ...(library?.custom_shelf_name ? (['custom'] as const) : [])];
  const clear = () => {
    setText(''); setAuthor(''); setStatuses([]); setSpice([]); setTagIds([]); setOwned(null); setYear(null);
  };

  return (
    <Page>
      <Heading sub={`${results.length} of ${books.length} books`}>Collection</Heading>
      <Field label="Search titles and authors" value={text} onChangeText={setText} placeholder="Search…" />
      <Field label="Author" value={author} onChangeText={setAuthor} placeholder="Any author" />

      <Section title="Reading status">
        <ChipRow>
          {allStatuses.map((s) => (
            <Chip key={s} label={s === 'custom' ? shelfLabel('custom', library?.custom_shelf_name) : STATUS_LABEL[s]} selected={statuses.includes(s)} onPress={() => setStatuses((l) => toggle(l, s))} />
          ))}
        </ChipRow>
      </Section>

      <Section title="Spice">
        <ChipRow>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <Chip key={n} label={n === 0 ? 'None' : String(n)} icon={n ? 'fire' : undefined} selected={spice.includes(n)} onPress={() => setSpice((l) => toggle(l, n))} />
          ))}
        </ChipRow>
      </Section>

      {tags.length > 0 && (
        <Section title="Tags (books must have all selected)">
          <ChipRow>
            {tags.map((t) => (
              <Chip key={t.id} label={t.name} selected={tagIds.includes(t.id)} onPress={() => setTagIds((l) => toggle(l, t.id))} />
            ))}
          </ChipRow>
        </Section>
      )}

      <Section title="Physical copy">
        <ChipRow>
          <Chip label="Any" selected={owned === null} onPress={() => setOwned(null)} />
          <Chip label="Owned" icon="bookshelf" selected={owned === true} onPress={() => setOwned(true)} />
          <Chip label="Not owned" selected={owned === false} onPress={() => setOwned(false)} />
          {year && <Chip label={`Finished: ${year} ✕`} selected onPress={() => setYear(null)} />}
        </ChipRow>
      </Section>

      <Button label="Clear filters" kind="ghost" icon="filter-remove-outline" onPress={clear} style={{ marginTop: 10, alignSelf: 'flex-start' }} />

      <View style={{ marginTop: 8 }}>
        {results.length === 0 ? <Body muted>No books match these filters.</Body> : results.map((b) => <BookRow key={b.id} book={b} />)}
      </View>
    </Page>
  );
}
