import { useFonts } from 'expo-font';
import { DefaultTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import 'react-native-reanimated';

import { DoorIntro } from '@/components/library/Door';
import { TourOverlay } from '@/components/TourOverlay';
import { Button, Heading, Page } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { PALETTES } from '@/lib/design';
import { serif } from '@/lib/fonts';
import { useCoverFinder } from '@/lib/covers';
import { FriendsProvider } from '@/lib/friends';
import { useReleaseFinder } from '@/lib/releaseFinder';
import { useSequelFinder } from '@/lib/sequelFinder';
import { useSpiceFinder } from '@/lib/spiceFinder';
import { LibraryProvider, useLibrary } from '@/lib/library';
import { MotionProvider, useMotion } from '@/lib/motion';
import { SafeAreaFix, useTopRoom } from '@/lib/safeArea';
import { supabase } from '@/lib/supabase';
import { TourProvider, useTour, type TourPart } from '@/lib/tour';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf') });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    // Every bar keeps its buttons clear of the notch, camera and home indicator (lib/safeArea.tsx).
    <SafeAreaFix>
      <AuthProvider>
        <LibraryProvider>
          <FriendsProvider>
            <MotionProvider>
              <Walkthrough>
                <RootNavigator />
              </Walkthrough>
            </MotionProvider>
          </FriendsProvider>
        </LibraryProvider>
      </AuthProvider>
    </SafeAreaFix>
  );
}

/**
 * The walkthrough (lib/tour.tsx). Once the whole of it has been watched or skipped, the library
 * remembers, so it doesn't play by itself again.
 */
function Walkthrough({ children }: { children: ReactNode }) {
  const { library, updateLibrary } = useLibrary();
  const seen = !!library?.tour_seen_at;
  const onFinished = useCallback(
    (part: TourPart | 'all') => {
      if (part === 'all' && !seen) updateLibrary({ tour_seen_at: new Date().toISOString() }).catch(() => {});
    },
    [seen, updateLibrary]
  );
  return <TourProvider onFinished={onFinished}>{children}</TourProvider>;
}

function RootNavigator() {
  const { session, isLoading: authLoading, recovering } = useAuth();
  const { library, design, isLoading, error, reload } = useLibrary();
  // The door swings open once per launch (and right after finishing setup).
  const [doorOpened, setDoorOpened] = useState(false);
  const onDoorDone = useCallback(() => setDoorOpened(true), []);
  const { enter } = useMotion();
  useCoverFinder(); // books without a cover get one in the background
  useSpiceFinder(); // and books without a spice level get one
  useReleaseFinder(); // and a release date, and books you were waiting for are noticed when they come out
  useSequelFinder(); // and books you said have more to come are watched for their next book
  const palette = PALETTES[design.palette];
  // On the web (and the home-screen app) the screens' header bars keep their back buttons well clear
  // of the top of the screen, like the room's own bars (lib/safeArea.tsx). Native builds use the
  // system's header, which already does.
  const topRoom = useTopRoom();
  // The unsubscribe page from an email opens as it is, without the door (app/unsubscribe.tsx).
  const unsubscribing = usePathname() === '/unsubscribe';
  const showDoor = !!session && !!library && !doorOpened && !recovering && !unsubscribing;

  // The first time you walk into a new library, once the door has swung open, the walkthrough
  // plays. (Only a library with no tour_seen_at at all: libraries made before it existed are marked.)
  const { start: startTour } = useTour();
  const tourStarted = useRef(false);
  const tourDue = doorOpened && !!session && !recovering && library?.tour_seen_at === null;
  useEffect(() => {
    if (!tourDue || tourStarted.current) return;
    tourStarted.current = true;
    startTour('all');
  }, [tourDue, startTour]);

  // The door always opens onto the podium: whatever screen was open last (Stats, a bookcase, a
  // book, or a web address that was reloaded) is cleared away behind it before it swings open.
  useEffect(() => {
    if (!showDoor) return;
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  }, [showDoor]);

  if (authLoading || (session && isLoading && !library)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.wall }}>
        <ActivityIndicator color={palette.ink} />
      </View>
    );
  }

  if (session && error && !library) {
    // Don't send someone to setup just because the network is down.
    return (
      <Page noHeader contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
        <Heading sub={error}>Couldn’t reach your library</Heading>
        <Button label="Try again" icon="refresh" onPress={reload} />
        <Button label="Sign out" kind="ghost" onPress={() => supabase.auth.signOut()} style={{ marginTop: 8 }} />
      </Page>
    );
  }

  const theme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors, background: palette.wall, card: palette.wall, text: palette.ink, primary: palette.accent, border: palette.wallTrim },
  };

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerTitleStyle: { fontFamily: serif }, headerTintColor: palette.ink, headerBackButtonDisplayMode: 'minimal', ...(Platform.OS === 'web' ? { headerStatusBarHeight: topRoom } : {}) }}>
        <Stack.Screen name="unsubscribe" options={{ headerShown: false }} />
        <Stack.Protected guard={!session}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* Opened the link in a password-reset email: that signs you in, so choose the new password first. */}
        <Stack.Protected guard={!!session && recovering}>
          <Stack.Screen name="new-password" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!session && !recovering && !library}>
          <Stack.Screen name="setup" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!session && !recovering && !!library}>
          <Stack.Screen name="(library)" options={{ headerShown: false }} />
          <Stack.Screen name="book/[id]" options={{ title: 'Book' }} />
          <Stack.Screen name="book/new" options={{ title: 'Add a book' }} />
          <Stack.Screen name="import" options={{ title: 'Import books' }} />
          <Stack.Screen name="progress" options={{ title: 'Reading progress', presentation: 'modal' }} />
          <Stack.Screen name="finished" options={{ title: 'Finished!', presentation: 'modal' }} />
          <Stack.Screen name="discover" options={{ title: 'Discover' }} />
          <Stack.Screen name="stats" options={{ title: 'Stats & Tracking' }} />
          <Stack.Screen name="collection" options={{ title: 'Collection' }} />
          <Stack.Screen name="authors" options={{ title: 'Authors I’ve Read' }} />
          <Stack.Screen name="author" options={{ title: 'Books read' }} />
          <Stack.Screen name="customize/index" options={{ title: 'Customize library' }} />
          <Stack.Screen name="customize/bookcase" options={{ title: 'Bookcase' }} />
          <Stack.Screen name="friends" options={{ title: 'Friends' }} />
          <Stack.Screen name="friend/[id]" options={{ title: 'Visiting', headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <TourOverlay />
      {showDoor && <DoorIntro design={design} name={library?.name ?? ''} onDone={onDoorDone} onThrough={enter} />}
    </ThemeProvider>
  );
}
