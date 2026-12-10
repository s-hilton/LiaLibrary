import { router } from 'expo-router';
import { useState } from 'react';

import { BookForm, formFromBook, formToColumns, type BookFormValues } from '@/components/BookForm';
import { Button, ErrorText, Heading, Page } from '@/components/ui';
import { findCover } from '@/lib/discover';
import { useLibrary } from '@/lib/library';

export default function NewBookScreen() {
  const { addBook, startReading, updateBook } = useLibrary();
  const [value, setValue] = useState<BookFormValues>(formFromBook());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const cols = formToColumns(value);
      const book = await addBook({ ...cols, status: cols.status === 'reading' ? 'tbr' : cols.status }, value.tagIds);
      if (cols.status === 'reading') await startReading(book.id);
      // Find the real cover in the background: the book shows its drawn cover until one turns up.
      if (!book.cover_url) {
        findCover(book.title, book.author)
          .then((cover_url) => (cover_url ? updateBook(book.id, { cover_url }) : undefined))
          .catch(() => {}); // keep the drawn cover if the save fails
      }
      router.replace({ pathname: '/book/[id]', params: { id: book.id } });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Page>
      <Heading sub="Add it by hand. To search for books, use Discover (the star).">New book</Heading>
      <Button label="Import from Goodreads" icon="import" kind="secondary" onPress={() => router.push('/import')} style={{ marginBottom: 16 }} />
      <BookForm value={value} onChange={setValue} />
      <ErrorText>{error}</ErrorText>
      <Button label="Add to library" icon="book-plus" onPress={save} busy={busy} style={{ marginTop: 16 }} />
    </Page>
  );
}
