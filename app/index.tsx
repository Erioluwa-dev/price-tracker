import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function ProductsScreen() {
  return (
    <View>
      <Text>Products</Text>
      <Link href="/calculator">New product</Link>
    </View>
  );
}
