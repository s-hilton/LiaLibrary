import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SequelWatch } from '@/components/SequelWatch';
import { Body, Button, Chip, ChipRow, ErrorText, Field, Heading, Page } from '@/components/ui';
import { today, useLibrary } from '@/lib/library';

export default function ProgressScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, updateBook, setStatus } = useLibrary();
  const book = books.find((b) => b.id === id);
  const [mode, setMode] = useState<'page' | 'percent'>(book?.progress_percent != null && book.progress_page == null ? 'percent' : 'page');
  const [page, setPage] = useState(book?.progress_page != null ? String(book.progress_page) : '');
  const [percent, setPercent] = useState(book?.progress_percent != null ? String(book.progress_percent) : '');
  const [total, setTotal] = useState(book?.total_pages ? String(book.total_pages) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Just marked finished: ask whether another book is to come before going back. */
  const [finished, setFinished] = useState(false);

  if (!book) return <Page><Heading>Book not found</Heading></Page>;

  const save = async () => {
    setError(null);
    const now = new Date().toISOString();
    try {
      if (mode === 'page') {
        const p = Number(page);
        const t = total ? Number(total) : null;
        if (!page || !Number.isInteger(p) || p < 0) throw new Error('Enter the page you’re on.');
        if (t != null && (!Number.isInteger(t) || t <= 0)) throw new Error('Total pages should be a whole number.');
        if (t != null && p > t) throw new Error(`The book only has ${t} pages.`);
        setBusy(true);
        await updateBook(book.id, { progress_page: p, progress_percent: null, total_pages: t, progress_updated_at: now });
      } else {
        const v = Number(percent);
        if (percent === '' || Number.isNaN(v) || v < 0 || v > 100) throw new Error('Enter a percentage from 0 to 100.');
        setBusy(true);
        await updateBook(book.id, { progress_percent: Math.round(v * 100) / 100, progress_page: null, progress_updated_at: now });
      }
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  if (finished && book.status === 'read') {
    return (
      <Page>
        <Heading sub={book.author}>Finished {book.title}!</Heading>
        <SequelWatch book={book} onDone={() => router.back()} />
      </Page>
    );
  }

  return (
    <Page>
      <Heading sub={book.author}>{book.title}</Heading>
      <ChipRow>
        <Chip label="Page number" selected={mode === 'page'} onPress={() => setMode('page')} />
        <Chip label="Percentage" selected={mode === 'percent'} onPress={() => setMode('percent')} />
      </ChipRow>
      <View style={{ marginTop: 16 }}>
        {mode === 'page' ? (
          <>
            <Field label="I’m on page" value={page} onChangeText={(t) => setPage(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus placeholder="142" onSubmitEditing={save} />
            <Field label="Out of (total pages, optional)" value={total} onChangeText={(t) => setTotal(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="384" />
          </>
        ) : (
          <Field label="Percent read" value={percent} onChangeText={(t) => setPercent(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" autoFocus placeholder="45" onSubmitEditing={save} />
        )}
      </View>
      <ErrorText>{error}</ErrorText>
      <Button label="Save progress" icon="bookmark-check" onPress={save} busy={busy} />
      <Body muted style={{ marginTop: 18, marginBottom: 8 }}>Done with it?</Body>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Finished!" kind="secondary" icon="check-decagram" style={{ flex: 1 }} onPress={async () => { await setStatus(book.id, 'read', today()); setFinished(true); }} />
        <Button label="DNF" kind="secondary" icon="close-octagon-outline" style={{ flex: 1 }} onPress={async () => { await setStatus(book.id, 'dnf'); router.back(); }} />
      </View>
    </Page>
  );
}
