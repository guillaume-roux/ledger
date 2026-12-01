import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { mockAccounts } from '@/features/accounts/accounts.mocks';
import { UsersProvider } from '@/features/users/users.context';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { TransferDialog } from './TransferDialog';

const [aliceMain, aliceTravel, , bobMain] = mockAccounts;

function renderDialog({ userId = 1, fromAccountId = null as string | null } = {}) {
  const onTransferred = jest.fn();
  const requests: unknown[] = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST') requests.push(await request.clone().json());
  });
  renderWithProviders(
    <UsersProvider initialUserId={userId}>
      <TransferDialog open fromAccountId={fromAccountId} onClose={jest.fn()} onTransferred={onTransferred} />
    </UsersProvider>,
  );
  return { user: userEvent.setup(), onTransferred, requests };
}

async function choose(user: ReturnType<typeof userEvent.setup>, field: RegExp, option: string | RegExp) {
  await user.click(await screen.findByRole('combobox', { name: field }));
  await user.click(screen.getByRole('option', { name: option }));
}

afterEach(() => {
  server.events.removeAllListeners();
});

it('preselects the From account, previews the conversion and sends the transfer', async () => {
  const { user, onTransferred, requests } = renderDialog({ fromAccountId: aliceTravel!.id });

  const from = await screen.findByRole('combobox', { name: /From/ });
  expect(from).toHaveTextContent('Travel · USD');
  expect(screen.getByText('Available: US$300.00')).toBeInTheDocument();

  await choose(user, /To/, 'Bob · Main · GBP');
  const preview = screen.getByRole('status', { name: 'Conversion' });
  expect(preview).toHaveTextContent('Rate: 1 USD = 0.787 GBP');

  await user.type(screen.getByRole('textbox', { name: /Amount/ }), '100');
  expect(preview).toHaveTextContent('The recipient will receive £78.70.');

  await user.click(screen.getByRole('button', { name: 'Transfer' }));

  await waitFor(() => expect(onTransferred).toHaveBeenCalledTimes(1));
  expect(requests).toEqual([{ fromAccountId: aliceTravel!.id, toAccountId: bobMain!.id, amount: 10000 }]);
  expect(onTransferred).toHaveBeenCalledWith(
    expect.objectContaining({ debitedAmount: 10000, creditedAmount: 7870, creditCurrency: 'GBP' }),
    expect.objectContaining({ id: bobMain!.id }),
  );
});

it('lists recipients with owner, name and currency, the From account disabled', async () => {
  const { user } = renderDialog({ fromAccountId: aliceMain!.id });

  await user.click(await screen.findByRole('combobox', { name: /To/ }));
  const options = within(screen.getByRole('listbox')).getAllByRole('option');

  expect(options.map((o) => o.textContent)).toEqual([
    'Alice · Savings · CHF',
    'Alice · Travel · USD',
    'Alice · Main · EUR',
    'Bob · Yen · JPY',
    'Bob · Main · GBP',
  ]);
  expect(screen.getByRole('option', { name: 'Alice · Main · EUR' })).toHaveAttribute('aria-disabled', 'true');
});

it('checks the rules before submitting', async () => {
  const { user, requests } = renderDialog({ fromAccountId: aliceMain!.id });

  await choose(user, /To/, 'Alice · Travel · USD');
  await user.type(await screen.findByRole('textbox', { name: /Amount/ }), '1250.01');
  await user.click(screen.getByRole('button', { name: 'Transfer' }));
  expect(await screen.findByText('The amount exceeds the available balance.')).toBeInTheDocument();

  // Same account (BR-1): switching From to the chosen recipient is caught on the To field.
  await choose(user, /From/, 'Travel · USD');
  expect(await screen.findByText('Choose a different account.')).toBeInTheDocument();

  expect(requests).toEqual([]);
});

it('explains an error returned by the server and keeps the dialog open', async () => {
  server.use(
    http.post('*/api/transfers', () =>
      HttpResponse.json({ error: { code: 'INSUFFICIENT_FUNDS', message: 'Insufficient funds.' } }, { status: 422 }),
    ),
  );
  const { user, onTransferred } = renderDialog({ fromAccountId: aliceMain!.id });

  await choose(user, /To/, 'Bob · Main · GBP');
  await user.type(screen.getByRole('textbox', { name: /Amount/ }), '10');
  await user.click(screen.getByRole('button', { name: 'Transfer' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Insufficient funds: the balance has changed');
  expect(screen.getByRole('dialog', { name: 'Transfer' })).toBeInTheDocument();
  expect(onTransferred).not.toHaveBeenCalled();
});

it('explains when the user has no account to transfer from', async () => {
  renderDialog({ userId: 3 });

  expect(await screen.findByText(/You have no account to transfer from/)).toBeInTheDocument();
});
