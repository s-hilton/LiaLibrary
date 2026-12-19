// Import books from a reading tracker's library export (.csv): Goodreads, StoryGraph, LibraryThing, Hardcover,
// BookWyrm, Libib or any spreadsheet with a Title column. Choose the file, see what will come in, then add it.
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { Body, Button, ErrorText, Heading, OptionPicker, Page, Section, Toggle } from '@/components/ui';
import { duplicateKey } from '@/lib/duplicates';
import { useLibrary } from '@/lib/library';
import { pickTextFile } from '@/lib/pickTextFile';
import { readReadingExport, type ImportDates, type ReadingImport } from '@/lib/readingImport';
import { CUSTOM_SHELF_COLUMN, CUSTOM_SHELVES } from '@/lib/types';

// Phones label .csv files inconsistently (text/csv, text/comma-separated-values, application/octet-stream…),
// so there any file may be chosen and the file is checked once read. Browsers go by the extension.
const FILE_TYPES =
  Platform.OS === 'web'
    ? ['.csv', '.tsv', '.txt', 'text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'application/vnd.ms-excel', 'text/plain']
    : ['*/*'];

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** "their read date", "their start date" or "their read and start dates", for the dates being filled in. */
const datesWord = (dates: ImportDates[]) => {
  const finish = dates.some((d) => d.finished_on);
  const start = dates.some((d) => d.started_on);
  return finish && start ? 'their read and start dates' : start ? 'their start date' : 'their read date';
};

export default function ImportScreen() {
  const { books, library, importBooks, setImportDates } = useLibrary();
  const [file, setFile] = useState<{ name: string; text: string; found: ReadingImport } | null>(null);
  const [unsureAs, setUnsureAs] = useState<'tbr' | 'read'>('tbr');
  const [shelvesAsTags, setShelvesAsTags] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [done, setDone] = useState<{ added: number; dated: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const read = (text: string, unsure: 'tbr' | 'read') =>
    readReadingExport(text, {
      existing: new Set(books.flatMap((b) => [duplicateKey(b), ...(b.source_key ? [b.source_key] : [])])),
      known: new Map(
        books
          .filter((b) => !b.started_on || (b.status === 'read' && !b.finished_on))
          .flatMap((b) => [[duplicateKey(b), b] as const, ...(b.source_key ? [[b.source_key, b] as const] : [])])
      ),
      customShelves: CUSTOM_SHELVES.flatMap((status) => {
        const name = library?.[CUSTOM_SHELF_COLUMN[status]];
        return name ? [{ status, name }] : [];
      }),
      unsure,
    });

  const choose = async () => {
    setError(null);
    try {
      const picked = await pickTextFile(FILE_TYPES);
      if (!picked) return;
      if (/\.(xlsx?|numbers|ods|pdf|zip)$/i.test(picked.name)) {
        throw new Error('That’s not a .csv file. Save or export it as CSV (comma-separated values) first, then choose that file.');
      }
      setFile({ name: picked.name, text: picked.text, found: read(picked.text, unsureAs) });
      setDone(null);
    } catch (e) {
      setFile(null);
      setError((e as Error).message);
    }
  };

  const start = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setSaved(0);
    try {
      const added = file.found.books.length
        ? await importBooks(
            file.found.books.map(({ shelves, ...input }) => ({
              // A series from the file is kept as it is; the rest are looked up in the background.
              input: input.series ? { ...input, series_checked_at: new Date().toISOString() } : input,
              tagNames: shelvesAsTags ? shelves : [],
            })),
            setSaved
          )
        : [];
      await setImportDates(file.found.dates);
      setDone({ added: added.length, dated: file.found.dates.length });
      setFile(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setSaved(null);
    }
  };

  const changeUnsure = (v: 'tbr' | 'read') => {
    setUnsureAs(v);
    if (file) setFile({ ...file, found: read(file.text, v) });
  };

  const found = file?.found;
  const from = found?.source ?? 'your reading app';
  const count = (s: string) => found?.books.filter((b) => b.status === s).length ?? 0;
  const tagCount = new Set(found?.books.flatMap((b) => b.shelves.map((t) => t.toLowerCase()))).size;

  return (
    <Page>
      <Heading sub="Bring your books, shelves, ratings, and start and finish dates over from Goodreads, StoryGraph or any reading tracker that exports a .csv file.">Import your books</Heading>

      {done != null ? (
        <Section title="Done">
          <Body>
            {done.added ? `Added ${plural(done.added, 'book')} to your library. Covers are being found in the background; until one turns up, a book keeps its drawn cover.` : done.dated ? '' : 'Nothing new to add.'}
            {done.dated ? `${done.added ? ' ' : ''}Filled in missing dates on ${plural(done.dated, 'book')} already in your library.` : ''}
          </Body>
          <Button label="Go to my library" icon="bookshelf" onPress={() => router.navigate('/')} style={{ marginTop: 14 }} />
          <Button label="Import another file" kind="ghost" onPress={() => setDone(null)} style={{ marginTop: 6 }} />
        </Section>
      ) : (
        <>
          <Section title="1. Export your library">
            <Body style={{ marginBottom: 6 }}>
              <Body style={{ fontWeight: '700' }}>Goodreads: </Body>on the website (the app can’t do this), go to My Books, then Import and export under Tools on the left. Press Export Library, wait for the link, and download the .csv file.
            </Body>
            <Body style={{ marginBottom: 6 }}>
              <Body style={{ fontWeight: '700' }}>StoryGraph: </Body>tap your profile picture, then Manage Account, scroll to Export StoryGraph Library, and press Generate export. Download the .csv when it’s ready.
            </Body>
            <Body>
              <Body style={{ fontWeight: '700' }}>Anything else: </Body>LibraryThing, Hardcover, BookWyrm, Libib and most trackers have an export in their settings. A spreadsheet works too: save it as .csv with a Title column, plus any of Author, Status or Shelf, Date Read, Rating, Cover, Pages and Tags.
            </Body>
          </Section>

          <Section title="2. Choose that file">
            <Button label={file ? 'Choose a different file' : 'Choose .csv file'} icon="file-upload-outline" kind={file ? 'secondary' : 'primary'} onPress={choose} disabled={busy} />
          </Section>

          {found && (
            <Section title="3. Import">
              <Body muted style={{ marginBottom: 8 }}>
                {file.name}
                {found.source ? ` · from ${found.source}` : ''}
              </Body>
              {found.books.length ? (
                <>
                  <Body>{plural(found.books.length, 'book')} to add:</Body>
                  <View style={{ marginVertical: 6, marginLeft: 8 }}>
                    {count('read') > 0 && <Body>• {count('read')} read</Body>}
                    {count('reading') > 0 && <Body>• {count('reading')} currently reading</Body>}
                    {count('tbr') > 0 && <Body>• {count('tbr')} to be read</Body>}
                    {count('dnf') > 0 && <Body>• {count('dnf')} did not finish</Body>}
                    {CUSTOM_SHELVES.map((c) => count(c) > 0 && <Body key={c}>• {count(c)} on {library?.[CUSTOM_SHELF_COLUMN[c]] ?? 'your own bookcase'}</Body>)}
                  </View>
                </>
              ) : (
                <Body>Every book in this file is already in your library.</Body>
              )}
              {found.dates.length > 0 && (
                <Body>
                  {plural(found.dates.length, 'book')} already in your library will get {datesWord(found.dates)} from {from}. Dates you already have are kept.
                </Body>
              )}
              {found.duplicates > 0 && <Body muted>{plural(found.duplicates, 'book')} already in your library will be skipped.</Body>}
              {found.unsure > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Body>{plural(found.unsure, 'book')} {found.unsure === 1 ? 'doesn’t' : 'don’t'} say whether you’ve read {found.unsure === 1 ? 'it' : 'them'}. Put {found.unsure === 1 ? 'it' : 'them'} on:</Body>
                  <OptionPicker
                    options={[{ id: 'tbr', label: 'To be read' }, { id: 'read', label: 'Read' }]}
                    value={unsureAs}
                    onChange={changeUnsure}
                  />
                </View>
              )}
              {tagCount > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Toggle label={`Turn your other shelves and tags into tags here (${plural(tagCount, 'tag')})`} value={shelvesAsTags} onChange={setShelvesAsTags} />
                </View>
              )}
              <Body muted style={{ fontSize: 13, marginTop: 6 }}>
                {found.understood.length ? `Found in this file: title, ${found.understood.join(', ')}. ` : 'This file only has titles. '}
                Shelves named after a genre (like “fantasy”) set the book’s genre, and a shelf named like one of your own bookcases puts the book there. Books without a cover in the file get one found in the background.
              </Body>
              {(found.books.length > 0 || found.dates.length > 0) && (
                <Button
                  label={busy ? `Adding ${saved ?? 0} of ${found.books.length}…` : found.books.length ? `Import ${plural(found.books.length, 'book')}` : 'Add dates'}
                  icon="import"
                  onPress={start}
                  busy={busy}
                  style={{ marginTop: 14 }}
                />
              )}
            </Section>
          )}
        </>
      )}

      <ErrorText>{error}</ErrorText>
    </Page>
  );
}
