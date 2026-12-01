'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useId } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useCurrentUser } from '@/features/users/users.context';
import { isApiError } from '@/shared/http';
import { CURRENCIES, CURRENCY_EXPONENT } from '@/shared/money';
import {
  ACCOUNT_NAME_MAX_LENGTH,
  CreateAccountFormSchema,
  toCreateAccountRequest,
  type Account,
  type CreateAccountFormValues,
} from '../accounts.domain';
import { useCreateAccount } from '../accounts.queries';

type CreateAccountDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (account: Account) => void;
};

export function CreateAccountDialog({ open, onClose, onCreated }: CreateAccountDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="xs">
      {/* The dialog unmounts its content once closed, so the form and mutation start fresh each time. */}
      <CreateAccountForm titleId={titleId} onClose={onClose} onCreated={onCreated} />
    </Dialog>
  );
}

function errorMessage(error: unknown): string {
  if (!isApiError(error)) return 'Something went wrong. Please try again.';
  switch (error.code) {
    case 'USER_NOT_FOUND':
      return 'Your user no longer exists. Pick another user in the header.';
    case 'VALIDATION_ERROR':
      return `The account is invalid: ${error.message}`;
    case 'NETWORK_ERROR':
      return 'Could not reach the server. Check your connection and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

function CreateAccountForm({ titleId, onClose, onCreated }: Omit<CreateAccountDialogProps, 'open'> & { titleId: string }) {
  const { currentUserId } = useCurrentUser();
  const createAccount = useCreateAccount();
  const { control, handleSubmit } = useForm<CreateAccountFormValues>({
    resolver: zodResolver(CreateAccountFormSchema),
    defaultValues: { name: '', currency: 'EUR', initialBalance: '0' },
  });
  const currency = useWatch({ control, name: 'currency' });
  const decimals = CURRENCY_EXPONENT[currency];

  const onSubmit = handleSubmit((values) =>
    createAccount.mutate(toCreateAccountRequest(values, currentUserId), { onSuccess: onCreated }),
  );

  return (
    <Box component="form" noValidate onSubmit={onSubmit}>
      <DialogTitle id={titleId}>New account</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {createAccount.isError && <Alert severity="error">{errorMessage(createAccount.error)}</Alert>}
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
          <Controller
            name="currency"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                select
                label="Currency"
                required
                error={fieldState.invalid}
                helperText={fieldState.error?.message}
              >
                {CURRENCIES.map((code) => (
                  <MenuItem key={code} value={code}>
                    {code}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="initialBalance"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                label="Initial balance"
                error={fieldState.invalid}
                helperText={
                  fieldState.error?.message ??
                  (decimals === 0 ? 'Whole amounts only.' : `Up to ${decimals} decimals.`)
                }
                slotProps={{
                  htmlInput: { inputMode: 'decimal' },
                  input: { endAdornment: <InputAdornment position="end">{currency}</InputAdornment> },
                }}
              />
            )}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={createAccount.isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={createAccount.isPending}>
          Create
        </Button>
      </DialogActions>
    </Box>
  );
}
