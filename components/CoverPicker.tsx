// Adding a cover yourself, for a book the catalogues have none for: search Google Images for it, copy
// the cover (the picture, or its image address) and paste it here; or choose one from your photos.
// The cover is stored as a copy (lib/customCover.ts), so it keeps working.
import { useEffect, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { Body, Button, ErrorText, Field, Icon, Section, usePalette } from '@/components/ui';
import { googleImagesUrl, looksLikeImageLink, pickCoverPhoto, saveCoverFile, saveCoverLink } from '@/lib/customCover';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';

type Props = {
  title: string;
  author: string;
  /** The cover now: a link, or null for none. */
  value: string | null;
  onChange: (url: string | null) => void;
  /** Say that a hand-added book's cover and details are shared with other readers. */
  shared?: boolean;
};

/** The browser can read what was copied (pictures as well as text) when you tap a button. */
const canReadClipboard = () => Platform.OS === 'web' && typeof navigator !== 'undefined' && typeof navigator.clipboard?.read === 'function';

export function CoverPicker({ title, author, value, onChange, shared }: Props) {
  const p = usePalette();
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState<'link' | 'photo' | 'paste' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  /** The text box (on the web, the page's input element), to hear pictures pasted into it. */
  const [input, setInput] = useState<object | null>(null);

  const run = async (kind: 'link' | 'photo' | 'paste', get: () => Promise<string | null>) => {
    setBusy(kind);
    setError(null);
    try {
      const url = await get();
      if (url) {
        onChange(url);
        setLink('');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  // On the web, a picture pasted into the box (copied from Google Images) is used straight away, and so is a pasted link.
  useEffect(() => {
    const el = input as unknown as HTMLInputElement | null;
    if (Platform.OS !== 'web' || !el?.addEventListener) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (file) {
        e.preventDefault();
        run('paste', () => saveCoverFile(file));
      } else if (looksLikeImageLink(text)) {
        e.preventDefault();
        setLink(text.trim());
        run('link', () => saveCoverLink(text));
      }
    };
    el.addEventListener('paste', onPaste);
    return () => el.removeEventListener('paste', onPaste);
  });

  /** Reads what you copied: a picture is stored as it is; a link is fetched. */
  const pasteCopied = () =>
    run('paste', async () => {
      let items: ClipboardItems;
      try {
        items = await navigator.clipboard.read();
      } catch {
        throw new Error('Lore wasn’t allowed to see what you copied. Paste it into the box below instead.');
      }
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (type) return saveCoverFile(await item.getType(type));
      }
      for (const item of items) {
        if (item.types.includes('text/plain')) {
          const text = await (await item.getType('text/plain')).text();
          if (looksLikeImageLink(text)) return saveCoverLink(text);
        }
      }
      throw new Error('What you copied isn’t a picture. In Google Images, open the cover, press and hold it (right-click on a computer) and choose Copy.');
    });

  const showing = value && value !== broken ? value : null;

  return (
    <Section title="Cover">
      <View style={styles.row}>
        {showing ? (
          <Image source={{ uri: showing }} style={styles.cover} onError={() => setBroken(value)} accessibilityLabel="The cover" />
        ) : (
          <View style={[styles.cover, { backgroundColor: shade(p.paper, -0.12), alignItems: 'center', justifyContent: 'center' }]}>
            <Icon name="image-outline" size={24} color={shade(p.paper, -0.4)} />
          </View>
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.note, { color: p.paperInk }]}>
            {value ? (showing ? 'This cover will go on your shelves.' : 'That cover couldn’t be shown. Try another one.') : 'No cover yet. Find one on Google Images and paste it here.'}
          </Text>
          {!!value && <Button label="Remove cover" icon="close" kind="ghost" onPress={() => onChange(null)} style={{ alignSelf: 'flex-start' }} />}
        </View>
      </View>

      <Button
        label="Search Google Images"
        icon="google"
        kind="secondary"
        disabled={!title.trim()}
        onPress={() => Linking.openURL(googleImagesUrl(title, author))}
        style={{ marginTop: 12 }}
      />
      <Body muted style={{ fontSize: 12, marginTop: 6, marginBottom: 10 }}>
        {title.trim()
          ? 'Tap the cover you want, then press and hold the bigger picture (right-click on a computer) and choose Copy, or Copy image address. Come back here and paste it.'
          : 'Type the title first, so the search knows what to look for.'}
      </Body>

      {canReadClipboard() && <Button label="Paste the copied cover" icon="content-paste" onPress={pasteCopied} busy={busy === 'paste'} style={{ marginBottom: 10 }} />}
      <Field
        ref={setInput}
        label="Or paste the picture or its link here"
        value={link}
        onChangeText={setLink}
        placeholder="https://…"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onSubmitEditing={() => looksLikeImageLink(link) && run('link', () => saveCoverLink(link))}
      />
      {!!link.trim() && (
        <Button
          label={busy === 'link' ? 'Saving the cover…' : 'Use this picture'}
          icon="check"
          kind="secondary"
          busy={busy === 'link'}
          disabled={!looksLikeImageLink(link)}
          onPress={() => run('link', () => saveCoverLink(link))}
          style={{ marginTop: -4, marginBottom: 8 }}
        />
      )}
      <Button label="Choose from your photos" icon="image-plus" kind="ghost" busy={busy === 'photo'} onPress={() => run('photo', pickCoverPhoto)} style={{ alignSelf: 'flex-start' }} />
      <ErrorText>{error}</ErrorText>
      {shared && (
        <Body muted style={{ fontSize: 12, marginTop: 6 }}>
          A book you add by hand is shared with other Lore readers (its title, author, cover, pages, genre and release date), so the next person can find it in the search. Your shelves, ratings, spice and tags never are.
        </Body>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  cover: { width: 64, height: 96, borderRadius: 4 },
  note: { fontFamily: serif, fontSize: 15 },
});
