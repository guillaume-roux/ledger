import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import HomePage from './page';

it('renders the app title', () => {
  renderWithProviders(<HomePage />);
  expect(screen.getByRole('heading', { name: 'Ledger' })).toBeInTheDocument();
});
