import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { applyVibe, BackdropPicker, BookcaseStylePicker, PalettePicker, VibePicker, WoodPicker, woodOptions } from '@/components/DesignPickers';
import { Bookcase } from '@/components/library/Bookcase';
import { Dagger } from '@/components/library/Dagger';
import { DoorPreview } from '@/components/library/Door';
import { PodiumArt } from '@/components/library/Podium';
import { RoomPreview } from '@/components/library/RoomPicture';
import { CurtainPicker, RugPicker } from '@/components/library/RoomPickers';
import { Cover } from '@/components/library/Cover';
import { Body, Button, entries, ErrorText, Field, Heading, Icon, type IconName, OptionPicker, Page, Section, Toggle, usePalette } from '@/components/ui';
import { deleteAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { WEATHER, DAGGER_STYLES, DOOR_FACES, DOOR_HANDLES, DOOR_KNOCKERS, DOOR_PLAQUES, DOOR_STYLES, GEMS, GRIPS, HARDWARE, METALS, PAINTS, PALETTES, PLAQUE_INKS, PODIUM_STYLES, shade, SPINE_STYLES, WOODS, type Design, type GemId, type GripId, type HardwareId, type MetalId } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import { customShelves, finishedThisYear, shelfLabel, usernameFromName } from '@/lib/queries';
import { SAMPLE_BOOKS } from '@/lib/sample';
import { supabase } from '@/lib/supabase';
import { TOUR_PARTS, useTour } from '@/lib/tour';
import { CUSTOM_SHELF_COLUMN, CUSTOM_SHELVES, type CustomShelf, type ShelfKey } from '@/lib/types';

const paintOptions = PAINTS.map((x) => ({ id: x.color ?? 'natural', label: x.name }));
/** A plaque can be any of the paints, or any of the metals. */
const plaqueColors = [
  ...(Object.keys(HARDWARE) as HardwareId[]).map((id) => ({ id: HARDWARE[id].color, label: HARDWARE[id].name })),
  ...PAINTS.filter((x) => x.color).map((x) => ({ id: x.color!, label: x.name })),
].filter((o, i, all) => all.findIndex((x) => x.id === o.id) === i);
/** Backdrops with no window, where the weather outside can't be seen. */
const WINDOWLESS: Design['backdrop'][] = ['hearth', 'rose_window', 'chandelier', 'sunburst'];

export default function CustomizeScreen() {
  const { library, design, books, updateDesign, renameLibrary, updateLibrary } = useLibrary();
  const p = usePalette();
  const [name, setName] = useState(library?.name ?? '');
  const [plaqueText, setPlaqueText] = useState(design.door.plaqueText);
  const savePlaqueText = () => {
    const text = plaqueText.trim().slice(0, 40);
    if (text !== design.door.plaqueText) change((d) => ({ ...d, door: { ...d.door, plaqueText: text } }));
  };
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
      const renamed = await renameLibrary(name.trim());
      setName(renamed.name);
      setError(null);
      flash(`Saved · you’re now @${renamed.username}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const nameChanged = !!name.trim() && name.trim() !== library?.name;
  const nextUsername = useNextUsername(nameChanged ? name : null, library?.username);

  const shelves: ShelfKey[] = ['read', 'tbr', 'dnf', ...customShelves(library).map((c) => c.shelf)];
  const previewBooks = books.length ? books.slice(0, 14) : SAMPLE_BOOKS;

  return (
    <Page>
      <Heading sub={`@${library?.username}`}>Customize</Heading>
      <ErrorText>{error}</ErrorText>
      {saved && <Body muted>{saved} ✓</Body>}

      <Walkthrough />

      <Section title="Library name">
        <Field label="Name" value={name} onChangeText={setName} onSubmitEditing={saveName} />
        <Button label="Save name" kind="secondary" onPress={saveName} disabled={!nameChanged} />
        <Body muted style={{ marginTop: 6, fontSize: 13 }}>
          {!nameChanged || !nextUsername
            ? `Your username is @${library?.username}. Renaming your library changes it to match; no two readers can have the same one.`
            : nextUsername.username === library?.username
              ? `Your username stays @${library?.username}.`
              : nextUsername.free === false
                ? `@${nextUsername.username} is taken, so you’ll get it with a few digits added (like @${nextUsername.username}_4821).`
                : `Your username will change from @${library?.username} to @${nextUsername.username}.${nextUsername.free == null ? '' : ' It’s free.'} Friends will still find you.`}
        </Body>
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
              <Text style={{ flex: 1, marginLeft: 10, color: p.paperInk, fontWeight: '600' }}>{shelfLabel(s, library)}</Text>
              <Text style={{ color: p.paperInk, opacity: 0.6, marginRight: 6 }}>{own && !own.matchRoom ? 'Custom' : 'Matches room'}</Text>
              <Icon name="chevron-right" size={20} color={p.paperInk} />
            </Pressable>
          );
        })}
      </Section>

      <Section title="Your own bookcases">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Up to three more bookcases, each with its own label along the bottom, e.g. “Favourites”, “Re-reads” or “Signed copies”.</Body>
        <CustomShelvesEditor onError={setError} onSaved={flash} />
      </Section>

      <Section title="Door">
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ backgroundColor: PALETTES[design.palette].wall, padding: 10, borderRadius: 8, alignSelf: 'flex-start' }}>
            <DoorPreview design={design} width={110} name={library?.name ?? ''} />
          </View>
          <View style={{ flex: 1, gap: 10 }}>
            <Body muted style={{ fontSize: 13 }}>Shape</Body>
            <OptionPicker options={entries(DOOR_STYLES)} value={design.door.style} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, style: v } }))} />
            <Body muted style={{ fontSize: 13 }}>Face</Body>
            <OptionPicker options={entries(DOOR_FACES)} value={design.door.face} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, face: v } }))} />
            <Body muted style={{ fontSize: 13 }}>Wood and paint</Body>
            <OptionPicker options={woodOptions} value={design.door.wood} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, wood: v, paint: null } }))} />
            <OptionPicker options={paintOptions} value={design.door.paint ?? 'natural'} swatch={(id) => (id === 'natural' ? null : id)} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, paint: v === 'natural' ? null : v } }))} />
            <Body muted style={{ fontSize: 13 }}>Metal</Body>
            <OptionPicker
              options={(Object.keys(HARDWARE) as HardwareId[]).map((id) => ({ id, label: HARDWARE[id].name }))}
              value={design.door.hardware}
              swatch={(id) => HARDWARE[id].color}
              onChange={(v) => change((d) => ({ ...d, door: { ...d.door, hardware: v } }))}
            />
            <Body muted style={{ fontSize: 13 }}>Handle</Body>
            <OptionPicker options={entries(DOOR_HANDLES)} value={design.door.handle} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, handle: v } }))} />
            <Body muted style={{ fontSize: 13 }}>Knocker</Body>
            <OptionPicker options={entries(DOOR_KNOCKERS)} value={design.door.knocker} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, knocker: v } }))} />
            {design.door.knocker !== 'none' && design.door.knocker !== 'wreath' && (
              <OptionPicker
                options={[{ id: 'same', label: 'Same as handle' }, ...(Object.keys(HARDWARE) as HardwareId[]).map((id) => ({ id, label: HARDWARE[id].name }))]}
                value={design.door.knockerMetal ?? 'same'}
                swatch={(id) => (id === 'same' ? null : HARDWARE[id as HardwareId].color)}
                onChange={(v) => change((d) => ({ ...d, door: { ...d.door, knockerMetal: v === 'same' ? null : (v as HardwareId) } }))}
              />
            )}
            <Body muted style={{ fontSize: 13 }}>Name plaque</Body>
            <OptionPicker options={entries(DOOR_PLAQUES)} value={design.door.plaque} onChange={(v) => change((d) => ({ ...d, door: { ...d.door, plaque: v } }))} />
            {design.door.plaque !== 'none' && (
              <>
                <Body muted style={{ fontSize: 13 }}>Plaque colour</Body>
                <OptionPicker
                  options={[{ id: 'own', label: 'Its own' }, ...plaqueColors]}
                  value={design.door.plaqueColor ?? 'own'}
                  swatch={(id) => (id === 'own' ? null : id)}
                  onChange={(v) => change((d) => ({ ...d, door: { ...d.door, plaqueColor: v === 'own' ? null : v } }))}
                />
                <Body muted style={{ fontSize: 13 }}>Lettering</Body>
                <OptionPicker
                  options={[{ id: 'own', label: 'Its own' }, ...PLAQUE_INKS.map((x) => ({ id: x.color, label: x.name }))]}
                  value={design.door.plaqueInk ?? 'own'}
                  swatch={(id) => (id === 'own' ? null : id)}
                  onChange={(v) => change((d) => ({ ...d, door: { ...d.door, plaqueInk: v === 'own' ? null : v } }))}
                />
              </>
            )}
            {design.door.plaque !== 'none' && (
              <Field
                label="What the plaque says"
                value={plaqueText}
                onChangeText={setPlaqueText}
                onBlur={savePlaqueText}
                onSubmitEditing={savePlaqueText}
                placeholder={library?.name || 'Your library’s name'}
                maxLength={40}
                returnKeyType="done"
              />
            )}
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

      <Section title="Reading streak">
        <Body muted>A flip counter hangs from the front of your podium, counting the days in a row you’ve logged progress on a book you’re currently reading. Miss a day and it starts again from 0.</Body>
        <Toggle label="Show the reading streak on the podium" value={design.readingStreak} onChange={(v) => change((d) => ({ ...d, readingStreak: v }))} />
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

      <Section title="Book covers">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Books stand face-out on your shelves. Books without a cover picture get a drawn cover in this finish.</Body>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap', gap: 4, marginBottom: 10, backgroundColor: shade(PALETTES[design.palette].wall, -0.2), padding: 8, borderRadius: 8 }}>
          {SAMPLE_BOOKS.slice(0, 5).map((b) => (
            <Cover key={b.id} book={b} palette={PALETTES[design.palette]} spineStyle={design.spines.style} shelfHeight={90} />
          ))}
        </View>
        <OptionPicker options={entries(SPINE_STYLES)} value={design.spines.style} onChange={(v) => change((d) => ({ ...d, spines: { style: v } }))} />
      </Section>

      <Section title="Import books">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Bring your books over from Goodreads, StoryGraph or any reading tracker that exports a .csv file.</Body>
        <Button label="Import books" icon="import" kind="secondary" onPress={() => router.push('/import')} style={{ alignSelf: 'flex-start' }} />
      </Section>

      <Section title="Email updates">
        <Body muted style={{ marginBottom: 8, fontSize: 13 }}>
          We’ll email you when a book you shelved before its release day comes out, and when Discover finds the next book after one you’re waiting on.
        </Body>
        <Toggle
          label="Email me book news"
          value={library?.email_updates !== false}
          onChange={(v) => updateLibrary({ email_updates: v }).then(() => flash(v ? 'Email updates on' : 'Email updates off'), (e) => setError((e as Error).message))}
        />
      </Section>

      <Section title="Account">
        <Button label="Sign out" kind="ghost" icon="logout" onPress={() => supabase.auth.signOut()} style={{ alignSelf: 'flex-start' }} />
        <DeleteAccount bookTotal={books.length} />
      </Section>
    </Page>
  );
}

/** Watch the walkthrough again: all of it, or just the part you need. Afterwards you're brought back here. */
function Walkthrough() {
  const { start } = useTour();
  return (
    <Section title="Walkthrough">
      <Body muted style={{ marginBottom: 8, fontSize: 13 }}>Forgot how something works? Watch the whole tour again, or tap one part to see just that.</Body>
      <Button label="Watch the whole walkthrough" icon="play-circle-outline" onPress={() => start('all', '/customize')} style={{ alignSelf: 'flex-start' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {TOUR_PARTS.map((part) => (
          <Button key={part.id} label={part.label} icon={part.icon as IconName} kind="secondary" onPress={() => start(part.id, '/customize')} />
        ))}
      </View>
    </Section>
  );
}

/** Deletes your account for good, after a popup asking whether you're sure. */
function DeleteAccount({ bookTotal }: { bookTotal: number }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    const userId = session?.user.id;
    if (!userId) return;
    const sure = await confirm(
      'Delete your account?',
      `This permanently deletes your account and your library: ${bookCount(bookTotal)}, your tags, bookcases and room photos. It can’t be undone.`,
      'Delete account'
    );
    if (!sure) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(userId); // signs out, which takes you back to the sign-in screen
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <View style={{ marginTop: 16 }}>
      <Button label="Delete account" kind="danger" icon="delete-outline" onPress={remove} busy={busy} style={{ alignSelf: 'flex-start' }} />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const bookCount = (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`;

/** Name, rename and remove your own bookcases (up to three). A new one takes the first free place. */
function CustomShelvesEditor({ onError, onSaved }: { onError: (msg: string | null) => void; onSaved: (msg: string) => void }) {
  const { library, books, updateLibrary, updateDesign } = useLibrary();
  const p = usePalette();
  const mine = customShelves(library);
  const [names, setNames] = useState<Partial<Record<CustomShelf, string>>>(() => Object.fromEntries(mine.map((c) => [c.shelf, c.name])));
  const [newName, setNewName] = useState('');
  const free = CUSTOM_SHELVES.find((s) => !library?.[CUSTOM_SHELF_COLUMN[s]]);

  const save = async (shelf: CustomShelf, name: string | null, msg: string) => {
    try {
      await updateLibrary({ [CUSTOM_SHELF_COLUMN[shelf]]: name });
      onError(null);
      onSaved(msg);
      return true;
    } catch (e) {
      onError((e as Error).message);
      return false;
    }
  };

  const add = async () => {
    const name = newName.trim();
    if (!name || !free) return;
    if (mine.some((c) => c.name.toLowerCase() === name.toLowerCase())) return onError(`You already have a bookcase called “${name}”.`);
    if (await save(free, name, 'Bookcase added')) {
      setNames((n) => ({ ...n, [free]: name }));
      setNewName('');
    }
  };

  const remove = async (shelf: CustomShelf, name: string) => {
    if (books.some((b) => b.status === shelf)) return onError(`Move the books off “${name}” before removing it.`);
    if (!(await confirm(`Remove “${name}”?`, 'Its label along the bottom will disappear too.', 'Remove'))) return;
    if (await save(shelf, null, 'Bookcase removed')) {
      setNames((n) => ({ ...n, [shelf]: '' }));
      // Its own style and decorations go with it, so a new bookcase in its place starts fresh.
      await updateDesign((d) => ({ ...d, knickknacks: d.knickknacks.filter((k) => k.shelf !== shelf), bookcases: { ...d.bookcases, [shelf]: undefined } })).catch((e) => onError((e as Error).message));
    }
  };

  return (
    <View>
      {mine.map(({ shelf, name }) => {
        const draft = (names[shelf] ?? name).trim();
        return (
          <View key={shelf} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', paddingBottom: 4, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: shade(p.paper, -0.12) }}>
            <View style={{ flex: 1 }}>
              <Field label={`Bookcase · ${bookCount(books.filter((b) => b.status === shelf).length)}`} value={names[shelf] ?? name} onChangeText={(t) => setNames((n) => ({ ...n, [shelf]: t }))} maxLength={20} onSubmitEditing={() => draft && draft !== name && save(shelf, draft, 'Bookcase renamed')} />
            </View>
            <Button label="Rename" kind="secondary" style={{ marginBottom: 12 }} disabled={!draft || draft === name} onPress={() => save(shelf, draft, 'Bookcase renamed')} />
            <Button label="Remove" kind="ghost" style={{ marginBottom: 12, paddingHorizontal: 8 }} onPress={() => remove(shelf, name)} />
          </View>
        );
      })}
      {free ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Field label={mine.length ? 'Add another bookcase' : 'Name'} value={newName} onChangeText={setNewName} maxLength={20} placeholder={['Favourites', 'Re-reads', 'Signed copies'][mine.length]} onSubmitEditing={add} />
          </View>
          <Button label="Add" icon="plus" kind="secondary" style={{ marginBottom: 12 }} disabled={!newName.trim()} onPress={add} />
        </View>
      ) : (
        <Body muted style={{ fontSize: 13 }}>That’s all three. Remove one to make room for another.</Body>
      )}
    </View>
  );
}

/**
 * The username a new library name would give (as rename_library() makes it), and whether anyone else
 * has it: null while you haven't changed the name. `free` is null until the check comes back.
 */
function useNextUsername(name: string | null, current: string | undefined) {
  const username = name ? usernameFromName(name) : null;
  const keeps = !!username && !!current && (current === username || new RegExp(`^${username}_\\d{4}$`).test(current));
  const [checked, setChecked] = useState<{ username: string; free: boolean } | null>(null);
  useEffect(() => {
    if (!username || keeps) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const { data, error } = await supabase.rpc('username_available', { p_username: username });
      if (!cancelled && !error && typeof data === 'boolean') setChecked({ username, free: data });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, keeps]);
  if (!username) return null;
  if (keeps) return { username: current!, free: true };
  return { username, free: checked?.username === username ? checked.free : null };
}
