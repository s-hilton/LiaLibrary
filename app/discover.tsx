import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { BookDetailsSheet, SpiceLine } from '@/components/BookDetailsSheet';
import { watchPatch } from '@/components/SequelWatch';
import { Body, Button, Chip, ChipRow, ErrorText, Field, Heading, Icon, Page, Section, Toggle, usePalette } from '@/components/ui';
import { shade } from '@/lib/design';
import { GENRES, isTypicalTag, searchBooks, tagsOf, TROPES, type DiscoverResult } from '@/lib/discover';
import { useResultSpice, type ResultSpice } from '@/lib/discoverSpice';
import { serif } from '@/lib/fonts';
import { useLibrary } from '@/lib/library';
import { isReleased, releaseLabel, useToday } from '@/lib/releases';
import type { Book } from '@/lib/types';

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const norm = (s: string) => s.trim().toLowerCase();

/** Spice filter choices: a level 0–5, or books nobody has rated. */
type SpicePick = number | 'unrated';
const SPICE_PICKS: { id: SpicePick; label: string }[] = [
  { id: 0, label: 'None' },
  { id: 1, label: '1' },
  { id: 2, label: '2' },
  { id: 3, label: '3' },
  { id: 4, label: '4' },
  { id: 5, label: '5' },
  { id: 'unrated', label: 'Not rated' },
];

/** How many tags to offer before "More tags". */
const TAGS_SHOWN = 18;

