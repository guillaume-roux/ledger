'use client';

import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { useState } from 'react';
import type { Account } from '@/features/accounts/accounts.domain';
import { MyAccounts } from '@/features/accounts/components/MyAccounts';
import { TransferDialog } from '@/features/transfers/components/TransferDialog';
import type { Transfer } from '@/features/transfers/transfers.domain';
import { formatMoney } from '@/shared/money';

function confirmationFor(transfer: Transfer, to: Account): string {
  const sent = formatMoney(transfer.debitedAmount, transfer.debitCurrency);
  if (transfer.debitCurrency === transfer.creditCurrency) return `Transferred ${sent} to “${to.name}”.`;
  return `Transferred ${sent} to “${to.name}” (${formatMoney(transfer.creditedAmount, transfer.creditCurrency)} received).`;
}

/** The dashboard: "My accounts" plus the transfer dialog it opens. */
export function Dashboard() {
  // The From account stays set while the dialog closes, so its content doesn't change mid-transition.
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferFromId, setTransferFromId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  return (
    <>
      <MyAccounts
        onTransfer={(account) => {
          setTransferFromId(account?.id ?? null);
          setTransferOpen(true);
        }}
      />
      <TransferDialog
        open={transferOpen}
        fromAccountId={transferFromId}
        onClose={() => setTransferOpen(false)}
        onTransferred={(transfer, to) => {
          setTransferOpen(false);
          setConfirmation(confirmationFor(transfer, to));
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
    </>
  );
}
