import { useState } from 'react';
import { View } from 'react-native';

import { CoverPicker } from '@/components/CoverPicker';
import { Body, Button, Chip, ChipRow, ErrorText, Field, Flames, Section, Stars, Toggle } from '@/components/ui';
import { GENRES } from '@/lib/discover';
import { today, useLibrary } from '@/lib/library';
import { customShelves, isValidDate, shelfLabel } from '@/lib/queries';
import { isReleaseDate, isReleased, releaseLabel } from '@/lib/releases';
import type { Book, BookStatus } from '@/lib/types';

export type BookFormValues = {
  title: string;
  author: string;
  edition: string;
  /** The cover picture's link, or null for none (a drawn cover). */
  cover_url: string | null;
  status: BookStatus;
  spice: number | null;
  genre: string | null;
  rating: number | null;
  owned: boolean;
  signed: boolean;
  signed_where: string;
  multiple_copies: boolean;
  copy_count: string;
  /** One link per line. */
  copy_links: string;
  /** Empty when unknown: set by itself when a book goes onto Currently Reading. */
  started_on: string;
  finished_on: string;
  total_pages: string;
  /** YYYY-MM-DD, YYYY-MM or YYYY; empty when unknown. */
  release_date: string;
  /** The series it's in, and its number there ("2", "2.5"); empty when none. */
  series: string;
  series_position: string;
  tagIds: string[];
};

export const formFromBook = (b?: Book): BookFormValues => ({
  title: b?.title ?? '',
  author: b?.author ?? '',
  edition: b?.edition ?? '',
  cover_url: b?.cover_url ?? null,
  status: b?.status ?? 'tbr',
  spice: b?.spice ?? null,
  genre: b?.genre ?? null,
  rating: b?.rating ?? null,
  owned: b?.owned ?? false,
  signed: b?.signed ?? false,
  signed_where: b?.signed_where ?? '',
  multiple_copies: b?.multiple_copies ?? false,
  copy_count: b?.copy_count ? String(b.copy_count) : '',
  copy_links: (b?.copy_links ?? []).join('\n'),
  started_on: b?.started_on ?? '',
  finished_on: b?.finished_on ?? '',
  total_pages: b?.total_pages ? String(b.total_pages) : '',
  release_date: b?.release_date ?? '',
  series: b?.series ?? '',
  series_position: b?.series_position != null ? String(b.series_position) : '',
  tagIds: b?.tagIds ?? [],
});

