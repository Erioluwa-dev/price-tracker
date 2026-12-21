import { useLocalSearchParams } from 'expo-router';

import { CalculatorScreen } from '../src/calculator/CalculatorScreen';

export default function CalculatorRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <CalculatorScreen key={id} id={id} />;
}
