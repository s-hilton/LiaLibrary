import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Field, Heading, Icon, Page, Section, usePalette } from '@/components/ui';
import { confirm, notify } from '@/lib/confirm';
import { shade } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { SendLetter } from '@/components/library/SendLetter';
import { useFriends, type FoundLibrary, type Friendship } from '@/lib/friends';
import { useLibrary } from '@/lib/library';

/** Find friends by their library's name or @username, answer letters, and visit friends' libraries. */
export default function FriendsScreen() {
  const { friends, letters, sent, search, sendRequest, accept, remove, reload } = useFriends();
  useEffect(() => {
    reload(); // the freshest letters and friends whenever you come here
  }, [reload]);
  const { library, design } = useLibrary();
  const p = usePalette();
  // The letter being sent: it folds into an envelope and slips under their door.
  const [sending, setSending] = useState<{ name: string; username: string; door?: FoundLibrary['door'] } | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ q: string; found: FoundLibrary[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const term = query.trim();

  // Search as you type, a moment after you stop.
  useEffect(() => {
    if (term.replace(/^@/, '').length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setSearching(true);
      search(term)
        .then((found) => !cancelled && setResults({ q: term, found }))
        .catch((e) => !cancelled && notify('Couldn’t search', (e as Error).message))
        .finally(() => !cancelled && setSearching(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term, search]);

  const shown = results && results.q === term ? results.found : [];
  /** What's between you and a found library now (the lists are kept up to date; a search result may not be). */
  const stateOf = (r: FoundLibrary): FoundLibrary['friendship'] => {
    if (friends.some((f) => f.user_id === r.user_id)) return 'friends';
    if (letters.some((f) => f.user_id === r.user_id)) return 'received';
    if (sent.some((f) => f.user_id === r.user_id)) return 'sent';
    return 'none';
  };

  const closeLetter = useCallback(() => setSending(null), []);

  const run = async (id: string, what: () => Promise<void>, failTitle: string) => {
    setBusy(id);
    try {
      await what();
    } catch (e) {
      notify(failTitle, (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const unfriend = async (f: Friendship) => {
    if (await confirm(`Unfriend ${f.name}?`, `You won’t be able to visit each other’s libraries until one of you sends a new request.`, 'Unfriend'))
      run(f.user_id, () => remove(f.user_id), 'Couldn’t unfriend');
  };

  const row = (key: string, name: string, username: string, right: ReactNode, onPress?: () => void) => (
    <View key={key} style={[styles.row, { borderBottomColor: shade(p.paper, -0.12) }]}>
      <Icon name="bookshelf" size={24} color={p.paperInk} />
      <Pressable style={{ flex: 1 }} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}>
        <Text style={[styles.name, { color: p.paperInk }]} numberOfLines={1}>{name}</Text>
        <Text style={{ color: p.paperInk, opacity: 0.65 }} numberOfLines={1}>@{username}</Text>
      </Pressable>
      {right}
    </View>
  );
  const visit = (f: { user_id: string }) => router.push({ pathname: '/friend/[id]', params: { id: f.user_id } });

  return (
    <Page>
      <Heading sub="Send a request to visit someone’s library. Once they say yes, you can look round each other’s bookcases (but not change anything).">Friends</Heading>

      <Field
        label="Find a library"
        placeholder="Library name or @username"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      {term.replace(/^@/, '').length >= 2 && (
        <View style={{ marginBottom: 8 }}>
          {searching && !shown.length ? (
            <ActivityIndicator color={p.paperInk} />
          ) : results?.q === term && !shown.length ? (
            <Body muted>No library called “{term}”.</Body>
          ) : (
            shown.map((r) => {
              const state = stateOf(r);
              const right =
                state === 'friends' ? (
                  <Button label="Visit" kind="secondary" icon="door-open" onPress={() => visit(r)} />
                ) : state === 'sent' ? (
                  <Text style={{ color: p.paperInk, opacity: 0.65 }}>Request sent</Text>
                ) : state === 'received' ? (
                  <Button label="Accept" icon="email-open-outline" busy={busy === r.user_id} onPress={() => run(r.user_id, () => accept(r.user_id), 'Couldn’t accept')} />
                ) : (
                  <Button label="Add friend" icon="account-plus-outline" busy={busy === r.user_id} onPress={() => run(r.user_id, async () => { await sendRequest(r.user_id); setSending({ name: r.name, username: r.username, door: r.door }); }, 'Couldn’t send the request')} />
                );
              return row(`found-${r.user_id}`, r.name, r.username, right, state === 'friends' ? () => visit(r) : undefined);
            })
          )}
        </View>
      )}

      {letters.length > 0 && (
        <Section title={`Letters for you (${letters.length})`}>
          {letters.map((f) =>
            row(
              `letter-${f.user_id}`,
              f.name,
              f.username,
              <View style={styles.actions}>
                <Button label="Accept" busy={busy === f.user_id} onPress={() => run(f.user_id, () => accept(f.user_id), 'Couldn’t accept')} />
                <Button label="Decline" kind="ghost" disabled={busy === f.user_id} onPress={() => run(f.user_id, () => remove(f.user_id), 'Couldn’t decline')} />
              </View>
            )
          )}
        </Section>
      )}

      <Section title={friends.length ? `Your friends (${friends.length})` : 'Your friends'}>
        {friends.length === 0 ? (
          <Body muted>No friends yet. Find a library above and send a request.</Body>
        ) : (
          friends.map((f) =>
            row(
              `friend-${f.user_id}`,
              f.name,
              f.username,
              <View style={styles.actions}>
                <Button label="Visit" kind="secondary" icon="door-open" onPress={() => visit(f)} />
                <Pressable onPress={() => unfriend(f)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Unfriend ${f.name}`} style={{ padding: 4 }}>
                  <Icon name="account-remove-outline" size={20} color={p.paperInk} />
                </Pressable>
              </View>,
              () => visit(f)
            )
          )
        )}
      </Section>

      {sent.length > 0 && (
        <Section title="Waiting for an answer">
          {sent.map((f) =>
            row(
              `sent-${f.user_id}`,
              f.name,
              f.username,
              <Button label="Take back" kind="ghost" busy={busy === f.user_id} onPress={() => run(f.user_id, () => remove(f.user_id), 'Couldn’t take the request back')} />
            )
          )}
        </Section>
      )}

      <SendLetter to={sending} from={{ name: library?.name ?? '', username: library?.username ?? '' }} design={design} onDone={closeLetter} />
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  name: { fontFamily: serif, fontSize: 17, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
