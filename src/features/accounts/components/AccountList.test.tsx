import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { UsersProvider } from '@/features/users/users.context';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { AccountList } from './AccountList';

function renderList(userId = 1) {
  return renderWithProviders(
    <UsersProvider initialUserId={userId}>
      <AccountList onCreate={jest.fn()} onRename={jest.fn()} />
    </UsersProvider>,
  );
}

it('lists the current user’s accounts newest first with formatted balances', async () => {
  renderList(1);

  expect(screen.getByRole('status', { name: 'Loading accounts' })).toBeInTheDocument();

  const list = await screen.findByRole('list', { name: 'Accounts' });
  const rows = within(list).getAllByRole('listitem');
  expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual(['Savings', 'Travel', 'Main']);

  const main = within(list).getByRole('listitem', { name: 'Main' });
  expect(main).toHaveTextContent('EUR · Created 1 Jan 2026');
  expect(main).toHaveTextContent('€1,250.00');
  expect(within(list).getByRole('listitem', { name: 'Travel' })).toHaveTextContent('US$300.00');
});

it('shows an empty state for a user without accounts', async () => {
  renderList(3);

  expect(await screen.findByRole('heading', { name: 'No accounts yet' })).toBeInTheDocument();
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

it('shows an error that can be retried', async () => {
  const user = userEvent.setup();
  server.use(
    http.get(
      '*/api/accounts',
      () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'boom' } }, { status: 500 }),
      { once: true },
    ),
  );
  renderList(1);

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your accounts.');

  await user.click(screen.getByRole('button', { name: 'Retry' }));

  expect(await screen.findByRole('list', { name: 'Accounts' })).toBeInTheDocument();
});
