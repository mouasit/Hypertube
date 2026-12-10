import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireGuest } from './components/RequireGuest';
import { RequireLogin } from './components/RequireLogin';
import { RootLayout } from './components/RootLayout';
import ConfirmEmail from './routes/Auth/ConfirmEmail';
import ForgetPassword from './routes/Auth/ForgetPassword';
import Login from './routes/Auth/Login';
import Register from './routes/Auth/Register';
import ResetPassword from './routes/Auth/ResetPassword';
import VerifyEmail from './routes/Auth/VerifyEmail';
import EditProfile from './routes/EditProfile';
import { Home } from './routes/Home';
import NotFound from './routes/NotFound';
import Settings from './routes/Settings';
import Watch from './routes/Watch';

export const routeConfig = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        path: '/Login',
        handle: { titleKey: 'sign in' },
        element: (
          <RequireGuest>
            <Login />
          </RequireGuest>
        ),
      },
      {
        path: '/Register',
        handle: { titleKey: 'createAccount' },
        element: (
          <RequireGuest>
            <Register />
          </RequireGuest>
        ),
      },
      {
        path: '/ForgetPassword',
        handle: { titleKey: 'resetPassword' },
        element: <ForgetPassword />,
      },
      {
        path: '/VerifyEmail',
        handle: { titleKey: 'emailVerification' },
        element: <VerifyEmail />,
      },
      {
        path: '/ConfirmEmail',
        handle: { titleKey: 'emailChange' },
        element: <ConfirmEmail />,
      },
      {
        path: '/ResetPassword',
        handle: { titleKey: 'chooseNewPassword' },
        element: <ResetPassword />,
      },
      {
        path: '/EditProfile',
        handle: { titleKey: 'editProfile' },
        element: (
          <RequireLogin>
            <EditProfile />
          </RequireLogin>
        ),
      },
      {
        path: '/Settings',
        handle: { titleKey: 'settings' },
        element: (
          <RequireLogin>
            <Settings />
          </RequireLogin>
        ),
      },
      {
        path: '',
        element: <Home />,
      },
      {
        path: '/Home',
        element: <Home />,
      },
      {
        path: '/Watch/:movieId',
        handle: { titleKey: 'watch' },
        element: (
          <RequireLogin>
            <Watch />
          </RequireLogin>
        ),
      },
      {
        path: '/Watch',
        element: <Navigate to="/" replace />,
      },
      {
        path: '*',
        handle: { titleKey: 'notFound' },
        element: <NotFound />,
      },
    ],
  },
]);
