import { createBrowserRouter, Navigate } from 'react-router-dom';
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
import LandinPage from './routes/LandinPage';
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
        element: <Login />,
      },
      {
        path: '/Register',
        element: <Register />,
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
        element: <EditProfile />,
      },
      {
        path: '/Settings',
        element: <Settings />,
      },
      {
        path: '',
        element: (
          <RequireLogin>
            <Home />
          </RequireLogin>
        ),
      },
      {
        path: '/Home',
        element: (
          <RequireLogin>
            <Home />
          </RequireLogin>
        ),
      },
      {
        path: '/LandingPage',
        element: <LandinPage />,
      },
      {
        path: '/Watch/:movieId',
        element: <Watch />,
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
