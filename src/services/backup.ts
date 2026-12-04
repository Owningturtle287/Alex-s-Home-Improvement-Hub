import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dateKey, parseBackup, serializeBackup, type Profile } from '../model';

export async function exportProfile(profile: Profile) {
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
  const file = new File(Paths.cache, `home-improvement-hub-${dateKey()}.json`);
  file.create({overwrite: true});
  file.write(serializeBackup(profile));
  await Sharing.shareAsync(file.uri, {mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save Home Improvement Hub backup'});
}

export async function readProfile(): Promise<Profile | null> {
  const result = await DocumentPicker.getDocumentAsync({type: '*/*', copyToCacheDirectory: true});
  if (result.canceled) return null;
  const [asset] = result.assets;
  if (!asset) return null;
  return parseBackup(await new File(asset.uri).text());
}
