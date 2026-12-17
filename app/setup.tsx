import { useState } from 'react';
import { View } from 'react-native';

import { applyVibe, BookcaseStylePicker, PalettePicker, VibePicker, WoodPicker } from '@/components/DesignPickers';
import { Bookcase } from '@/components/library/Bookcase';
import { Body, Button, ErrorText, Field, FormScreen, Heading, Section } from '@/components/ui';
import { designFromVibe, PALETTES, type Design } from '@/lib/design';
import { useLibrary } from '@/lib/library';
import { usernameFromName } from '@/lib/queries';
import { SAMPLE_BOOKS } from '@/lib/sample';
import { supabase } from '@/lib/supabase';

const STEPS = ['Name', 'Make it yours', 'Vibe', 'Wood', 'Colours', 'Bookcase shape'] as const;

export default function SetupScreen() {
  const { createLibrary } = useLibrary();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [design, setDesign] = useState<Design>(designFromVibe('cozy_cottage'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const last = step === STEPS.length - 1;

  const next = async () => {
    setError(null);
    if (step === 0 && !name.trim()) return setError('Give your library a name.');
    if (!last) return setStep(step + 1);
    setBusy(true);
    try {
      await createLibrary(name.trim(), design); // the door opens as soon as this lands
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const back = () => {
    setError(null);
    if (step > 0) setStep(step - 1);
    else supabase.auth.signOut();
  };

  return (
    <FormScreen
      footer={
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {/* On the first step, back goes to the account screen (signing out of the new account). */}
            <Button label="Back" icon="arrow-left" kind="secondary" onPress={back} disabled={busy} style={{ flex: 1 }} />
            <Button label={last ? 'Open my library' : step === 1 ? 'Let’s go' : 'Next'} icon={last ? 'door-open' : undefined} onPress={next} busy={busy} style={{ flex: 2 }} />
          </View>
        </>
      }>
      <Body muted>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Body>
      {step === 0 && (
        <>
          <Heading sub="You can rename it any time.">Name your library</Heading>
          <Field label="Library name" value={name} onChangeText={setName} placeholder="The Midnight Stacks" autoFocus maxLength={60} onSubmitEditing={next} />
          {!!name.trim() && <Body muted>Your username will be @{usernameFromName(name)} (a few digits are added if it’s taken).</Body>}
        </>
      )}
      {step === 1 && (
        <>
          <Heading sub={`Welcome to ${name.trim() || 'your library'}.`}>Now, make it yours</Heading>
          <Body>Next you’ll choose how your library looks: its overall vibe, the wood of the bookcases, the colours and the shape of the shelves.</Body>
          <Body style={{ marginTop: 10 }}>Don’t worry about getting it perfect. You can change every one of these later in Settings, and decorate the room with paintings, furniture, plants and more once you’re in.</Body>
        </>
      )}
      {step === 2 && (
        <>
          <Heading sub="Sets the starting wood, colours, door and podium. You can fine-tune everything next, or later.">Choose a vibe</Heading>
          <VibePicker value={design.vibe} onChange={(v) => setDesign((d) => applyVibe(d, v))} />
        </>
      )}
      {step === 3 && (
        <>
          <Heading>Wood</Heading>
          <WoodPicker value={design.wood} onChange={(w) => setDesign((d) => ({ ...d, wood: w }))} />
        </>
      )}
      {step === 4 && (
        <>
          <Heading>Colour palette</Heading>
          <PalettePicker value={design.palette} onChange={(v) => setDesign((d) => ({ ...d, palette: v }))} />
        </>
      )}
      {step === 5 && (
        <>
          <Heading sub="Later you can give each bookcase its own shape and add decorations.">Bookcase shape</Heading>
          <BookcaseStylePicker design={design} value={design.bookcaseStyle} onChange={(v) => setDesign((d) => ({ ...d, bookcaseStyle: v }))} />
        </>
      )}

      {step > 1 && (
        <Section title="Preview">
          <View style={{ backgroundColor: PALETTES[design.palette].wall, padding: 12, borderRadius: 10 }}>
            <Bookcase shelf="tbr" books={SAMPLE_BOOKS} design={design} rowHeight={70} minRows={2} />
          </View>
        </Section>
      )}

      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}
