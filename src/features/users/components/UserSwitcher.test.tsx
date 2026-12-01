import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { UsersProvider, useCurrentUser } from '../users.context';
import { CURRENT_USER_COOKIE } from '../users.domain';
import { UserSwitcher } from './UserSwitcher';

function CurrentUserProbe() {
  const { currentUserId } = useCurrentUser();
  return <p>Current user: {currentUserId}</p>;
}

function renderSwitcher(initialUserId = 1) {
  return renderWithProviders(
    <UsersProvider initialUserId={initialUserId}>
      <UserSwitcher />
      <CurrentUserProbe />
    </UsersProvider>,
  );
}

afterEach(() => {
  document.cookie = `${CURRENT_USER_COOKIE}=; path=/; max-age=0`;
});

it('shows the current user and switches to another one', async () => {
  const user = userEvent.setup();
  renderSwitcher(1);

  const select = await screen.findByRole('combobox', { name: 'User' });
  expect(select).toHaveTextContent('Alice');

  await user.click(select);
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Alice', 'Bob', 'Carol']);
  await user.click(screen.getByRole('option', { name: 'Bob' }));

  expect(screen.getByRole('combobox', { name: 'User' })).toHaveTextContent('Bob');
  expect(screen.getByText('Current user: 2')).toBeInTheDocument();
  expect(document.cookie).toContain(`${CURRENT_USER_COOKIE}=2`);
});

it('shows a loading state, then an error when users cannot be loaded', async () => {
  server.use(
    http.get('*/api/users', () =>
      HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'boom' } }, { status: 500 }),
    ),
  );
  renderSwitcher();

  expect(screen.getByLabelText('Loading users')).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load users');
});
