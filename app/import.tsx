// Import books from a Goodreads library export (.csv): choose the file, see what will come in, then add it.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, ErrorText, Heading, Page, Section, Toggle } from '@/components/ui';
import { findCovers } from '@/lib/discover';
import { bookKey, readGoodreadsExport, withoutSeries, type GoodreadsImport } from '@/lib/goodreads';
import { useLibrary } from '@/lib/library';
import { pickTextFile } from '@/lib/pickTextFile';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function ImportScreen() {
  const { books, importBooks, updateBook } = useLibrary();
  const [file, setFile] = useState<{ name: string; found: GoodreadsImport } | null>(null);
  const [shelvesAsTags, setShelvesAsTags] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    setError(null);
    try {
      const picked = await pickTextFile(['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'text/plain']);
      if (!picked) return;
      const existing = new Set(books.flatMap((b) => [bookKey(b.title, b.author), bookKey(withoutSeries(b.title), b.author), ...(b.source_key ? [b.source_key] : [])]));
      setFile({ name: picked.name, found: readGoodreadsExport(picked.text, existing) });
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
      const added = await importBooks(
        file.found.books.map(({ shelves, ...input }) => ({ input, tagNames: shelvesAsTags ? shelves : [] })),
        setSaved
      );
      setDone(added.length);
      setFile(null);
      // Goodreads exports have no pictures: find covers in the background, keeping the drawn ones until they arrive.
      findCovers(added, (id, cover_url) => updateBook(id, { cover_url }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setSaved(null);
    }
  };

  const found = file?.found;
  const count = (s: string) => found?.books.filter((b) => b.status === s).length ?? 0;
  const tagCount = new Set(found?.books.flatMap((b) => b.shelves.map((t) => t.toLowerCase()))).size;

  return (
    <Page>
      <Heading sub="Bring your shelves, ratings and read dates over from Goodreads.">Import from Goodreads</Heading>

      {done != null ? (
        <Section title="Done">
          <Body>
            {done ? `Added ${plural(done, 'book')} to your library. Covers are being found in the background; until one turns up, a book keeps its drawn cover.` : 'Nothing new to add.'}
          </Body>
          <Button label="Go to my library" icon="bookshelf" onPress={() => router.navigate('/')} style={{ marginTop: 14 }} />
          <Button label="Import another file" kind="ghost" onPress={() => setDone(null)} style={{ marginTop: 6 }} />
        </Section>
      ) : (
        <>
          <Section title="1. Export from Goodreads">
            <Body>On the Goodreads website (the app can’t do this), go to My Books, then Import and export under Tools on the left. Press Export Library, wait for the link to appear, and download the .csv file.</Body>
          </Section>

          <Section title="2. Choose that file">
            <Button label={file ? 'Choose a different file' : 'Choose Goodreads file'} icon="file-upload-outline" kind={file ? 'secondary' : 'primary'} onPress={choose} disabled={busy} />
          </Section>

          {found && (
            <Section title="3. Import">
              <Body muted style={{ marginBottom: 8 }}>{file.name}</Body>
              {found.books.length ? (
                <>
                  <Body>{plural(found.books.length, 'book')} to add:</Body>
                  <View style={{ marginVertical: 6, marginLeft: 8 }}>
                    {count('read') > 0 && <Body>• {count('read')} read</Body>}
                    {count('reading') > 0 && <Body>• {count('reading')} currently reading</Body>}
                    {count('tbr') > 0 && <Body>• {count('tbr')} to be read</Body>}
                    {count('dnf') > 0 && <Body>• {count('dnf')} did not finish</Body>}
                  </View>
                </>
              ) : (
                <Body>Every book in this file is already in your library.</Body>
              )}
              {found.duplicates > 0 && <Body muted>{plural(found.duplicates, 'book')} already in your library will be skipped.</Body>}
              {tagCount > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Toggle label={`Turn your other Goodreads shelves into tags (${plural(tagCount, 'tag')})`} value={shelvesAsTags} onChange={setShelvesAsTags} />
                </View>
              )}
              <Body muted style={{ fontSize: 13, marginTop: 6 }}>
                Ratings, read dates, page counts and owned copies come along too. Shelves named after a genre (like “fantasy”) set the book’s genre.
              </Body>
              {found.books.length > 0 && (
                <Button
                  label={busy ? `Adding ${saved ?? 0} of ${found.books.length}…` : `Import ${plural(found.books.length, 'book')}`}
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
