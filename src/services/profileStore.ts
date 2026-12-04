import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { DATA_KEY } from '../model';

const SLOT_KEY = DATA_KEY + '/file-slot';
const slotFile = (slot: string) => new File(Paths.document, 'hub-profile-' + slot + '.json');

export async function readStoredProfile() {
  const slot = await AsyncStorage.getItem(SLOT_KEY);
  if (slot === null) return AsyncStorage.getItem(DATA_KEY);
  if (slot !== 'a' && slot !== 'b') throw new Error('Invalid profile slot');
  return slotFile(slot).text();
}

export async function writeStoredProfile(value: string) {
  const previous = await AsyncStorage.getItem(SLOT_KEY);
  const next = previous === 'a' ? 'b' : 'a';
  const file = slotFile(next);
  file.create({overwrite: true});
  file.write(value);
  // Keep the last complete file until the new slot has been written.
  await AsyncStorage.setItem(SLOT_KEY, next);
}
