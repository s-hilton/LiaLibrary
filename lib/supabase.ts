import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.'
  );
}

// No sign-in for now (personal use). To add accounts later, pass
// auth: { storage: AsyncStorage, persistSession: true } on native.
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: { persistSession: false },
});
