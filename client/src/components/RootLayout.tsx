import { SearchContextProvider } from '@/context/SearchContextProvider';
import { Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import Header from '../components/Header';
import { MoviesContextProvider } from '../context/MoviesContextProvider';

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <MoviesContextProvider>
        <SearchContextProvider>
          <Header />
          <main className="mt-21 flex flex-1 flex-col md:mt-25">
            <Outlet />
          </main>
        </SearchContextProvider>
      </MoviesContextProvider>
      <Footer />
    </div>
  );
}
