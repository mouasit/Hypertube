import { createContext, useEffect, useState } from 'react';
import { getCurrentUser } from '../api/auth';
import type { PublicUser } from '../../../common/types/Auth.types';

export const AuthContext = createContext<{
  user: PublicUser | null;
  setUser: React.Dispatch<React.SetStateAction<PublicUser | null>>;
}>({
  user: null,
  setUser: () => {},
});

export function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(true);

  useEffect(() => {
    getCurrentUser().then((currentUser) => {
      setUser(currentUser);
      setIsCheckingSession(false);
    });
  }, []);

  if (isCheckingSession) return null;

  return <AuthContext.Provider value={{ user, setUser }}>{children}</AuthContext.Provider>;
}
