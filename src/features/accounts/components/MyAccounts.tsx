'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { Account } from '../accounts.domain';
import { AccountList } from './AccountList';
import { CreateAccountDialog } from './CreateAccountDialog';
import { RenameAccountDialog } from './RenameAccountDialog';

/** "My accounts" section of the dashboard: the list, plus the create and rename dialogs. */
export function MyAccounts() {
  const [createOpen, setCreateOpen] = useState(false);
  // The account stays set while the rename dialog closes, so its content doesn't vanish mid-transition.
  const [renameOpen, setRenameOpen] = useState(false);
  const [renaming, setRenaming] = useState<Account | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const openRename = (account: Account) => {
    setRenaming(account);
    setRenameOpen(true);
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4" component="h1">
          My accounts
        </Typography>
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
          New account
        </Button>
      </Stack>

      <AccountList onCreate={() => setCreateOpen(true)} onRename={openRename} />

      <CreateAccountDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(account) => {
          setCreateOpen(false);
          setConfirmation(`Account “${account.name}” created.`);
        }}
      />
      <RenameAccountDialog
        open={renameOpen}
        account={renaming}
        onClose={() => setRenameOpen(false)}
        onRenamed={(account) => {
          setRenameOpen(false);
          setConfirmation(`Account renamed to “${account.name}”.`);
        }}
      />

      <Snackbar
        open={confirmation !== null}
        autoHideDuration={5000}
        onClose={(_, reason) => reason !== 'clickaway' && setConfirmation(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setConfirmation(null)}>
          {confirmation}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
