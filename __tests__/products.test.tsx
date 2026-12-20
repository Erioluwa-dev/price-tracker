import { render, screen } from '@testing-library/react-native';

import ProductsScreen from '../app/index';

describe('Products placeholder screen', () => {
  it('renders its title and a link to the calculator', async () => {
    await render(<ProductsScreen />);
    expect(screen.getByText('Products')).toBeTruthy();
    expect(screen.getByText('New product')).toBeTruthy();
  });
});
