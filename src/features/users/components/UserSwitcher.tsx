'use client';

import { useId } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { useCurrentUser } from '../users.context';
import { useUsers } from '../users.queries';

export function UserSwitcher() {
  const labelId = useId();
  const { currentUserId, setCurrentUserId } = useCurrentUser();
  const { data: users, isPending, isError } = useUsers();

  if (isPending) {
    return <CircularProgress color="inherit" size={20} aria-label="Loading users" />;
  }

  if (isError) {
    return (
      <Typography variant="body2" role="alert">
        Could not load users
      </Typography>
    );
  }

  return (
    <FormControl size="small" sx={{ minWidth: 160 }}>
      <InputLabel id={labelId} sx={{ color: 'inherit', '&.Mui-focused': { color: 'inherit' } }}>
        User
      </InputLabel>
      <Select
        labelId={labelId}
        label="User"
        value={currentUserId}
        onChange={(event) => setCurrentUserId(Number(event.target.value))}
        sx={{
          color: 'inherit',
          '.MuiOutlinedInput-notchedOutline': { borderColor: 'currentColor' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'currentColor' },
          // The default focus color is primary.main, the same as the app bar background.
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'currentColor' },
          '.MuiSvgIcon-root': { color: 'inherit' },
        }}
      >
        {users.map((user) => (
          <MenuItem key={user.id} value={user.id}>
            {user.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
