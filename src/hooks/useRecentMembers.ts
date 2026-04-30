import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Member } from '@/types/api';

const KEY = 'kh.recentMembers';
const MAX = 5;

export function useRecentMembers() {
  const [recent, setRecent] = useState<Member[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setRecent(JSON.parse(raw) as Member[]);
      })
      .catch(() => {});
  }, []);

  const push = async (m: Member) => {
    const next = [m, ...recent.filter((r) => r.id !== m.id)].slice(0, MAX);
    setRecent(next);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  };

  return { recent, push };
}