export default function DiscoverScreen() {
  const { books, tags: myTags, addBook, updateBook } = useLibrary();
  const p = usePalette();
  const today = useToday();
  const [text, setText] = useState('');
  const [browse, setBrowse] = useState<string | null>(null);
  const [results, setResults] = useState<DiscoverResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [open, setOpen] = useState<DiscoverResult | null>(null);
  // Filters on the results.
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [spiceFilter, setSpiceFilter] = useState<SpicePick[]>([]);
  const [hideOwned, setHideOwned] = useState(false);
  const [allTags, setAllTags] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const inLibrary = useCallback(
    (r: DiscoverResult) => books.find((b) => b.source_key === r.key || (norm(b.title) === norm(r.title) && norm(b.author) === norm(r.author))),
    [books]
  );
  const { spiceOf, lookUpNow } = useResultSpice(results, (r) => {
    const b = inLibrary(r);
    return b ? b.spice : undefined;
  });

  const search = async (subject: string | null = browse) => {
    if (!subject && !text.trim()) {
      abort.current?.abort();
      setBrowse(null);
      setResults(null);
      return;
    }
    abort.current?.abort();
    abort.current = new AbortController();
    setBrowse(subject);
    setLoading(true);
    setError(null);
    setTagFilter([]);
    setSpiceFilter([]);
    setAllTags(false);
    try {
      setResults(await searchBooks(subject ? [subject] : [], text, abort.current.signal));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError('Search isn’t reachable right now. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const tagsByKey = useMemo(() => new Map((results ?? []).map((r) => [r.key, tagsOf(r.subjects)])), [results]);
  /** A result's tags, with Readark's subgenres once its spice lookup brings them. */
  const tagsFor = (r: DiscoverResult, s: ResultSpice | undefined) => {
    const base = tagsByKey.get(r.key) ?? [];
    const extra = s?.state === 'done' ? (s.readark?.subgenres ?? []).map((g) => g.name) : [];
    return extra.length ? [...new Set([...base, ...extra])] : base;
  };

  const rows = (results ?? []).map((r) => {
    const s = spiceOf(r);
    return { r, s, tags: tagsFor(r, s), owned: inLibrary(r) };
  });

  // Tags to filter by: those the results share, the app's usual genres and tropes first.
  const tagCounts = new Map<string, number>();
  for (const row of rows) for (const t of row.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  const minCount = rows.length > 12 ? 2 : 1;
  const offered = [...tagCounts]
    .filter(([t, n]) => n >= minCount || tagFilter.includes(t))
    .sort(([a, x], [b, y]) => Number(isTypicalTag(b)) - Number(isTypicalTag(a)) || y - x || a.localeCompare(b))
    .map(([t, n]) => ({ t, n }));
  const shownTags = allTags ? offered : offered.slice(0, TAGS_SHOWN);

  const spiceMatches = (s: ResultSpice | undefined) => {
    if (!spiceFilter.length) return true;
    if (s?.state !== 'done') return false;
    return s.spice == null ? spiceFilter.includes('unrated') : spiceFilter.includes(s.spice);
  };
  const shown = rows.filter((row) => tagFilter.every((t) => row.tags.includes(t)) && spiceMatches(row.s) && !(hideOwned && row.owned));
  const stillChecking = spiceFilter.length ? rows.filter((row) => row.s?.state !== 'done').length : 0;
  const filtering = tagFilter.length > 0 || spiceFilter.length > 0 || hideOwned;

  const add = async (r: DiscoverResult) => {
    setAdding(r.key);
    const s = spiceOf(r);
    const found = s?.state === 'done' && s.spice != null && (s.source === 'readark' || s.source === 'ai') ? s : null;
    try {
      await addBook({
        title: r.title,
        author: r.author,
        status: 'tbr',
        cover_url: r.coverUrl,
        total_pages: r.pages,
        source_key: r.key,
        release_date: r.released,
        release_checked_at: r.released ? new Date().toISOString() : null,
        genre: tagsFor(r, s).find((t) => GENRES.includes(t)) ?? null,
        ...(found ? { spice: found.spice, spice_source: found.source as 'readark' | 'ai', spice_checked_at: new Date().toISOString() } : {}),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(null);
    }
  };

  // Books you said have more to come: the next one once it's announced, else still watching.
  const awaited = books
    .filter((b) => b.sequel_awaited_at)
    .sort((a, b) => Number(!!b.sequel_found) - Number(!!a.sequel_found) || (b.sequel_awaited_at ?? '').localeCompare(a.sequel_awaited_at ?? ''));
  const sequelOwned = (b: Book) => {
    const f = b.sequel_found;
    return f ? books.find((x) => x.source_key === f.key || (norm(x.title) === norm(f.title) && norm(x.author) === norm(f.author))) : undefined;
  };
  /** Puts the next book on your TBR and stops watching: its release day is celebrated when it comes. */
  const addSequel = async (b: Book) => {
    const f = b.sequel_found;
    if (!f) return;
    setAdding(`sequel:${b.id}`);
    setError(null);
    try {
      await addBook({
        title: f.title,
        author: f.author,
        status: 'tbr',
        cover_url: f.cover,
        source_key: f.key,
        release_date: f.released,
        release_checked_at: f.released ? new Date().toISOString() : null,
        genre: b.genre,
        ...(f.series ? { series: f.series.slice(0, 200), series_position: f.position, series_checked_at: new Date().toISOString() } : {}),
      });
      await updateBook(b.id, watchPatch(false));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAdding(null);
    }
  };
  const stopWatching = (b: Book) => updateBook(b.id, watchPatch(false)).catch((e) => setError((e as Error).message));

  const openBook = (r: DiscoverResult) => {
    setOpen(r);
    lookUpNow(r);
  };

  return (
    <Page>
      <Heading sub="Look up anything, then narrow the results with tags and spice. Tap a book to read its synopsis.">Discover</Heading>
      <Field
        label="Search (title, author, series, topic, anything)"
        value={text}
        onChangeText={setText}
        placeholder="e.g. vampire court, Sarah J. Maas, dragons"
        onSubmitEditing={() => search(null)}
        returnKeyType="search"
      />
      <Button label="Search" icon="magnify" onPress={() => search(null)} busy={loading && !browse} disabled={!text.trim()} />

      {!results && !loading && (
        <>
          {awaited.length > 0 && (
            <Section title="Waiting for what’s next">
              <Body muted style={{ fontSize: 13, marginBottom: 4 }}>Books you said have more to come. We keep an eye out and the next one shows up here once it’s announced.</Body>
              {awaited.map((b) => {
                const f = b.sequel_found;
                const mine = sequelOwned(b);
                const cover = f?.cover ?? null;
                return (
                  <View key={b.id} style={[styles.result, { borderBottomColor: shade(p.paper, -0.12) }]}>
                    <Pressable
                      onPress={() => router.push({ pathname: '/book/[id]', params: { id: mine?.id ?? b.id } })}
                      style={({ pressed }) => [styles.open, { opacity: pressed ? 0.6 : 1 }]}
                      accessibilityRole="button"
                      accessibilityLabel={f ? `${f.title}, next after ${b.title}` : `Waiting for the book after ${b.title}`}>
                      {cover ? (
                        <Image source={{ uri: cover }} style={styles.cover} />
                      ) : (
                        <View style={[styles.cover, styles.waiting, { backgroundColor: shade(p.paper, -0.15) }]}>
                          <Icon name={f ? 'book-outline' : 'help'} size={22} color={p.paperInk} style={{ opacity: 0.4 }} />
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 2 }}>
                        {f ? (
                          <>
                            <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={2}>{f.title}</Text>
                            <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>{f.author || 'Unknown author'}</Text>
                            <View style={[styles.upcoming, { backgroundColor: p.accent }]}>
                              <Icon name={f.released && isReleased(f.released, today) ? 'party-popper' : 'calendar-star'} size={12} color="#fff" />
                              <Text style={styles.upcomingText}>
                                {!f.released ? 'Announced · no date yet' : isReleased(f.released, today) ? `Out now · ${releaseLabel(f.released, today)}` : `Coming · ${releaseLabel(f.released, today)}`}
                              </Text>
                            </View>
                            <Text style={{ color: p.paperInk, opacity: 0.55, fontSize: 12 }} numberOfLines={1}>
                              Next after {b.title}{f.series ? ` · ${f.series}${f.position != null ? ` #${f.position}` : ''}` : ''}
                            </Text>
                          </>
                        ) : (
                          <>
                            <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={2}>The book after {b.title}</Text>
                            <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>{b.author || 'Unknown author'}</Text>
                            <Text style={{ color: p.paperInk, opacity: 0.55, fontSize: 12 }}>Not announced yet · keeping an eye out</Text>
                          </>
                        )}
                      </View>
                    </Pressable>
                    {f && mine ? (
                      <Pressable onPress={() => stopWatching(b)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${f.title} is in your library. Stop watching`}>
                        <Text style={{ color: p.accent, fontWeight: '700', fontSize: 12, width: 56, textAlign: 'center' }}>In library{'\n'}✓ Done</Text>
                      </Pressable>
                    ) : f ? (
                      <Button label="TBR" icon="plus" kind="secondary" busy={adding === `sequel:${b.id}`} onPress={() => addSequel(b)} />
                    ) : (
                      <Pressable onPress={() => stopWatching(b)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Stop watching for the book after ${b.title}`}>
                        <Icon name="bell-off-outline" size={22} color={p.paperInk} style={{ opacity: 0.5 }} />
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </Section>
          )}
          <Section title="Or browse a genre">
            <ChipRow>{GENRES.map((g) => <Chip key={g} label={g} onPress={() => search(g)} />)}</ChipRow>
          </Section>
          <Section title="…or a trope">
            <ChipRow>{TROPES.map((t) => <Chip key={t} label={t} onPress={() => search(t)} />)}</ChipRow>
          </Section>
          {myTags.length > 0 && (
            <Section title="…or one of your tags">
              <ChipRow>{myTags.map((t) => <Chip key={t.id} label={t.name} onPress={() => search(t.name)} />)}</ChipRow>
            </Section>
          )}
        </>
      )}

      <ErrorText>{error}</ErrorText>
      {loading && <ActivityIndicator style={{ marginTop: 16 }} color={p.accent} />}

      {results && !loading && (
        <>
          {browse && (
            <View style={styles.browsing}>
              <Body muted style={{ fontSize: 14 }}>Browsing</Body>
              <Chip label={browse} selected icon="close" onPress={() => search(null)} />
            </View>
          )}

          {results.length > 0 && (
            <Section
              title="Filter results"
              right={
                filtering ? (
                  <Pressable onPress={() => { setTagFilter([]); setSpiceFilter([]); setHideOwned(false); }} hitSlop={8}>
                    <Text style={{ color: p.accent, fontWeight: '600' }}>Clear</Text>
                  </Pressable>
                ) : null
              }>
              {offered.length > 0 && (
                <>
                  <Text style={[styles.label, { color: p.paperInk }]}>Tags · every pick must match</Text>
                  <ChipRow>
                    {shownTags.map(({ t, n }) => (
                      <Chip key={t} label={`${t} (${n})`} selected={tagFilter.includes(t)} onPress={() => setTagFilter((l) => toggle(l, t))} />
                    ))}
                    {offered.length > TAGS_SHOWN && (
                      <Chip label={allTags ? 'Fewer tags' : `More tags (${offered.length - TAGS_SHOWN})`} icon={allTags ? 'chevron-up' : 'chevron-down'} onPress={() => setAllTags((v) => !v)} />
                    )}
                  </ChipRow>
                </>
              )}
              <Text style={[styles.label, { color: p.paperInk, marginTop: 10 }]}>Spice</Text>
              <ChipRow>
                {SPICE_PICKS.map((o) => (
                  <Chip
                    key={String(o.id)}
                    label={o.label}
                    icon={typeof o.id === 'number' && o.id > 0 ? 'fire' : undefined}
                    selected={spiceFilter.includes(o.id)}
                    onPress={() => setSpiceFilter((l) => toggle(l, o.id))}
                  />
                ))}
              </ChipRow>
              <View style={{ marginTop: 6 }}>
                <Toggle label="Hide books already in my library" value={hideOwned} onChange={setHideOwned} />
              </View>
            </Section>
          )}

          <Section title={results.length === 0 ? 'No results' : filtering ? `${shown.length} of ${results.length} results` : `${results.length} results`}>
            {results.length === 0 && <Body muted>Try other words, or fewer of them.</Body>}
            {results.length > 0 && shown.length === 0 && <Body muted>Nothing matches every filter. Try removing one.</Body>}
            {stillChecking > 0 && <Body muted style={{ fontSize: 13, marginBottom: 6 }}>Still finding spice for {stillChecking} more…</Body>}
            {shown.map(({ r, s, tags, owned }) => (
              <View key={r.key} style={[styles.result, { borderBottomColor: shade(p.paper, -0.12) }]}>
                <Pressable
                  onPress={() => openBook(r)}
                  style={({ pressed }) => [styles.open, { opacity: pressed ? 0.6 : 1 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.title}: open synopsis`}>
                  {r.coverUrl ? (
                    <Image source={{ uri: r.coverUrl }} style={styles.cover} />
                  ) : (
                    <View style={[styles.cover, { backgroundColor: shade(p.paper, -0.15) }]} />
                  )}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.title, { color: p.paperInk }]} numberOfLines={2}>{r.title}</Text>
                    <Text style={{ color: p.paperInk, opacity: 0.7 }} numberOfLines={1}>
                      {r.author || 'Unknown author'}{r.released && isReleased(r.released, today) ? ` · ${r.released.slice(0, 4)}` : !r.released && r.year ? ` · ${r.year}` : ''}
                    </Text>
                    {!!r.released && !isReleased(r.released, today) && (
                      <View style={[styles.upcoming, { backgroundColor: p.accent }]}>
                        <Icon name="calendar-star" size={12} color="#fff" />
                        <Text style={styles.upcomingText}>Not out yet · {releaseLabel(r.released, today)}</Text>
                      </View>
                    )}
                    <SpiceLine spice={s} compact />
                    {tags.length > 0 && (
                      <Text style={{ color: p.paperInk, opacity: 0.55, fontSize: 12 }} numberOfLines={1}>
                        {tags.slice(0, 4).join(' · ')}
                      </Text>
                    )}
                  </View>
                  <Icon name="chevron-right" size={26} color={p.accent} />
                </Pressable>
                {owned ? (
                  <Text style={{ color: p.accent, fontWeight: '700', fontSize: 12, width: 56, textAlign: 'center' }}>In library</Text>
                ) : (
                  <Button label="TBR" icon="plus" kind="secondary" busy={adding === r.key} onPress={() => add(r)} />
                )}
              </View>
            ))}
          </Section>
        </>
      )}

      <BookDetailsSheet
        result={open}
        spice={open ? spiceOf(open) : undefined}
        tags={open ? tagsFor(open, spiceOf(open)) : []}
        selectedTags={tagFilter}
        canFilter={(t) => tagCounts.has(t)}
        onTagPress={(t) => setTagFilter((l) => toggle(l, t))}
        inLibrary={!!(open && inLibrary(open))}
        adding={!!open && adding === open.key}
        onAdd={() => open && add(open)}
        onOpenInLibrary={() => {
          const b = open && inLibrary(open);
          setOpen(null);
          if (b) router.push({ pathname: '/book/[id]', params: { id: b.id } });
        }}
        onClose={() => setOpen(null)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: 1 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  cover: { width: 48, height: 72, borderRadius: 3 },
  title: { fontFamily: serif, fontSize: 16, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600', opacity: 0.75, marginBottom: 6 },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginVertical: 1 },
  upcomingText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  waiting: { alignItems: 'center', justifyContent: 'center' },
  browsing: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
});
