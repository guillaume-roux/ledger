import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

it('transfers from an account and confirms', async () => {
  const user = userEvent.setup();
  renderWithProviders(
    <UsersProvider initialUserId={1}>
      <HomePage />
    </UsersProvider>,
  );

  await user.click(await screen.findByRole('button', { name: 'Transfer from Main' }));
  const dialog = await screen.findByRole('dialog', { name: 'Transfer' });
  expect(await within(dialog).findByRole('combobox', { name: /From/ })).toHaveTextContent('Main · EUR');

  await user.click(within(dialog).getByRole('combobox', { name: /To/ }));
  await user.click(screen.getByRole('option', { name: 'Alice · Travel · USD' }));
  await user.type(within(dialog).getByRole('textbox', { name: /Amount/ }), '100');
  await user.click(within(dialog).getByRole('button', { name: 'Transfer' }));

  expect(await screen.findByText('Transferred €100.00 to “Travel” (US$108.00 received).')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
