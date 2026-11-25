import { createContext, useState } from 'react';
import type { PublicUser } from '../../../common/types/Auth.types';

// No session yet: the user only lives in memory, so a page refresh logs out.
export const AuthContext = createContext<{
  user: PublicUser | null;
  setUser: React.Dispatch<React.SetStateAction<PublicUser | null>>;
}>({
  user: null,
  setUser: () => {},
});

export function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  return <AuthContext.Provider value={{ user, setUser }}>{children}</AuthContext.Provider>;
}
