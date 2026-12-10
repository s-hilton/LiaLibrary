// Lets the person choose a file and reads it as text (iOS and Android; the web version is pickTextFile.web.ts).
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

/** Resolves to the file's name and text, or null if the person closed the picker. */
export async function pickTextFile(types: string[]): Promise<{ name: string; text: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  return { name: asset.name, text: await new File(asset.uri).text() };
}
