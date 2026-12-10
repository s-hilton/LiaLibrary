import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BookRow } from '@/components/BookRow';
import { Body, Button, Chip, ChipRow, Heading, Page, Section } from '@/components/ui';
import { shareText } from '@/lib/confirm';
import { useLibrary } from '@/lib/library';
import { finishedBooks, sameAuthor } from '@/lib/queries';

/** Finished books by one or more authors, optionally narrowed by tags. */
export default function AuthorBooksScreen() {
  const params = useLocalSearchParams<{ names?: string; tags?: string; signed?: string }>();
  const { books, tags } = useLibrary();
  const names = (params.names ?? '').split('\n').filter(Boolean);
  const [tagIds, setTagIds] = useState<string[]>((params.tags ?? '').split(',').filter(Boolean));
  const [signed, setSigned] = useState(params.signed === '1');
  const [shared, setShared] = useState<string | null>(null);

  const groups = names.map((name) => ({
    name,
    books: finishedBooks(books)
      .filter((b) => sameAuthor(b, name) && tagIds.every((t) => b.tagIds.includes(t)) && (!signed || b.signed))
      .sort((a, b) => (a.finished_on ?? '').localeCompare(b.finished_on ?? '') || a.title.localeCompare(b.title)),
  }));
  const total = groups.reduce((s, g) => s + g.books.length, 0);
  const tagNames = tagIds.map((id) => tags.find((t) => t.id === id)?.name ?? '').filter(Boolean);

  const share = async () => {
    const lines = groups.flatMap((g) => [
      g.name,
      ...g.books.map((b) => `  • ${b.title}${b.signed ? ' (signed)' : ''}${b.finished_on ? ` (finished ${b.finished_on})` : ''}`),
      '',
    ]);
    const header = `${signed ? 'Signed books' : 'Books'} I’ve read${tagNames.length ? ` tagged ${tagNames.join(' + ')}` : ''}`;
    const result = await shareText(header, [header, '', ...lines].join('\n').trim());
    setShared(result === 'copied' ? 'Copied to clipboard' : result === 'failed' ? 'Couldn’t share this list' : null);
  };

  return (
    <Page>
      <Stack.Screen options={{ title: names.length === 1 ? names[0] : `${names.length} authors` }} />
      <Heading sub={`${total} finished ${total === 1 ? 'book' : 'books'}`}>{names.length === 1 ? names[0] : names.join(', ')}</Heading>

      {(tagIds.length > 0 || signed) && (
        <Section title="Filtered by" right={<Button label="Clear filters" kind="ghost" onPress={() => { setTagIds([]); setSigned(false); }} />}>
          <ChipRow>
            {signed && <Chip label="Signed ✕" icon="signature-freehand" selected onPress={() => setSigned(false)} />}
            {tagNames.map((n, i) => (
              <Chip key={tagIds[i]} label={`${n} ✕`} selected onPress={() => setTagIds((l) => l.filter((x) => x !== tagIds[i]))} />
            ))}
          </ChipRow>
        </Section>
      )}

      {groups.map((g) => (
        <Section key={g.name} title={names.length > 1 ? `${g.name} (${g.books.length})` : 'Books'}>
          {g.books.length === 0 ? <Body muted>No finished books match.</Body> : g.books.map((b) => <BookRow key={b.id} book={b} showStatus={false} />)}
        </Section>
      ))}

      <View style={{ marginTop: 18 }}>
        <Button label="Share or copy this list" icon="share-variant" kind="secondary" onPress={share} disabled={total === 0} />
        {shared && <Body muted style={{ marginTop: 6, textAlign: 'center' }}>{shared}</Body>}
      </View>
    </Page>
  );
}
