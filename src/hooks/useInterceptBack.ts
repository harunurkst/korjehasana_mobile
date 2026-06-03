import { useEffect } from 'react';
import { useNavigation } from 'expo-router';

/**
 * Intercept ALL back gestures (header arrow, Android hardware back, iOS
 * swipe-back) while `active` is true and call `onBack` instead of popping the
 * route. Used so a success-state view can pull the user back into the form
 * instead of skipping all the way to the previous screen.
 */
export function useInterceptBack(active: boolean, onBack: () => void) {
  const navigation = useNavigation();

  useEffect(() => {
    if (!active) return;
    const unsub = navigation.addListener('beforeRemove', (e) => {
      e.preventDefault();
      onBack();
    });
    return unsub;
  }, [active, navigation, onBack]);
}
