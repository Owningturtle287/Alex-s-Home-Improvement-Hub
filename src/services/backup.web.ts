import * as DocumentPicker from 'expo-document-picker';
import { dateKey, parseBackup, serializeBackup, type Profile } from '../model';

export async function exportProfile(profile: Profile) {
  const data = new Blob([serializeBackup(profile)], {type: 'application/json'});
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `home-improvement-hub-${dateKey()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function readProfile(): Promise<Profile | null> {
  const result = await DocumentPicker.getDocumentAsync({type: 'application/json'});
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  return parseBackup(text);
}
