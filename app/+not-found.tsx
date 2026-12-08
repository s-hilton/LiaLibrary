import { router, Stack } from 'expo-router';

import { Body, Button, Heading, Page } from '@/components/ui';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Lost in the stacks' }} />
      <Page>
        <Heading>This page isn’t on any shelf.</Heading>
        <Body muted>It may have been moved or never existed.</Body>
        <Button label="Back to the library" icon="door-open" onPress={() => router.replace('/')} style={{ marginTop: 16 }} />
      </Page>
    </>
  );
}
