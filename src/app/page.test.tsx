import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import HomePage from './page';

it('renders the dashboard heading', () => {
  renderWithProviders(<HomePage />);
  expect(screen.getByRole('heading', { level: 1, name: 'My accounts' })).toBeInTheDocument();
});
