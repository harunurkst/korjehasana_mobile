import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'kh.lastTeamId';

export function useLastTeam() {
  const [teamId, setTeamId] = useState<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setTeamId(Number(raw));
      })
      .catch(() => {});
  }, []);

  const remember = async (id: number) => {
    setTeamId(id);
    await AsyncStorage.setItem(KEY, String(id));
  };

  return { teamId, remember };
}
