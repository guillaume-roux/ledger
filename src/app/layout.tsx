import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { UserSwitcher } from '@/features/users/components/UserSwitcher';
import { UsersProvider } from '@/features/users/users.context';
import { CURRENT_USER_COOKIE } from '@/features/users/users.domain';
import { resolveCurrentUserId } from '@/features/users/users.service';
import { AppShell } from '@/shared/ui/AppShell';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Ledger',
  description: 'Bank account management and fund transfers',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const initialUserId = resolveCurrentUserId(cookieStore.get(CURRENT_USER_COOKIE)?.value);

  return (
    <html lang="en-GB" suppressHydrationWarning>
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <UsersProvider initialUserId={initialUserId}>
              <AppShell actions={<UserSwitcher />}>{children}</AppShell>
            </UsersProvider>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
