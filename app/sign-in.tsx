import Constants from 'expo-constants';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { Body, Button, ErrorText, Field, Page, usePalette } from '@/components/ui';
import { serif } from '@/lib/fonts';
import { MIN_PASSWORD } from '@/components/NewPasswordPage';
import { resetLinkError, supabase } from '@/lib/supabase';

/**
 * signIn / signUp: email and password.
 * forgot: ask for a reset code by email. reset: enter that code with a new password.
 */
type Mode = 'signIn' | 'signUp' | 'forgot' | 'reset';

/**
 * Where a reset email's link brings you back to: this app on the web (the site's own address,
 * GitHub Pages folder included). Supabase only allows it if it's in the project's Redirect URLs;
 * otherwise the link goes to the project's Site URL.
 */
const resetLinkTarget = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}${Constants.expoConfig?.experiments?.baseUrl ?? ''}/` : undefined;

export default function SignInScreen() {
  const p = usePalette();
  const [mode, setMode] = useState<Mode>(resetLinkError ? 'forgot' : 'signUp');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(resetLinkError ? `That reset link didn’t work (${resetLinkError.replace(/\.$/, "")}). Ask for a new one below.` : null);
  const [message, setMessage] = useState<string | null>(null);

  const go = (next: Mode, note: string | null = null) => {
    setMode(next);
    setError(null);
    setMessage(note);
  };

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

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: resetLinkTarget() });
    setBusy(false);
    if (error) setError(error.message);
    else {
      setCode('');
      setPassword('');
      go('reset', `If there's an account for ${email.trim()}, we've emailed it a link. Open it on this phone or computer to choose a new password. If the email has a code instead, enter it below.`);
    }
  };

  const resetPassword = async () => {
    if (password.length < MIN_PASSWORD) {
      setError(`Your new password needs at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    // A correct code signs the person in; the new password is saved straight after, in the same step.
    const verified = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
    if (verified.error) {
      setError(verified.error.message);
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setError(error.message);
    setBusy(false);
  };

  const forgotten = mode === 'forgot' || mode === 'reset';
  const subtitle =
    mode === 'signUp'
      ? 'Create your account to build your library.'
      : mode === 'signIn'
        ? 'Welcome back.'
        : mode === 'forgot'
          ? 'Forgot your password? Enter your email and we’ll email you a link to reset it.'
          : 'Choose a new password.';

  return (
    <Page contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
      <View style={styles.head}>
        <Logo size={64} color={p.accent} />
        <Text style={[styles.title, { color: p.paperInk }]}>Lore</Text>
        <Body muted style={{ textAlign: 'center' }}>{subtitle}</Body>
      </View>

      {mode !== 'reset' && (
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" onSubmitEditing={mode === 'forgot' ? sendCode : undefined} />
      )}
      {mode === 'reset' && (
        <Field label="Code from the email" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, ''))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={10} placeholder="123456" />
      )}
      {mode !== 'forgot' && (
        <Field
          label={mode === 'reset' ? 'New password' : 'Password'}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === 'signIn' ? 'password' : 'new-password'}
          placeholder={`At least ${MIN_PASSWORD} characters`}
          onSubmitEditing={mode === 'reset' ? resetPassword : submit}
        />
      )}
      {mode === 'signIn' && (
        <Pressable onPress={() => go('forgot')} accessibilityRole="link" hitSlop={8} style={styles.forgot}>
          <Text style={[styles.forgotText, { color: p.accent }]}>Forgot password?</Text>
        </Pressable>
      )}

      <ErrorText>{error}</ErrorText>
      {message && <Body style={{ marginBottom: 8 }}>{message}</Body>}

      {mode === 'forgot' && <Button label="Email me a reset link" onPress={sendCode} busy={busy} disabled={!email.trim()} />}
      {mode === 'reset' && (
        <>
          <Button label="Reset password" onPress={resetPassword} busy={busy} disabled={!code.trim() || !password} />
          <Button label="Send another email" kind="ghost" onPress={sendCode} disabled={busy} style={{ marginTop: 8 }} />
        </>
      )}
      {!forgotten && <Button label={mode === 'signUp' ? 'Create account' : 'Sign in'} onPress={submit} busy={busy} disabled={!email.trim() || !password} />}

      <Button
        label={mode === 'signUp' ? 'I already have an account' : mode === 'signIn' ? 'Create a new account' : 'Back to sign in'}
        kind="ghost"
        onPress={() => go(mode === 'signUp' ? 'signIn' : mode === 'signIn' ? 'signUp' : 'signIn')}
        style={{ marginTop: 8 }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 6, marginBottom: 20 },
  title: { fontFamily: serif, fontSize: 30, fontWeight: '700' },
  forgot: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 8 },
  forgotText: { fontFamily: serif, fontSize: 14, fontWeight: '700' },
});
