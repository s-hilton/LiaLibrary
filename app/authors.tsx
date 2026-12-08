import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Chip, ChipRow, Heading, Icon, Page, Section, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { authorsRead, finishedBooks } from '@/lib/queries';

export default function AuthorsScreen() {
  const { books, tags } = useLibrary();
  const p = usePalette();
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);

  // Only offer tags that appear on books you've finished.
  const usedTags = useMemo(() => {
    const used = new Set(finishedBooks(books).flatMap((b) => b.tagIds));
    return tags.filter((t) => used.has(t.id));
  }, [books, tags]);
  const authors = authorsRead(books, tagIds);

  const open = (names: string[]) =>
    router.push({ pathname: '/author', params: { names: names.join('\n'), tags: tagIds.join(',') } });
  const togglePick = (a: string) => setPicked((l) => (l.includes(a) ? l.filter((x) => x !== a) : [...l, a]));

  return (
    <Page>
      <Heading sub="Authors you’ve finished at least one book by.">Authors I’ve Read</Heading>

      {usedTags.length > 0 && (
        <Section title="Filter by tags" right={tagIds.length ? <Button label="Clear" kind="ghost" onPress={() => setTagIds([])} /> : undefined}>
          <ChipRow>
            {usedTags.map((t) => (
              <Chip key={t.id} label={t.name} selected={tagIds.includes(t.id)} onPress={() => setTagIds((l) => (l.includes(t.id) ? l.filter((x) => x !== t.id) : [...l, t.id]))} />
            ))}
          </ChipRow>
          {tagIds.length > 1 && <Body muted style={{ marginTop: 6 }}>Showing authors with a finished book that has all of these tags.</Body>}
        </Section>
      )}

      <Section title={`${authors.length} ${authors.length === 1 ? 'author' : 'authors'}`}>
        {authors.length === 0 ? (
          <Body muted>{tagIds.length ? 'No finished book has all of these tags.' : 'Finish a book to start your author list.'}</Body>
        ) : (
          authors.map((a) => {
            const on = picked.includes(a.author);
            return (
              <View key={a.author} style={[styles.row, { borderBottomColor: shade(p.paper, -0.12) }]}>
                <Pressable onPress={() => togglePick(a.author)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Select ${a.author}`}>
                  <Icon name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={on ? p.accent : p.paperInk} />
                </Pressable>
                <Pressable style={{ flex: 1 }} onPress={() => open([a.author])}>
                  <Text style={[styles.name, { color: p.paperInk }]}>{a.author}</Text>
                  <Text style={{ color: p.paperInk, opacity: 0.65 }}>
                    {tagIds.length ? `${a.matching.length} matching · ${a.finished} finished` : `${a.finished} finished`}
                  </Text>
                </Pressable>
                <Icon name="chevron-right" size={20} color={p.paperInk} />
              </View>
            );
          })
        )}
      </Section>

      {picked.length > 0 && (
        <Button
          label={`List books by ${picked.length} selected ${picked.length === 1 ? 'author' : 'authors'}`}
          icon="format-list-bulleted"
          onPress={() => open(picked)}
          style={{ marginTop: 16 }}
        />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  name: { fontFamily: serif, fontSize: 17, fontWeight: '600' },
});
