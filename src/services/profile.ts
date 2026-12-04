import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DATA_KEY, EMPTY, isProfile, type Profile } from '../model';

export type UpdateProfile = (change: (current: Profile) => Profile) => void;

export function useProfile() {
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<'open' | 'save' | null>(null);
  const current = useRef(EMPTY);
  const queue = useRef(Promise.resolve());

  const load = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(DATA_KEY);
      if (raw) {
        const data: unknown = JSON.parse(raw);
        if (!isProfile(data)) throw new Error('Invalid profile');
        current.current = data;
        setProfile(data);
      }
      setError(null);
      setReady(true);
    } catch {
      setError('open');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const persist = useCallback((next: Profile) => {
    queue.current = queue.current.then(async () => {
      try {
        await AsyncStorage.setItem(DATA_KEY, JSON.stringify(next));
        setError(null);
      } catch {
        setError('save');
      }
    });
  }, []);

  const update: UpdateProfile = useCallback(change => {
    const next = change(current.current);
    current.current = next;
    setProfile(next);
    persist(next);
  }, [persist]);

  return {profile, update, ready, error, retry: error === 'open' ? load : () => persist(current.current)};
}
