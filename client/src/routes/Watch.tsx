import { getStreamUrl, getSubtitleLanguages, getSubtitlesUrl } from '@/api/movies';
import { ButtonPrimary } from '@/components/layouts/Buttons';
import { LinkBack } from '@/components/layouts/Links';
import { AuthContext } from '@/context/AuthContextProvider';
import { MoviesContext } from '@/context/MoviesContextProvider';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router-dom';

// the name shown in the player's subtitles menu
const SUBTITLE_LABELS: Record<string, string> = { en: 'English', fr: 'Français', es: 'Español' };

export default function Watch() {
  const { movieId = '' } = useParams();
  const { user } = useContext(AuthContext);
  const { setMovieWatched } = useContext(MoviesContext);
  const { t, i18n } = useTranslation();
  const [subtitleLanguages, setSubtitleLanguages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true); // waiting for the first images, or for pieces
  const [hasError, setHasError] = useState<boolean>(false); // 404, 503, connection cut...
  const [retryCount, setRetryCount] = useState<number>(0); // a new key = a new <video> = a new request
  const streamUrl: string = getStreamUrl({ movieId });
  const siteLanguage: string = i18n.resolvedLanguage ?? 'en';

  useEffect(() => {
    if (user) setMovieWatched(movieId);
  }, [user, movieId, setMovieWatched]);

  // English always, + the user's language (the site language) if it is another one
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    getSubtitleLanguages({ movieId, languages: ['en', siteLanguage], signal: controller.signal })
      .then(setSubtitleLanguages)
      .catch(() => setSubtitleLanguages([])); // no subtitles: the movie still plays
    return () => controller.abort();
  }, [user, movieId, siteLanguage]);

  if (!user) return <Navigate to="/Login" replace />; // only logged-in users can watch

  // shown by default: the site language if it has subtitles, else English
  const defaultLanguage: string = subtitleLanguages.includes(siteLanguage) ? siteLanguage : 'en';

  const handleWaitingShowLoader = () => setIsLoading(true);
  const handlePlayingHideLoader = () => setIsLoading(false);
  // the browser doesn't say why (404 unknown movie, 503 no peers...): one message for all
  const handleErrorShowMessage = () => {
    setIsLoading(false);
    setHasError(true);
  };
  const handleClickRetry = () => {
    setHasError(false);
    setIsLoading(true);
    setRetryCount((count) => count + 1);
  };

  if (hasError)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-black text-center">
        <p className="text-whitePrimary text-lg">{t('movieUnavailable')}</p>
        <ButtonPrimary
          type="button"
          title={t('tryAgain')}
          onClick={handleClickRetry}
          className="w-auto px-8"
        />
        <LinkBack to="/" title={t('backToWatchingMovies')} />
      </div>
    );

  return (
    <div className="relative flex flex-1 items-center justify-center bg-black">
      {/* use-credentials: send the session cookie to the server (another origin: 3000), so it knows who watches */}
      <video
        key={`${movieId}-${retryCount}`}
        src={streamUrl}
        controls
        autoPlay
        muted
        crossOrigin="use-credentials"
        className="max-h-[90vh] w-[90vw]"
        onWaiting={handleWaitingShowLoader}
        onPlaying={handlePlayingHideLoader}
        onCanPlay={handlePlayingHideLoader}
        onError={handleErrorShowMessage}
      >
        {subtitleLanguages.map((language) => (
          <track
            key={language}
            src={getSubtitlesUrl({ movieId, language })}
            kind="subtitles"
            srcLang={language}
            label={SUBTITLE_LABELS[language] ?? language}
            default={language === defaultLanguage}
          />
        ))}
      </video>
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />
        </div>
      )}
    </div>
  );
}
