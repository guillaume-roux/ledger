import { screen, within } from '@testing-library/react';
import { UsersProvider } from '@/features/users/users.context';
import { renderWithProviders } from '@/test/render';
import HomePage from './page';

it('renders the current user’s dashboard', async () => {
  renderWithProviders(
    <UsersProvider initialUserId={1}>
      <HomePage />
    </UsersProvider>,
  );

  expect(screen.getByRole('heading', { level: 1, name: 'My accounts' })).toBeInTheDocument();
  const list = await screen.findByRole('list', { name: 'Accounts' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(3);
});
