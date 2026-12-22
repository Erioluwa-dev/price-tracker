import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useLocalSearchParams } from 'expo-router';

import { CalculatorScreen } from '../src/calculator/CalculatorScreen';

export default function CalculatorRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // This route is a modal. On iOS a sheet from the root provider would draw
  // under it, so the calculator's sheets need a provider inside it.
  return (
    <BottomSheetModalProvider>
      <CalculatorScreen key={id} id={id} />
    </BottomSheetModalProvider>
  );
}
