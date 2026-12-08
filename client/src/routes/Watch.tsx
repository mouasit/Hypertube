import { getSubtitleLanguages } from '@/api/movies';
import { AuthContext } from '@/context/AuthContextProvider';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router-dom';
import { LanguageCodeSchema } from '../../../common/schema/Languages.schema';
import { serverUrl, subtitleLabels } from '../constants';
import NotFound from './NotFound';
import type { LanguageCode } from '../../../common/types/Languages.types';

export default function Watch() {
  const { user, setUser } = useContext(AuthContext);
  const { movieId } = useParams();
  const { t, i18n } = useTranslation();
  const [subtitleLanguages, setSubtitleLanguages] = useState<LanguageCode[]>([]);
  const [hasError, setHasError] = useState<boolean>(false);

  const { data: selectedLanguage = 'en' } = LanguageCodeSchema.safeParse(i18n.resolvedLanguage);

  function handleErrorShowMessage() {
    setHasError(true);
  }

  function handlePlayAddToWatchedMovies() {
    if (!movieId) return;
    setUser((currentUser) =>
      currentUser && !currentUser.watchedMovies.includes(movieId)
        ? { ...currentUser, watchedMovies: [...currentUser.watchedMovies, movieId] }
        : currentUser,
    );
  }

  useEffect(() => {
    if (!user || !movieId) return;
    getSubtitleLanguages({ movieId, languages: ['en', selectedLanguage] })
      .then((languages) => setSubtitleLanguages(languages))
      .catch(() => setSubtitleLanguages([]));
  }, [user, movieId, selectedLanguage]);

  if (!user) return <Navigate to="/Login" replace />;
  if (!movieId) return <Navigate to="/" replace />;

  if (hasError) return <NotFound message={t('movieUnavailable')} />;

  return (
    <div className="flex flex-1 items-center justify-center bg-black">
      <video
        key={movieId}
        src={`${serverUrl}/stream/${movieId}`}
        controls
        preload="none"
        crossOrigin="use-credentials"
        className="max-h-[90vh] w-[90vw]"
        onPlay={handlePlayAddToWatchedMovies}
        onError={handleErrorShowMessage}
      >
        {subtitleLanguages.map((language) => (
          <track
            key={language}
            src={`${serverUrl}/subtitles/${movieId}/${language}.vtt`}
            kind="subtitles"
            srcLang={language}
            label={subtitleLabels[language]}
            default={language === selectedLanguage}
          />
        ))}
      </video>
    </div>
  );
}
