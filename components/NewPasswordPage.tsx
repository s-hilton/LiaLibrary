import { useState } from 'react';

import { Body, Button, ErrorText, Field, Heading, Page } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export const MIN_PASSWORD = 6;

/** Shown after opening the link in a password-reset email, which signs you in: choose your new password. */
export function NewPasswordPage() {
  const { session, finishRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (password.length < MIN_PASSWORD) return setError(`Your new password needs at least ${MIN_PASSWORD} characters.`);
    if (password !== again) return setError('Those two passwords don’t match.');
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else finishRecovery();
  };

  return (
    <Page contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
      <Heading sub={session?.user.email ? `For ${session.user.email}` : undefined}>Choose a new password</Heading>
      <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder={`At least ${MIN_PASSWORD} characters`} />
      <Field label="New password again" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" onSubmitEditing={save} />
      <ErrorText>{error}</ErrorText>
      <Button label="Save new password" onPress={save} busy={busy} disabled={!password || !again} />
      <Body muted style={{ marginTop: 12, textAlign: 'center' }}>You’re signed in. Once it’s saved, use this password from now on.</Body>
    </Page>
  );
}
