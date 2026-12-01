'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Fragment } from 'react';
import { useCurrentUser } from '@/features/users/users.context';
import { formatDate } from '@/shared/date';
import { formatMoney } from '@/shared/money';
import type { Account } from '../accounts.domain';
import { useAccounts } from '../accounts.queries';

type AccountListProps = {
  onCreate: () => void;
  onRename: (account: Account) => void;
  /** Shows a "Transfer" action per account when set. */
  onTransfer?: (account: Account) => void;
};

export function AccountList({ onCreate, onRename, onTransfer }: AccountListProps) {
  const { currentUserId } = useCurrentUser();
  const { data: accounts, isPending, isError, refetch, isRefetching } = useAccounts(currentUserId);

  if (isPending) return <AccountListSkeleton />;

  if (isError) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => refetch()} loading={isRefetching}>
            Retry
          </Button>
        }
      >
        Could not load your accounts.
      </Alert>
    );
  }

  if (accounts.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 5 }, textAlign: 'center' }}>
        <Typography variant="h6" component="h2" gutterBottom>
          No accounts yet
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Create your first account to start managing your money.
        </Typography>
        <Button variant="contained" onClick={onCreate}>
          Create an account
        </Button>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" component="ul" aria-label="Accounts" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {accounts.map((account, index) => (
        <Fragment key={account.id}>
          {index > 0 && <Divider component="li" aria-hidden />}
          <AccountRow
            account={account}
            onRename={() => onRename(account)}
            onTransfer={onTransfer && (() => onTransfer(account))}
          />
        </Fragment>
      ))}
    </Paper>
  );
}

type AccountRowProps = { account: Account; onRename: () => void; onTransfer?: () => void };

function AccountRow({ account, onRename, onTransfer }: AccountRowProps) {
  return (
    <Box
      component="li"
      aria-label={account.name}
      sx={{ display: 'flex', alignItems: 'center', gap: 2, px: { xs: 2, md: 3 }, py: 2, flexWrap: 'wrap' }}
    >
      <Box sx={{ flex: '1 1 12rem', minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 600 }}>
          {account.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {account.currency} · Created {formatDate(account.createdAt)}
        </Typography>
      </Box>
      <Typography variant="h6" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatMoney(account.balance, account.currency)}
      </Typography>
      <Stack direction="row" spacing={1}>
        {onTransfer && (
          <Button size="small" onClick={onTransfer} aria-label={`Transfer from ${account.name}`}>
            Transfer
          </Button>
        )}
        <Button size="small" onClick={onRename} aria-label={`Rename ${account.name}`}>
          Rename
        </Button>
      </Stack>
    </Box>
  );
}

function AccountListSkeleton() {
  return (
    <Paper variant="outlined" role="status" aria-label="Loading accounts">
      <Stack divider={<Divider />}>
        {[0, 1, 2].map((key) => (
          <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 2, px: { xs: 2, md: 3 }, py: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Skeleton width="30%" />
              <Skeleton width="45%" />
            </Box>
            <Skeleton width={100} height={32} />
          </Box>
        ))}
      </Stack>
    </Paper>
  );
}
