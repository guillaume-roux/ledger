import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { UsersProvider } from '@/features/users/users.context';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { MyAccounts } from './MyAccounts';

function renderDashboard(userId = 1) {
  return renderWithProviders(
    <UsersProvider initialUserId={userId}>
      <MyAccounts />
    </UsersProvider>,
  );
}

describe('New account', () => {
  it('validates inline, then creates the account for the current user', async () => {
    const user = userEvent.setup();
    let body: unknown;
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') body = await request.clone().json();
    });
    renderDashboard(3);

    // Empty state call to action opens the same dialog.
    await user.click(await screen.findByRole('button', { name: 'Create an account' }));
    const dialog = screen.getByRole('dialog', { name: 'New account' });

    await user.click(within(dialog).getByRole('combobox', { name: /Currency/ }));
    await user.click(screen.getByRole('option', { name: 'JPY' }));
    const balance = within(dialog).getByRole('textbox', { name: 'Initial balance' });
    await user.clear(balance);
    await user.type(balance, '10.5');
    await user.click(within(dialog).getByRole('button', { name: 'Create' }));

    expect(await within(dialog).findByText('Name is required.')).toBeInTheDocument();
    expect(within(dialog).getByText('Too many decimals for this currency.')).toBeInTheDocument();
    expect(body).toBeUndefined();

    await user.type(within(dialog).getByRole('textbox', { name: /Name/ }), 'Wallet');
    await user.clear(balance);
    await user.type(balance, '1500');
    await user.click(within(dialog).getByRole('button', { name: 'Create' }));

    expect(await screen.findByText('Account “Wallet” created.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(body).toEqual({ ownerId: 3, name: 'Wallet', currency: 'JPY', initialBalance: 1500 });

    server.events.removeAllListeners();
  });

  it('shows an API error and keeps the dialog open', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/api/accounts', () =>
        HttpResponse.json({ error: { code: 'USER_NOT_FOUND', message: 'User 1 does not exist.' } }, { status: 404 }),
      ),
    );
    renderDashboard(1);

    await user.click(screen.getByRole('button', { name: 'New account' }));
    const dialog = screen.getByRole('dialog', { name: 'New account' });
    await user.type(within(dialog).getByRole('textbox', { name: /Name/ }), 'Pot');
    await user.click(within(dialog).getByRole('button', { name: 'Create' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Your user no longer exists');
  });
});

describe('Rename', () => {
  it('prefills the name and renames the account', async () => {
    const user = userEvent.setup();
    renderDashboard(1);

    await user.click(await screen.findByRole('button', { name: 'Rename Travel' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename account' });
    const name = within(dialog).getByRole('textbox', { name: /Name/ });
    expect(name).toHaveValue('Travel');

    await user.clear(name);
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText('Name is required.')).toBeInTheDocument();

    await user.type(name, 'Holidays');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Account renamed to “Holidays”.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('explains when the account no longer exists', async () => {
    const user = userEvent.setup();
    server.use(
      http.patch('*/api/accounts/:id', () =>
        HttpResponse.json({ error: { code: 'ACCOUNT_NOT_FOUND', message: 'gone' } }, { status: 404 }),
      ),
    );
    renderDashboard(1);

    await user.click(await screen.findByRole('button', { name: 'Rename Main' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This account no longer exists.');
  });
});
