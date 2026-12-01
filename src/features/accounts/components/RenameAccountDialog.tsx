'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { isApiError } from '@/shared/http';
import {
  ACCOUNT_NAME_MAX_LENGTH,
  RenameAccountRequestSchema,
  type Account,
  type RenameAccountRequest,
} from '../accounts.domain';
import { useRenameAccount } from '../accounts.queries';

type RenameAccountDialogProps = {
  open: boolean;
  /** Kept by the parent while the dialog closes, so its content doesn't vanish mid-transition. */
  account: Account | null;
  onClose: () => void;
  onRenamed: (account: Account) => void;
};

export function RenameAccountDialog({ open, account, onClose, onRenamed }: RenameAccountDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="xs">
      {account && (
        // Keyed and remounted per opening, so the name is prefilled and old errors are cleared.
        <RenameAccountForm key={account.id} titleId={titleId} account={account} onClose={onClose} onRenamed={onRenamed} />
      )}
    </Dialog>
  );
}

function errorMessage(error: unknown): string {
  if (!isApiError(error)) return 'Something went wrong. Please try again.';
  switch (error.code) {
    case 'ACCOUNT_NOT_FOUND':
      return 'This account no longer exists.';
    case 'VALIDATION_ERROR':
      return `The name is invalid: ${error.message}`;
    case 'NETWORK_ERROR':
      return 'Could not reach the server. Check your connection and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

function RenameAccountForm({
  titleId,
  account,
  onClose,
  onRenamed,
}: Omit<RenameAccountDialogProps, 'open' | 'account'> & { titleId: string; account: Account }) {
  const renameAccount = useRenameAccount();
  const { control, handleSubmit } = useForm<RenameAccountRequest>({
    resolver: zodResolver(RenameAccountRequestSchema),
    defaultValues: { name: account.name },
  });

  const onSubmit = handleSubmit(({ name }) =>
    renameAccount.mutate({ id: account.id, name }, { onSuccess: onRenamed }),
  );

  return (
    <Box component="form" noValidate onSubmit={onSubmit}>
      <DialogTitle id={titleId}>Rename account</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, display: 'grid', gap: 2.5 }}>
          {renameAccount.isError && <Alert severity="error">{errorMessage(renameAccount.error)}</Alert>}
          <Controller
            name="name"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                label="Name"
                required
                autoFocus
                error={fieldState.invalid}
                helperText={fieldState.error?.message}
                slotProps={{ htmlInput: { maxLength: ACCOUNT_NAME_MAX_LENGTH } }}
              />
            )}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={renameAccount.isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={renameAccount.isPending}>
          Save
        </Button>
      </DialogActions>
    </Box>
  );
}
