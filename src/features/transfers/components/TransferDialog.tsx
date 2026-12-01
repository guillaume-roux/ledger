'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useId, useMemo, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { Account } from '@/features/accounts/accounts.domain';
import { useAccounts } from '@/features/accounts/accounts.queries';
import { convert, getRate } from '@/features/fx/fx.domain';
import type { User } from '@/features/users/users.domain';
import { useCurrentUser } from '@/features/users/users.context';
import { useUsers } from '@/features/users/users.queries';
import { isApiError } from '@/shared/http';
import { CURRENCY_EXPONENT, LOCALE, formatMoney, toMinor, type Currency } from '@/shared/money';
import { createTransferFormSchema, toCreateTransferRequest, type Transfer, type TransferFormValues } from '../transfers.domain';
import { useCreateTransfer } from '../transfers.queries';

type TransferDialogProps = {
  open: boolean;
  /** Preselected From account, when the dialog is opened from an account. */
  fromAccountId?: string | null;
  onClose: () => void;
  onTransferred: (transfer: Transfer, to: Account) => void;
};

export function TransferDialog({ open, fromAccountId = null, onClose, onTransferred }: TransferDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="sm">
      <DialogTitle id={titleId}>Transfer</DialogTitle>
      {/* The dialog unmounts its content once closed, so each opening starts with a fresh form. */}
      <TransferDialogContent fromAccountId={fromAccountId} onClose={onClose} onTransferred={onTransferred} />
    </Dialog>
  );
}

type ContentProps = Omit<TransferDialogProps, 'open' | 'fromAccountId'> & { fromAccountId: string | null };

function TransferDialogContent({ fromAccountId, onClose, onTransferred }: ContentProps) {
  const { currentUserId } = useCurrentUser();
  const mine = useAccounts(currentUserId);
  const all = useAccounts();
  const users = useUsers();

  if (mine.isPending || all.isPending || users.isPending) {
    return (
      <MessageContent onClose={onClose}>
        <Stack role="status" aria-label="Loading accounts" sx={{ alignItems: 'center', py: 3 }}>
          <CircularProgress />
        </Stack>
      </MessageContent>
    );
  }

  if (mine.isError || all.isError || users.isError) {
    const retry = () => [mine, all, users].filter((query) => query.isError).forEach((query) => void query.refetch());
    return (
      <MessageContent onClose={onClose}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={retry}>
              Retry
            </Button>
          }
        >
          Could not load the accounts.
        </Alert>
      </MessageContent>
    );
  }

  if (mine.data.length === 0) {
    return (
      <MessageContent onClose={onClose}>
        <Alert severity="info">You have no account to transfer from yet. Create one first.</Alert>
      </MessageContent>
    );
  }

  if (all.data.length < 2) {
    return (
      <MessageContent onClose={onClose}>
        <Alert severity="info">There is no other account to transfer to yet.</Alert>
      </MessageContent>
    );
  }

  const initialFromId =
    mine.data.find((account) => account.id === fromAccountId)?.id ?? (mine.data.length === 1 ? mine.data[0]!.id : '');

  return (
    <TransferForm
      myAccounts={mine.data}
      allAccounts={all.data}
      users={users.data}
      initialFromId={initialFromId}
      onClose={onClose}
      onTransferred={onTransferred}
    />
  );
}

function MessageContent({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <>
      <DialogContent>{children}</DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </>
  );
}

function errorMessage(error: unknown): string {
  if (!isApiError(error)) return 'Something went wrong. Please try again.';
  switch (error.code) {
    case 'SAME_ACCOUNT':
      return 'The From and To accounts must be different.';
    case 'INSUFFICIENT_FUNDS':
      return 'Insufficient funds: the balance has changed since you opened this dialog. Balances have been refreshed.';
    case 'AMOUNT_TOO_SMALL':
      return 'The amount is too small to transfer.';
    case 'ACCOUNT_NOT_FOUND':
      return 'One of the accounts no longer exists. The list has been refreshed.';
    case 'VALIDATION_ERROR':
      return `The transfer is invalid: ${error.message}`;
    case 'NETWORK_ERROR':
      return 'Could not reach the server. Check your connection and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

const rateFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 });

type TransferFormProps = Omit<ContentProps, 'fromAccountId'> & {
  myAccounts: Account[];
  allAccounts: Account[];
  users: User[];
  initialFromId: string;
};

