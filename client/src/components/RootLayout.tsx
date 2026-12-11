import { SearchContextProvider } from '@/context/SearchContextProvider';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useMatches } from 'react-router-dom';
import Footer from '../components/Footer';
import Header from '../components/Header';
import { appName } from '../constants';
import { AuthContextProvider } from '../context/AuthContextProvider';
import { MoviesContextProvider } from '../context/MoviesContextProvider';
import { appMaxWidth } from '../ui.constants';

export function RootLayout() {
  return (
    <>
      <DocumentTitle />
      <ScrollRestoration />
      <AuthContextProvider>
        <div className={`mx-auto flex min-h-screen w-full flex-col ${appMaxWidth}`}>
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
      </AuthContextProvider>
    </>
  );
}

function DocumentTitle() {
  const matches = useMatches();
  const { t } = useTranslation();

  const titleKeys: string[] = matches
    .map((match) => getTitleKey(match.handle))
    .filter((key) => key !== undefined);
  const titleKey: string | undefined = titleKeys[titleKeys.length - 1];

  useEffect(() => {
    if (!titleKey) {
      document.title = appName;
      return;
    }
    const title: string = t(titleKey);
    document.title = `${appName} · ${title.charAt(0).toUpperCase()}${title.slice(1)}`;
  }, [titleKey, t]);

  return null;
}

function getTitleKey(handle: unknown): string | undefined {
  if (typeof handle === 'object' && handle !== null && 'titleKey' in handle)
    return typeof handle.titleKey === 'string' ? handle.titleKey : undefined;
  return undefined;
}
