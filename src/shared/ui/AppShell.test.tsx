import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import { AppShell } from './AppShell';

it('renders the app bar with the title and the page content in main', () => {
  renderWithProviders(<AppShell>Page content</AppShell>);

  expect(within(screen.getByRole('banner')).getByText('Ledger')).toBeInTheDocument();
  expect(within(screen.getByRole('main')).getByText('Page content')).toBeInTheDocument();
});

it('renders actions in the app bar', () => {
  renderWithProviders(<AppShell actions={<button type="button">Switch user</button>}>Content</AppShell>);

  expect(
    within(screen.getByRole('banner')).getByRole('button', { name: 'Switch user' }),
  ).toBeInTheDocument();
});
