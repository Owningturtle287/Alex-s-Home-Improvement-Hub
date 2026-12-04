import AsyncStorage from '@react-native-async-storage/async-storage';
import { DATA_KEY } from '../model';

const STORE = 'profiles';
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('home-improvement-hub-data', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other Hub tabs and retry.'));
  });
}

export async function readStoredProfile(): Promise<string | null> {
  const db = await openDatabase();
  try {
    const result = await new Promise<string | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(DATA_KEY);
      request.onsuccess = () => resolve(request.result as string | undefined);
      request.onerror = () => reject(request.error);
      tx.onabort = () => reject(tx.error);
    });
    // Migrate lazily: the next successful save writes IndexedDB. Never erase the old key on failure.
    return result === undefined ? await AsyncStorage.getItem(DATA_KEY) : result;
  } finally { db.close(); }
}

export async function writeStoredProfile(value: string) {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
      tx.objectStore(STORE).put(value, DATA_KEY);
    });
  } finally { db.close(); }
}
