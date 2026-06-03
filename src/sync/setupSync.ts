import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { useOutboxStore } from './outbox';
import { syncOutbox } from './syncOutbox';

let initialised = false;

export function setupSync() {
  if (initialised) return;
  initialised = true;

  // Hydrate outbox once on startup
  void useOutboxStore.getState().hydrate().then(() => void syncOutbox());

  // Drain whenever the network comes back
  NetInfo.addEventListener((state) => {
    if (state.isConnected && state.isInternetReachable !== false) {
      void syncOutbox();
    }
  });

  // Drain on app foreground
  AppState.addEventListener('change', (next) => {
    if (next === 'active') void syncOutbox();
  });
}
