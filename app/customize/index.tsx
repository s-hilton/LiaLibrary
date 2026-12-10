import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { applyVibe, BackdropPicker, BookcaseStylePicker, PalettePicker, VibePicker, WoodPicker, woodOptions } from '@/components/DesignPickers';
import { Bookcase } from '@/components/library/Bookcase';
import { Dagger } from '@/components/library/Dagger';
import { DoorPreview } from '@/components/library/Door';
import { PodiumArt } from '@/components/library/Podium';
import { RoomPreview } from '@/components/library/RoomPicture';
import { CurtainPicker, RugPicker } from '@/components/library/RoomPickers';
import { Spine } from '@/components/library/Spine';
import { Body, Button, entries, ErrorText, Field, Heading, Icon, OptionPicker, Page, Section, usePalette } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { WEATHER, DAGGER_STYLES, DOOR_STYLES, GEMS, GRIPS, HARDWARE, METALS, PAINTS, PALETTES, PODIUM_STYLES, shade, SPINE_STYLES, WOODS, type Design, type GemId, type GripId, type HardwareId, type MetalId } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import { finishedThisYear, shelfLabel } from '@/lib/queries';
import { SAMPLE_BOOKS } from '@/lib/sample';
import { supabase } from '@/lib/supabase';
import type { ShelfKey } from '@/lib/types';

const paintOptions = PAINTS.map((x) => ({ id: x.color ?? 'natural', label: x.name }));
/** Backdrops with no window, where the weather outside can't be seen. */
const WINDOWLESS: Design['backdrop'][] = ['hearth', 'rose_window', 'chandelier', 'sunburst'];

