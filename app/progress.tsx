import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SequelWatch } from '@/components/SequelWatch';
import { Body, Button, Chip, ChipRow, ErrorText, Field, Heading, Page } from '@/components/ui';
import { today, useLibrary } from '@/lib/library';
import { formatMinutes } from '@/lib/queries';

/** Minutes typed into a box: digits only, at most 59. */
const clampMinutes = (t: string) => {
  const d = t.replace(/[^0-9]/g, '').slice(0, 2);
  return d === '' ? '' : String(Math.min(59, Number(d)));
};

export default function ProgressScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, updateBook, setStatus } = useLibrary();
  const book = books.find((b) => b.id === id);
  const [mode, setMode] = useState<'page' | 'percent' | 'time'>(
    book?.progress_minutes != null ? 'time' : book?.progress_percent != null && book.progress_page == null ? 'percent' : 'page'
  );
  const [page, setPage] = useState(book?.progress_page != null ? String(book.progress_page) : '');
  const [percent, setPercent] = useState(book?.progress_percent != null ? String(book.progress_percent) : '');
  const [total, setTotal] = useState(book?.total_pages ? String(book.total_pages) : '');
  // Time: left to go, or already read / listened to, in hours and minutes; and how long the whole book is.
  const [timeKind, setTimeKind] = useState<'left' | 'elapsed'>(book?.progress_time_kind ?? 'left');
  const [hours, setHours] = useState(book?.progress_minutes != null ? String(Math.floor(book.progress_minutes / 60)) : '');
  const [minutes, setMinutes] = useState(book?.progress_minutes != null ? String(book.progress_minutes % 60) : '');
  const [lengthHours, setLengthHours] = useState(book?.total_minutes ? String(Math.floor(book.total_minutes / 60)) : '');
  const [lengthMinutes, setLengthMinutes] = useState(book?.total_minutes ? String(book.total_minutes % 60) : '');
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
        await updateBook(book.id, { progress_page: p, progress_percent: null, progress_minutes: null, progress_time_kind: null, total_pages: t, progress_updated_at: now });
      } else if (mode === 'time') {
        if (hours === '' && minutes === '') throw new Error(timeKind === 'left' ? 'Enter how much time is left.' : 'Enter how much time you’ve read or listened.');
        const m = Number(hours || 0) * 60 + Number(minutes || 0);
        const hasLength = lengthHours !== '' || lengthMinutes !== '';
        const length = hasLength ? Number(lengthHours || 0) * 60 + Number(lengthMinutes || 0) : null;
        if (length != null && length <= 0) throw new Error('The book’s length should be more than 0 minutes.');
        if (length != null && m > length) throw new Error(`That’s more than the whole book (${formatMinutes(length)}).`);
        setBusy(true);
        await updateBook(book.id, { progress_minutes: m, progress_time_kind: timeKind, total_minutes: length, progress_page: null, progress_percent: null, progress_updated_at: now });
      } else {
        const v = Number(percent);
        if (percent === '' || Number.isNaN(v) || v < 0 || v > 100) throw new Error('Enter a percentage from 0 to 100.');
        setBusy(true);
        await updateBook(book.id, { progress_percent: Math.round(v * 100) / 100, progress_page: null, progress_minutes: null, progress_time_kind: null, progress_updated_at: now });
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
        <Chip label="Time" icon="clock-outline" selected={mode === 'time'} onPress={() => setMode('time')} />
      </ChipRow>
      <View style={{ marginTop: 16 }}>
        {mode === 'page' ? (
          <>
            <Field label="I’m on page" value={page} onChangeText={(t) => setPage(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus placeholder="142" onSubmitEditing={save} />
            <Field label="Out of (total pages, optional)" value={total} onChangeText={(t) => setTotal(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="384" />
          </>
        ) : mode === 'time' ? (
          <>
            <ChipRow>
              <Chip label="Time left" selected={timeKind === 'left'} onPress={() => setTimeKind('left')} />
              <Chip label="Time elapsed" selected={timeKind === 'elapsed'} onPress={() => setTimeKind('elapsed')} />
            </ChipRow>
            <Body muted style={{ marginTop: 8, marginBottom: 10, fontSize: 13 }}>
              {timeKind === 'left' ? 'How long until you finish? Handy for audiobooks: copy it from your listening app.' : 'How long have you read or listened so far?'}
            </Body>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Field label="Hours" value={hours} onChangeText={(t) => setHours(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" autoFocus placeholder="3" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Minutes" value={minutes} onChangeText={(t) => setMinutes(clampMinutes(t))} keyboardType="number-pad" placeholder="20" onSubmitEditing={save} />
              </View>
            </View>
            <Body muted style={{ marginBottom: 6, fontSize: 13 }}>Whole book length (optional, to show how far through you are)</Body>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Field label="Hours" value={lengthHours} onChangeText={(t) => setLengthHours(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="11" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Minutes" value={lengthMinutes} onChangeText={(t) => setLengthMinutes(clampMinutes(t))} keyboardType="number-pad" placeholder="45" />
              </View>
            </View>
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
