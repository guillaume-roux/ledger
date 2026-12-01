'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { AccountList } from './AccountList';

/** "My accounts" section of the dashboard. */
export function MyAccounts() {
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        My accounts
      </Typography>
      <AccountList />
    </Stack>
  );
}
