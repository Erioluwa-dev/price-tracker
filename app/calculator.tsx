import { useHeaderHeight } from 'expo-router/react-navigation';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CalculatorForm } from '../src/calculator/CalculatorForm';
import { emptyDraft } from '../src/calculator/draft';
import { colors } from '../src/ui/theme';

export default function CalculatorScreen() {
  const headerHeight = useHeaderHeight();
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}>
      <CalculatorForm initialDraft={emptyDraft()} keyboardVerticalOffset={headerHeight} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
});
