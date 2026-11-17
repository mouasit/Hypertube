import { Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import Header from '../components/Header';
import { MoviesContextProvider } from '../context/MoviesContextProvider';

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mt-21 flex flex-1 flex-col md:mt-25">
        <MoviesContextProvider>
          <Outlet />
        </MoviesContextProvider>
      </main>
      <Footer />
    </div>
  );
}
