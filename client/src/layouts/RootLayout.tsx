import { Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import Header from '../components/Header';

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mt-17 flex flex-1 flex-col">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
