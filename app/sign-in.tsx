import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { Body, Button, ErrorText, Field, Page, usePalette } from '@/components/ui';
import { serif } from '@/lib/fonts';
import { supabase } from '@/lib/supabase';

export default function SignInScreen() {
  const p = usePalette();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signUp');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const creds = { email: email.trim(), password };
    const { data, error } = mode === 'signIn' ? await supabase.auth.signInWithPassword(creds) : await supabase.auth.signUp(creds);
    if (error) setError(error.message);
    else if (mode === 'signUp' && !data.session) {
      setMessage('Check your email to confirm your account, then sign in here.');
      setMode('signIn');
    }
    setBusy(false);
  };

  return (
    <Page contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
      <View style={styles.head}>
        <Logo size={64} color={p.accent} />
        <Text style={[styles.title, { color: p.paperInk }]}>Lore</Text>
        <Body muted>{mode === 'signUp' ? 'Create your account to build your library.' : 'Welcome back.'}</Body>
      </View>
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'signUp' ? 'new-password' : 'password'} placeholder="At least 6 characters" onSubmitEditing={submit} />
      <ErrorText>{error}</ErrorText>
      {message && <Body style={{ marginBottom: 8 }}>{message}</Body>}
      <Button label={mode === 'signUp' ? 'Create account' : 'Sign in'} onPress={submit} busy={busy} disabled={!email.trim() || !password} />
      <Button
        label={mode === 'signUp' ? 'I already have an account' : 'Create a new account'}
        kind="ghost"
        onPress={() => setMode(mode === 'signUp' ? 'signIn' : 'signUp')}
        style={{ marginTop: 8 }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 6, marginBottom: 20 },
  title: { fontFamily: serif, fontSize: 30, fontWeight: '700' },
});
