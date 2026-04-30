import {
  useFonts,
  NotoSansBengali_400Regular,
  NotoSansBengali_500Medium,
  NotoSansBengali_700Bold,
} from '@expo-google-fonts/noto-sans-bengali';

export function useAppFonts() {
  const [loaded, error] = useFonts({
    NotoSansBengali_400Regular,
    NotoSansBengali_500Medium,
    NotoSansBengali_700Bold,
  });
  return { loaded, error };
}
