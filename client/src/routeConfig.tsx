import { createBrowserRouter } from 'react-router-dom';
import { RootLayout } from './components/RootLayout';
import ForgetPassword from './routes/Auth/ForgetPassword';
import Login from './routes/Auth/Login';
import Register from './routes/Auth/Register';
import { Home } from './routes/Home';

export const routeConfig = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        path: '',
        element: <Home />,
      },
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
    ],
  },
]);
