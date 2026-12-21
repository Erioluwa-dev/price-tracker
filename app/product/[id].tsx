import { useLocalSearchParams } from 'expo-router';

import { ProductDetail } from '../../src/products/ProductDetail';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductDetail key={id} id={id} />;
}