function TransferForm({ myAccounts, allAccounts, users, initialFromId, onClose, onTransferred }: TransferFormProps) {
  const createTransfer = useCreateTransfer();

  const accountsById = useMemo(
    // The current user's own list wins, so From balances are the ones shown in "My accounts".
    () => new Map([...allAccounts, ...myAccounts].map((account) => [account.id, account])),
    [allAccounts, myAccounts],
  );
  const recipients = useMemo(() => {
    const ownerNames = new Map(users.map((user) => [user.id, user.name]));
    const mineFirst = [...myAccounts, ...allAccounts.filter((a) => !myAccounts.some((m) => m.id === a.id))];
    return mineFirst.map((account) => ({
      account,
      label: `${ownerNames.get(account.ownerId) ?? `User ${account.ownerId}`} · ${account.name} · ${account.currency}`,
    }));
  }, [allAccounts, myAccounts, users]);

  const schema = useMemo(() => createTransferFormSchema((id) => accountsById.get(id)), [accountsById]);
  const { control, handleSubmit, trigger, formState } = useForm<TransferFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fromAccountId: initialFromId, toAccountId: '', amount: '' },
  });
  const [fromId, toId, amountInput] = useWatch({ control, name: ['fromAccountId', 'toAccountId', 'amount'] });
  const from = accountsById.get(fromId);
  const to = accountsById.get(toId);

  // After a first submit, changing an account re-checks the fields that depend on it.
  const revalidate = () => {
    if (formState.isSubmitted) void trigger();
  };

  const onSubmit = handleSubmit((values) => {
    const target = accountsById.get(values.toAccountId);
    if (!from || !target) return;
    createTransfer.mutate(toCreateTransferRequest(values, from), {
      onSuccess: (transfer) => onTransferred(transfer, target),
    });
  });

  return (
    <Box component="form" noValidate onSubmit={onSubmit}>
      <DialogContent sx={{ pt: 1 }}>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {createTransfer.isError && <Alert severity="error">{errorMessage(createTransfer.error)}</Alert>}
          <Controller
            name="fromAccountId"
            control={control}
            render={({ field: { ref, onChange, ...field }, fieldState }) => (
              <TextField
                {...field}
                onChange={(event) => {
                  onChange(event);
                  revalidate();
                }}
                inputRef={ref}
                select
                label="From"
                required
                error={fieldState.invalid}
                helperText={
                  fieldState.error?.message ?? (from ? `Available: ${formatMoney(from.balance, from.currency)}` : ' ')
                }
              >
                {myAccounts.map((account) => (
                  <MenuItem key={account.id} value={account.id}>
                    {account.name} · {account.currency}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="toAccountId"
            control={control}
            render={({ field: { ref, onChange, ...field }, fieldState }) => (
              <TextField
                {...field}
                onChange={(event) => {
                  onChange(event);
                  revalidate();
                }}
                inputRef={ref}
                select
                label="To"
                required
                error={fieldState.invalid}
                helperText={fieldState.error?.message}
              >
                {recipients.map(({ account, label }) => (
                  <MenuItem key={account.id} value={account.id} disabled={account.id === fromId}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="amount"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                label="Amount"
                required
                error={fieldState.invalid}
                helperText={fieldState.error?.message ?? (from ? decimalsHint(from.currency) : ' ')}
                slotProps={{
                  htmlInput: { inputMode: 'decimal' },
                  input: from && { endAdornment: <InputAdornment position="end">{from.currency}</InputAdornment> },
                }}
              />
            )}
          />
          {from && to && from.currency !== to.currency && (
            <ConversionPreview from={from.currency} to={to.currency} amountInput={amountInput} />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={createTransfer.isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={createTransfer.isPending}>
          Transfer
        </Button>
      </DialogActions>
    </Box>
  );
}

function decimalsHint(currency: Currency): string {
  const decimals = CURRENCY_EXPONENT[currency];
  return decimals === 0 ? `In ${currency}, whole amounts only.` : `In ${currency}, up to ${decimals} decimals.`;
}

/** Previews the rate, and the amount the recipient will receive once the amount is valid. */
function ConversionPreview({ from, to, amountInput }: { from: Currency; to: Currency; amountInput: string }) {
  const amount = toMinor(amountInput, from);
  const credited = amount !== null && amount > 0 ? convert(amount, from, to).creditedAmount : null;

  return (
    <Alert severity="info" icon={false} role="status" aria-label="Conversion">
      <div>
        Rate: 1 {from} = {rateFormatter.format(getRate(from, to))} {to}
      </div>
      {credited !== null && credited > 0 && <div>The recipient will receive {formatMoney(credited, to)}.</div>}
    </Alert>
  );
}
