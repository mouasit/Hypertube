import { Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import Header from '../components/Header';

export function RootLayout() {
  return (
    <div className="flex min-h-[calc(100vh-1rem)] flex-col md:min-h-[calc(100vh-1.5rem)]">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
