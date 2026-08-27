import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { routeConfig } from './routeConfig';
import './index.css';
import './i18n';

createRoot(document.getElementById('root')!).render(<RouterProvider router={routeConfig} />);
