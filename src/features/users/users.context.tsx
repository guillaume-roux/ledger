'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CURRENT_USER_COOKIE, type UserId } from './users.domain';

type CurrentUserContextValue = {
  currentUserId: UserId;
  setCurrentUserId: (id: UserId) => void;
};

const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

function writeCurrentUserCookie(id: UserId) {
  document.cookie = `${CURRENT_USER_COOKIE}=${id}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; SameSite=Lax`;
}

type UsersProviderProps = {
  /** Resolved on the server from the cookie, so the first render shows the right user. */
  initialUserId: UserId;
  children: ReactNode;
};

export function UsersProvider({ initialUserId, children }: UsersProviderProps) {
  const [currentUserId, setState] = useState(initialUserId);

  // Queries that depend on the user are keyed by `currentUserId`, so changing it refetches them.
  const setCurrentUserId = useCallback((id: UserId) => {
    writeCurrentUserCookie(id);
    setState(id);
  }, []);

  const value = useMemo(() => ({ currentUserId, setCurrentUserId }), [currentUserId, setCurrentUserId]);

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser(): CurrentUserContextValue {
  const value = useContext(CurrentUserContext);
  if (!value) throw new Error('useCurrentUser must be used inside <UsersProvider>.');
  return value;
}
