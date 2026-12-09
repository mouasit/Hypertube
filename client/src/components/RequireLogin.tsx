import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContextProvider';

export function RequireLogin({ children }: { children: React.ReactNode }) {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/LandingPage" replace />;
  return children;
}
