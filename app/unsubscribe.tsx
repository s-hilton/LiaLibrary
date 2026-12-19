// The "Unsubscribe" link at the bottom of every book-news email (supabase/functions/email-updates)
// opens here, signed in or not. It asks before turning the emails off, because mail scanners open
// links in emails by themselves.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Body, Button, ErrorText, Heading, Page } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function UnsubscribeScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unsubscribe = async () => {
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.functions.invoke('email-updates', { body: { unsubscribe: token } });
    setBusy(false);
    if (error || data?.error) setError(data?.error ?? 'Couldn’t reach the library. Try again in a moment.');
    else setDone(true);
  };

  const leave = () => router.replace(session ? '/' : '/sign-in');

  return (
    <Page noHeader contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
      {done ? (
        <>
          <Heading sub="You won’t get book news by email any more. You can turn it back on any time in Customize.">You’re unsubscribed</Heading>
          <Button label={session ? 'Back to my library' : 'Sign in'} onPress={leave} />
        </>
      ) : !token ? (
        <>
          <Heading sub="Open the Unsubscribe link from one of our emails, or turn email updates off in Customize.">Nothing to unsubscribe</Heading>
          <Button label={session ? 'Back to my library' : 'Sign in'} onPress={leave} />
        </>
      ) : (
        <>
          <Heading sub="Stop the emails we send when a book you were waiting for comes out, or when the next book in a series is announced.">Stop book news emails?</Heading>
          <ErrorText>{error}</ErrorText>
          <Button label="Unsubscribe" icon="email-off-outline" onPress={unsubscribe} busy={busy} />
          <Body muted style={{ marginTop: 12, textAlign: 'center' }}>Changed your mind? Just close this page.</Body>
        </>
      )}
    </Page>
  );
}
