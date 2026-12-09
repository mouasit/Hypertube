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
        element: (
          <RequireGuest>
            <Login />
          </RequireGuest>
        ),
      },
      {
        path: '/Register',
        element: (
          <RequireGuest>
            <Register />
          </RequireGuest>
        ),
      },
      {
        path: '/ForgetPassword',
        element: <ForgetPassword />,
      },
      {
        path: '/VerifyEmail',
        element: <VerifyEmail />,
      },
      {
        path: '/ConfirmEmail',
        element: <ConfirmEmail />,
      },
      {
        path: '/ResetPassword',
        element: <ResetPassword />,
      },
      {
        path: '/EditProfile',
        element: (
          <RequireLogin>
            <EditProfile />
          </RequireLogin>
        ),
      },
      {
        path: '/Settings',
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
        element: <NotFound />,
      },
    ],
  },
]);
