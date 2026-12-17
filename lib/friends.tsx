// Friends: the readers you can visit (and who can visit you), and requests to become friends.
// A request is a letter: the sender sees it fold into an envelope and slip under a door, and the one
// asked finds it floating in their podium room until they open it and say yes or no. Friends can look round each other's library but change nothing
// (the database only lets them read; see supabase/migrations/*_friends.sql).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';

import { useAuth } from './auth';
import type { Design } from './design';
import { supabase } from './supabase';

export type Friendship = {
  user_id: string;
  name: string;
  username: string;
  status: 'pending' | 'accepted';
  /** They asked you (true), or you asked them. */
  incoming: boolean;
  created_at: string;
};

export type FoundLibrary = {
  user_id: string;
  name: string;
  username: string;
  friendship: 'none' | 'sent' | 'received' | 'friends';
  /** Their front door and the vibe it falls back on (the rest of their design stays private). */
  door?: Pick<Partial<Design>, 'vibe' | 'door'> | null;
};

type FriendsState = {
  friends: Friendship[];
  /** Requests waiting for your answer: the letters. */
  letters: Friendship[];
  /** Requests you've sent that haven't been answered yet. */
  sent: Friendship[];
  reload: () => Promise<void>;
  search: (q: string) => Promise<FoundLibrary[]>;
  sendRequest: (userId: string) => Promise<void>;
  accept: (userId: string) => Promise<void>;
  /** Declines their request, takes back yours, or unfriends: whichever there is between you. */
  remove: (userId: string) => Promise<void>;
};

const Ctx = createContext<FriendsState | null>(null);

/** How often to look for new letters while the app is open. */
const POLL_MS = 60_000;

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

export function FriendsProvider({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [data, setData] = useState<{ userId: string; list: Friendship[] } | null>(null);
  const mine = data && data.userId === userId ? data.list : null;

  const fetchList = useCallback(async () => {
    const { data, error } = await supabase.rpc('my_friendships');
    fail(error);
    return data as Friendship[];
  }, []);

  const reload = useCallback(async () => {
    if (!userId) return;
    try {
      const list = await fetchList();
      setData({ userId, list });
    } catch {
      // friends are a nicety: the library works without them, and the next look may succeed
    }
  }, [userId, fetchList]);

  // Load on sign-in, then look again every so often and whenever the app comes back to the front.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const load = () =>
      fetchList()
        .then((list) => !cancelled && setData({ userId, list }))
        .catch(() => {});
    load();
    const timer = setInterval(load, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && load());
    const onVisible = () => document.visibilityState === 'visible' && load();
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      sub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, fetchList]);

  const list = useMemo(() => mine ?? [], [mine]);
  const friends = useMemo(() => list.filter((f) => f.status === 'accepted').sort((a, b) => a.name.localeCompare(b.name)), [list]);
  const letters = useMemo(() => list.filter((f) => f.status === 'pending' && f.incoming), [list]);
  const sent = useMemo(() => list.filter((f) => f.status === 'pending' && !f.incoming), [list]);

  const value: FriendsState = {
    friends,
    letters,
    sent,
    reload,

    async search(q) {
      if (q.trim().replace(/^@/, '').length < 2) return [];
      const { data, error } = await supabase.rpc('search_libraries', { q });
      fail(error);
      return data as FoundLibrary[];
    },

    async sendRequest(other) {
      const { error } = await supabase.from('friendships').insert({ addressee: other });
      if (error?.code === '23505') {
        // There's already something between you (they may have just asked you): show it as it is.
        await reload();
        return;
      }
      fail(error);
      await reload();
    },

    async accept(other) {
      const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('requester', other).eq('addressee', userId!);
      fail(error);
      setData((d) => d && { ...d, list: d.list.map((f) => (f.user_id === other ? { ...f, status: 'accepted' } : f)) });
    },

    async remove(other) {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .or(`and(requester.eq.${userId},addressee.eq.${other}),and(requester.eq.${other},addressee.eq.${userId})`);
      fail(error);
      setData((d) => d && { ...d, list: d.list.filter((f) => f.user_id !== other) });
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFriends() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFriends must be used inside <FriendsProvider>');
  return ctx;
}
