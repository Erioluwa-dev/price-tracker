import { Stack } from 'expo-router';

import { RepositoryProvider } from '../src/storage/RepositoryProvider';

export default function RootLayout() {
  return (
    <RepositoryProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Products' }} />
        <Stack.Screen name="calculator" options={{ title: 'Calculator' }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Product' }} />
      </Stack>
    </RepositoryProvider>
  );
}