/** The links typed into the box, one per line (or separated by spaces); "example.com" becomes "https://example.com". */
export const copyLinks = (text: string) =>
  text
    .split(/\s+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => (/^https?:\/\//i.test(l) ? l : `https://${l}`));

/** Validate and convert to database columns. Throws a readable message on bad input. */
export function formToColumns(v: BookFormValues) {
  if (!v.title.trim()) throw new Error('Every book needs a title.');
  const pages = v.total_pages.trim() ? Number(v.total_pages) : null;
  if (pages != null && (!Number.isInteger(pages) || pages <= 0)) throw new Error('Pages should be a whole number above 0.');
  let finished = v.finished_on.trim() || null;
  if (v.status === 'read' && !finished) finished = today();
  if (finished && !isValidDate(finished)) throw new Error('Finish date should look like 2026-12-08.');
  const started = v.started_on.trim() || null;
  if (started && !isValidDate(started)) throw new Error('Start date should look like 2026-12-08.');
  if (started && started > today()) throw new Error('Start date can’t be in the future.');
  if (v.status === 'read' && started && finished && started > finished) throw new Error('Start date should be on or before the finish date.');
  const series = v.series.trim().slice(0, 200) || null;
  const position = series && v.series_position.trim() ? Number(v.series_position.trim().replace(',', '.')) : null;
  if (position != null && !(Number.isFinite(position) && position >= 0 && position < 10000)) throw new Error('Number in series should be a number, like 2 or 2.5.');
  const release = v.release_date.trim() || null;
  if (release && !isReleaseDate(release)) throw new Error('Release date should look like 2027-03-04 (or just 2027-03, or 2027).');
  // Signed and several copies are about copies you own, so they go when it isn't owned.
  const signed = v.owned && v.signed;
  const multiple = v.owned && v.multiple_copies;
  const copies = multiple && v.copy_count.trim() ? Number(v.copy_count) : null;
  if (copies != null && (!Number.isInteger(copies) || copies < 2 || copies > 999)) throw new Error('Number of copies should be a whole number, 2 or more.');
  const links = multiple ? copyLinks(v.copy_links) : [];
  if (links.length > 20) throw new Error('A book can have up to 20 links for its copies.');
  if (links.some((l) => l.length > 500)) throw new Error('One of the links is too long.');
  return {
    title: v.title.trim(),
    author: v.author.trim(),
    edition: v.edition.trim() || null,
    cover_url: v.cover_url,
    status: v.status,
    spice: v.spice,
    genre: v.genre,
    rating: v.rating,
    owned: v.owned,
    signed,
    signed_where: (signed && v.signed_where.trim()) || null,
    multiple_copies: multiple,
    copy_count: copies,
    copy_links: links,
    started_on: started,
    finished_on: finished,
    total_pages: pages,
    release_date: release,
    series,
    series_position: position,
  };
}

type FormProps = {
  value: BookFormValues;
  onChange: (v: BookFormValues) => void;
  showStatus?: boolean;
  /** Offer to add a cover yourself (components/CoverPicker.tsx). */
  showCover?: boolean;
  /** It's a book added by hand, so its cover and details are shared with other readers. */
  shared?: boolean;
};

export function BookForm({ value, onChange, showStatus = true, showCover = true, shared }: FormProps) {
  const { library } = useLibrary();
  const set = <K extends keyof BookFormValues>(k: K, v: BookFormValues[K]) => onChange({ ...value, [k]: v });

  const statuses: BookStatus[] = ['tbr', 'reading', 'read', 'dnf', ...customShelves(library).map((c) => c.shelf)];

  return (
    <View>
      <Field label="Title" value={value.title} onChangeText={(t) => set('title', t)} placeholder="The Name of the Book" />
      <Field label="Author" value={value.author} onChangeText={(t) => set('author', t)} placeholder="Author name" />
      <Field label="Edition (optional)" value={value.edition} onChangeText={(t) => set('edition', t)} maxLength={60} placeholder="e.g. Special edition, Audiobook" />
      <Body muted style={{ fontSize: 12, marginTop: -6, marginBottom: 12 }}>The same book can only be on a bookcase once, unless the copies are different editions.</Body>

      {showCover && <CoverPicker title={value.title} author={value.author} value={value.cover_url} onChange={(url) => set('cover_url', url)} shared={shared} />}

      {showStatus && (
        <Section title="Reading status">
          <ChipRow>
            {statuses.map((s) => (
              <Chip
                key={s}
                label={shelfLabel(s, library)}
                selected={value.status === s}
                onPress={() => {
                  // Finishing a re-read: an old finish date from before it began gives way to today.
                  const stale = !value.finished_on || (!!value.started_on && value.finished_on < value.started_on);
                  onChange({ ...value, status: s, finished_on: s === 'read' && stale ? today() : value.finished_on });
                }}
              />
            ))}
          </ChipRow>
        </Section>
      )}

      <Section title="Genre">
        <ChipRow>
          {GENRES.map((g) => (
            <Chip key={g} label={g} selected={value.genre === g} onPress={() => set('genre', value.genre === g ? null : g)} />
          ))}
        </ChipRow>
      </Section>

      <Section title="Your rating">
        <Stars value={value.rating} onChange={(v) => set('rating', v)} size={30} />
        <Body muted style={{ fontSize: 12, marginTop: 4 }}>Tap the left half of a star for a half star.</Body>
      </Section>

      <Section title="Spice">
        <Flames value={value.spice} onChange={(v) => set('spice', v)} size={28} />
      </Section>

      <TagPicker value={value.tagIds} onChange={(ids) => set('tagIds', ids)} />

      <Section title="Details">
        {(value.status === 'read' || value.status === 'reading' || !!value.started_on) && (
          <>
            <Field label="Start date (YYYY-MM-DD, optional)" value={value.started_on} onChangeText={(t) => set('started_on', t)} placeholder={value.status === 'reading' ? today() : 'When you started it'} autoCapitalize="none" />
            <Body muted style={{ fontSize: 12, marginTop: -6, marginBottom: 12 }}>Set by itself when you start reading a book; change it if it’s off.</Body>
          </>
        )}
        {(value.status === 'read' || value.finished_on) && (
          <Field label="Finish date (YYYY-MM-DD)" value={value.finished_on} onChangeText={(t) => set('finished_on', t)} placeholder={today()} autoCapitalize="none" />
        )}
        <ReleaseDateField value={value.release_date} onChange={(t) => set('release_date', t)} />
        <Field label="Series (optional)" value={value.series} onChangeText={(t) => set('series', t)} maxLength={200} placeholder="e.g. A Court of Thorns and Roses" />
        {!!value.series.trim() && (
          <Field label="Number in series (optional)" value={value.series_position} onChangeText={(t) => set('series_position', t.replace(/[^0-9.,]/g, ''))} keyboardType="decimal-pad" maxLength={6} placeholder="1" />
        )}
        <Body muted style={{ fontSize: 12, marginTop: -6, marginBottom: 12 }}>Found by itself for most books. Sorting a bookcase by author keeps each series together, in this order.</Body>
        <Field label="Total pages (optional)" value={value.total_pages} onChangeText={(t) => set('total_pages', t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="384" />
        <Toggle label="I own a physical copy" value={value.owned} onChange={(v) => set('owned', v)} />
        {value.owned && (
          <View style={{ marginLeft: 30 }}>
            <Toggle label="Signed copy" value={value.signed} onChange={(v) => set('signed', v)} />
            {value.signed && (
              <View style={{ marginLeft: 30, marginTop: 4 }}>
                <Field label="Where was it signed? (optional)" value={value.signed_where} onChangeText={(t) => set('signed_where', t)} maxLength={120} placeholder="e.g. Book signing at Waterstones" />
              </View>
            )}
            <Toggle label="I have more than one copy" value={value.multiple_copies} onChange={(v) => set('multiple_copies', v)} />
            {value.multiple_copies && (
              <View style={{ marginLeft: 30, marginTop: 4 }}>
                <Field label="How many copies? (optional)" value={value.copy_count} onChangeText={(t) => set('copy_count', t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={3} placeholder="2" />
                <Field
                  label="Links for the copies (optional, one per line)"
                  value={value.copy_links}
                  onChangeText={(t) => set('copy_links', t)}
                  multiline
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  placeholder={'e.g. a shop page or a photo of the special edition'}
                  style={{ minHeight: 80, textAlignVertical: 'top' }}
                />
              </View>
            )}
          </View>
        )}
      </Section>
    </View>
  );
}

/** The release date box, saying what the date typed means as you type it. */
export function ReleaseDateField({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const date = value.trim();
  return (
    <View>
      <Field
        label="Release date (YYYY-MM-DD, or just the year)"
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9-]/g, ''))}
        placeholder="e.g. 2027-03-04"
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        autoFocus={autoFocus}
      />
      {!!date && (
        <Body muted style={{ fontSize: 12, marginTop: -6, marginBottom: 12 }}>
          {isReleaseDate(date)
            ? isReleased(date)
              ? releaseLabel(date)
              : `${releaseLabel(date)}. It will glow on its shelf the day it comes out.`
            : 'Type it like 2027-03-04.'}
        </Body>
      )}
    </View>
  );
}

/** Your tags to tick for a book, and a box to make a new one (it's ticked straight away). */
export function TagPicker({ value, onChange, hint }: { value: string[]; onChange: (ids: string[]) => void; hint?: string }) {
  const { tags, createTag } = useLibrary();
  const [newTag, setNewTag] = useState('');
  const [tagError, setTagError] = useState<string | null>(null);

  const addTag = async () => {
    if (!newTag.trim()) return;
    setTagError(null);
    try {
      const existing = tags.find((t) => t.name.toLowerCase() === newTag.trim().toLowerCase());
      const tag = existing ?? (await createTag(newTag));
      if (!value.includes(tag.id)) onChange([...value, tag.id]);
      setNewTag('');
    } catch (e) {
      setTagError((e as Error).message);
    }
  };

  return (
    <Section title="Tags">
      {!!hint && <Body muted style={{ fontSize: 13, marginBottom: 8 }}>{hint}</Body>}
      <ChipRow>
        {tags.map((t) => (
          <Chip
            key={t.id}
            label={t.name}
            selected={value.includes(t.id)}
            onPress={() => onChange(value.includes(t.id) ? value.filter((x) => x !== t.id) : [...value, t.id])}
          />
        ))}
      </ChipRow>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', marginTop: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="New tag" value={newTag} onChangeText={setNewTag} placeholder="e.g. enemies to lovers" onSubmitEditing={addTag} />
        </View>
        <Button label="Add" kind="secondary" onPress={addTag} style={{ marginBottom: 12 }} />
      </View>
      <ErrorText>{tagError}</ErrorText>
    </Section>
  );
}
