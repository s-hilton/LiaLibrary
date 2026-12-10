// Lets the person choose a file and reads it as text, in the browser.
import * as DocumentPicker from 'expo-document-picker';

/** Resolves to the file's name and text, or null if the person closed the picker. */
export async function pickTextFile(types: string[]): Promise<{ name: string; text: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: types, base64: false });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  const text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  return { name: asset.name, text };
}