export default function CustomizeScreen() {
  const { library, design, books, updateDesign, updateLibrary } = useLibrary();
  const p = usePalette();
  const [name, setName] = useState(library?.name ?? '');
  const [shelfName, setShelfName] = useState(library?.custom_shelf_name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const change = (fn: (d: Design) => Design) => updateDesign(fn).catch((e) => setError((e as Error).message));
  const flash = (msg: string) => {
    setSaved(msg);
    setTimeout(() => setSaved(null), 2000);
  };

  const saveName = async () => {
    if (!name.trim()) return setError('Your library needs a name.');
    try {
      await updateLibrary({ name: name.trim() });
      setError(null);
      flash('Name saved');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const saveShelf = async () => {
    try {
      await updateLibrary({ custom_shelf_name: shelfName.trim() || null });
      setError(null);
      flash(shelfName.trim() ? 'Bookcase saved' : 'Bookcase removed');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const removeShelf = async () => {
    if (books.some((b) => b.status === 'custom')) {
      setError(`Move the books off “${library?.custom_shelf_name}” before removing it.`);
      return;
    }
    if (await confirm('Remove this bookcase?', 'Its navigation label will disappear too.', 'Remove')) {
      setShelfName('');
      await updateLibrary({ custom_shelf_name: null });
      await change((d) => ({ ...d, knickknacks: d.knickknacks.filter((k) => k.shelf !== 'custom'), bookcases: { ...d.bookcases, custom: undefined } }));
    }
  };

  const shelves: ShelfKey[] = ['read', 'tbr', 'dnf', ...(library?.custom_shelf_name ? (['custom'] as const) : [])];
  const previewBooks = books.length ? books.slice(0, 14) : SAMPLE_BOOKS;

  return (
    <Page>
      <Heading sub={`@${library?.username}`}>Customize</Heading>
      <ErrorText>{error}</ErrorText>
      {saved && <Body muted>{saved} ✓</Body>}

      <Section title="Library name">
        <Field label="Name" value={name} onChangeText={setName} onSubmitEditing={saveName} />
        <Button label="Save name" kind="secondary" onPress={saveName} disabled={name.trim() === library?.name} />
        <Body muted style={{ marginTop: 6, fontSize: 13 }}>Your username (@{library?.username}) stays the same.</Body>
      </Section>

      <Section title="Vibe">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Choosing a vibe resets the room’s wood, colours, backdrop, rug, door, podium, dagger and spines. Individual bookcases, curtains and decorations are kept.</Body>
        <VibePicker value={design.vibe} onChange={(v) => change((d) => applyVibe(d, v))} />
      </Section>

      <Section title="Room preview">
        <View style={{ backgroundColor: PALETTES[design.palette].wall, padding: 12, borderRadius: 10 }}>
          <Bookcase shelf="tbr" books={previewBooks} design={{ ...design, bookcases: {} }} rowHeight={70} minRows={2} />
        </View>
      </Section>

      <Section title="Wood (all bookcases)">
        <WoodPicker value={design.wood} onChange={(w) => change((d) => ({ ...d, wood: w }))} />
      </Section>
      <Section title="Colour palette">
        <PalettePicker value={design.palette} onChange={(v) => change((d) => ({ ...d, palette: v }))} />
      </Section>
      <Section title="Room backdrop">
        <RoomPreview design={design} />
        <View style={{ marginTop: 10 }}>
          <BackdropPicker design={design} value={design.backdrop} onChange={(v) => change((d) => ({ ...d, backdrop: v }))} />
        </View>
      </Section>
      <Section title="Rug">
        <RugPicker design={design} onChange={change} ink={p.paperInk} border={shade(p.paper, -0.15)} accent={p.accent} />
      </Section>
      <Section title="Curtains">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Windows start bare. Hang curtains at the backdrop’s window and any windows you add.</Body>
        <CurtainPicker design={design} onChange={change} ink={p.paperInk} border={shade(p.paper, -0.15)} accent={p.accent} />
      </Section>
      <Section title="Decorate the room">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>
          {design.roomItems.length ? `${design.roomItems.length} ${design.roomItems.length === 1 ? 'thing' : 'things'} in the room.` : 'Nothing added yet.'} Add paintings, tapestries, furniture, plants, lights, curios and pets, move them anywhere, or take out the backdrop’s own centrepiece.
        </Body>
        <Button label="Decorate the room" icon="flower-tulip-outline" kind="secondary" onPress={() => router.navigate({ pathname: '/', params: { decorate: String(Date.now()) } })} />
      </Section>
      <Section title="Weather outside">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>
          {WINDOWLESS.includes(design.backdrop) ? 'This backdrop has no window to see it through. Pick a window backdrop to watch the rain or snow.' : 'Seen falling past the room’s window.'}
        </Body>
        <OptionPicker options={entries(WEATHER)} value={design.weather} onChange={(v) => change((d) => ({ ...d, weather: v }))} />
      </Section>

      <Section title="Bookcase shape (all bookcases)">
        <BookcaseStylePicker design={design} value={design.bookcaseStyle} onChange={(v) => change((d) => ({ ...d, bookcaseStyle: v }))} />
      </Section>

      <Section title="Each bookcase">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Give a bookcase its own style, wood, colour and decorations.</Body>
        {shelves.map((s) => {
          const own = design.bookcases[s];
          return (
            <Pressable
              key={s}
              onPress={() => router.push({ pathname: '/customize/bookcase', params: { shelf: s } })}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: shade(p.paper, -0.12) }}>
              <Icon name="bookshelf" size={20} color={p.paperInk} />
              <Text style={{ flex: 1, marginLeft: 10, color: p.paperInk, fontWeight: '600' }}>{shelfLabel(s, library?.custom_shelf_name)}</Text>
              <Text style={{ color: p.paperInk, opacity: 0.6, marginRight: 6 }}>{own && !own.matchRoom ? 'Custom' : 'Matches room'}</Text>
              <Icon name="chevron-right" size={20} color={p.paperInk} />
            </Pressable>
          );
        })}
      </Section>

      <Section title="Your own bookcase">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>An optional fourth bookcase with its own navigation label, e.g. “Favourites” or “Re-reads”.</Body>
        <Field label="Name" value={shelfName} onChangeText={setShelfName} maxLength={20} placeholder="Favourites" onSubmitEditing={saveShelf} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label={library?.custom_shelf_name ? 'Rename' : 'Create bookcase'} kind="secondary" style={{ flex: 1 }} onPress={saveShelf} disabled={!shelfName.trim() || shelfName.trim() === library?.custom_shelf_name} />
          {library?.custom_shelf_name && <Button label="Remove" kind="ghost" onPress={removeShelf} />}
        </View>
      </Section>

      <Section title="Door">
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ backgroundColor: PALETTES[design.palette].wall, padding: 10, borderRadius: 8 }}>
            <DoorPreview design={design} width={70} />
          </View>
          <View style={{ flex: 1, gap: 10 }}>
            <OptionPicker options={entries(DOOR_STYLES)} value={design.door.style} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, style: v } }))} />
            <OptionPicker options={woodOptions} value={design.door.wood} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, wood: v, paint: null } }))} />
            <OptionPicker options={paintOptions} value={design.door.paint ?? 'natural'} swatch={(id) => (id === 'natural' ? null : id)} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, paint: v === 'natural' ? null : v } }))} />
            <OptionPicker
              options={(Object.keys(HARDWARE) as HardwareId[]).map((id) => ({ id, label: HARDWARE[id].name }))}
              value={design.door.hardware}
              swatch={(id) => HARDWARE[id].color}
              onChange={(v) => change((d) => ({ ...d, door: { ...d.door, hardware: v } }))}
            />
          </View>
        </View>
      </Section>

      <Section title="Podium">
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-end' }}>
          <PodiumArt design={design} width={90} />
          <View style={{ flex: 1, gap: 10 }}>
            <OptionPicker options={entries(PODIUM_STYLES)} value={design.podium.style} onChange={(v) => change((d) => ({ ...d, podium: { ...d.podium, style: v } }))} />
            <OptionPicker options={woodOptions} value={design.podium.wood} onChange={(v) => change((d) => ({ ...d, podium: { ...d.podium, wood: v } }))} />
          </View>
        </View>
      </Section>

      <Section title="Dagger">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Stabbed into the bottom bar, engraved with how many books you’ve finished this year.</Body>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ backgroundColor: WOODS[design.wood].dark, borderRadius: 8, paddingHorizontal: 12, paddingTop: 6, height: 128, justifyContent: 'flex-start' }}>
            <Dagger dagger={design.dagger} count={finishedThisYear(books)} height={112} />
          </View>
          <View style={{ flex: 1, gap: 10 }}>
            <OptionPicker options={entries(DAGGER_STYLES)} value={design.dagger.style} onChange={(v) => change((d) => ({ ...d, dagger: { ...d.dagger, style: v } }))} />
            <OptionPicker options={(Object.keys(METALS) as MetalId[]).map((id) => ({ id, label: METALS[id].name }))} value={design.dagger.metal} swatch={(id) => METALS[id].base} onChange={(v) => change((d) => ({ ...d, dagger: { ...d.dagger, metal: v } }))} />
            <OptionPicker options={(Object.keys(GRIPS) as GripId[]).map((id) => ({ id, label: `${GRIPS[id].name} grip` }))} value={design.dagger.grip} swatch={(id) => GRIPS[id].color} onChange={(v) => change((d) => ({ ...d, dagger: { ...d.dagger, grip: v } }))} />
            <OptionPicker options={(Object.keys(GEMS) as GemId[]).map((id) => ({ id, label: id === 'none' ? 'No gem' : GEMS[id].name }))} value={design.dagger.gem} swatch={(id) => GEMS[id].color} onChange={(v) => change((d) => ({ ...d, dagger: { ...d.dagger, gem: v } }))} />
          </View>
        </View>
      </Section>

      <Section title="Book spines">
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 10, backgroundColor: shade(PALETTES[design.palette].wall, -0.2), padding: 8, borderRadius: 8 }}>
          {SAMPLE_BOOKS.slice(0, 8).map((b) => (
            <Spine key={b.id} book={b} palette={PALETTES[design.palette]} spineStyle={design.spines.style} shelfHeight={90} />
          ))}
        </View>
        <OptionPicker options={entries(SPINE_STYLES)} value={design.spines.style} onChange={(v) => change((d) => ({ ...d, spines: { style: v } }))} />
      </Section>

      <Section title="Import books">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Bring your books over from a Goodreads library export.</Body>
        <Button label="Import from Goodreads" icon="import" kind="secondary" onPress={() => router.push('/import')} style={{ alignSelf: 'flex-start' }} />
      </Section>

      <Section title="Account">
        <Button label="Sign out" kind="ghost" icon="logout" onPress={() => supabase.auth.signOut()} style={{ alignSelf: 'flex-start' }} />
      </Section>
    </Page>
  );
}
