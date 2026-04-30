import { Redirect } from 'expo-router';

export default function Index() {
  // Real routing happens in _layout.tsx AuthGate. This is just a placeholder.
  return <Redirect href="/(app)/(tabs)" />;
}
