import { useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { BookcaseStylePicker, WoodPicker } from '@/components/DesignPickers';
import { Bookcase } from '@/components/library/Bookcase';
import { Body, Button, ErrorText, Heading, OptionPicker, Page, Section, Toggle } from '@/components/ui';
import { PAINTS, PALETTES, type BookcaseDesign, type Design } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import { shelfBooks, shelfLabel } from '@/lib/queries';
import { SAMPLE_BOOKS } from '@/lib/sample';
import type { ShelfKey } from '@/lib/types';


const paintOptions = PAINTS.map((x) => ({ id: x.color ?? 'natural', label: x.name }));

export default function BookcaseCustomizeScreen() {
  const { shelf = 'read' } = useLocalSearchParams<{ shelf: ShelfKey }>();
  const { design, books, library, updateDesign } = useLibrary();
  const [error, setError] = useState<string | null>(null);
  const label = shelfLabel(shelf, library?.custom_shelf_name);
  const own: BookcaseDesign = design.bookcases[shelf] ?? { matchRoom: true, style: design.bookcaseStyle, wood: design.wood, paint: null };
  const onShelf = shelfBooks(books, shelf);

  const set = (patch: Partial<BookcaseDesign>) =>
    updateDesign((d: Design) => ({ ...d, bookcases: { ...d.bookcases, [shelf]: { ...own, ...patch } } })).catch((e) => setError((e as Error).message));

  const decorations = design.knickknacks.filter((k) => k.shelf === shelf).length;

  return (
    <Page>
      <Stack.Screen options={{ title: label }} />
      <Heading sub="Style this bookcase on its own, or keep it matching the room.">{label}</Heading>
      <ErrorText>{error}</ErrorText>

      <View style={{ backgroundColor: PALETTES[design.palette].wall, padding: 12, borderRadius: 10, marginBottom: 8 }}>
        <Bookcase shelf={shelf} books={onShelf.length ? onShelf : SAMPLE_BOOKS} design={design} rowHeight={70} minRows={3} />
      </View>

      <Toggle label="Match the rest of the room" value={own.matchRoom} onChange={(v) => set({ matchRoom: v })} />

      {!own.matchRoom && (
        <>
          <Section title="Shape & design">
            <BookcaseStylePicker design={design} wood={own.wood} value={own.style} onChange={(v) => set({ style: v })} />
          </Section>
          <Section title="Wood">
            <WoodPicker value={own.wood} onChange={(v) => set({ wood: v, paint: null })} />
          </Section>
          <Section title="Colour">
            <OptionPicker options={paintOptions} value={own.paint ?? 'natural'} swatch={(id) => (id === 'natural' ? null : id)} onChange={(v) => set({ paint: v === 'natural' ? null : v })} />
          </Section>
        </>
      )}

      <Section title="Decorations">
        <Body muted style={{ marginBottom: 8 }}>
          {decorations ? `${decorations} on this bookcase.` : 'None yet.'} Add, move or remove plants, crystals, little animals, candles and curios right on the shelves.
        </Body>
        <Button
          label="Decorate this bookcase"
          icon="flower-tulip-outline"
          kind="secondary"
          onPress={() => router.navigate({ pathname: `/${shelf}` as '/read', params: { decorate: String(Date.now()) } })}
        />
      </Section>
    </Page>
  );
}
