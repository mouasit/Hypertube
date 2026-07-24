import { createBrowserRouter } from 'react-router-dom';
import { RootLayout } from './layouts/RootLayout';
import { Home } from './routes/Home';
import Login from './routes/Login';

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
    ],
  },
]);
