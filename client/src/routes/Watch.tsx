import { getStreamUrl, getSubtitleLanguages, getSubtitlesUrl } from '@/api/movies';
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
  const { i18n } = useTranslation();
  const [subtitleLanguages, setSubtitleLanguages] = useState<string[]>([]);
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

  return (
    <div className="flex flex-1 items-center justify-center bg-black">
      {/* use-credentials: send the session cookie to the server (another origin: 3000), so it knows who watches */}
      <video
        key={movieId}
        src={streamUrl}
        controls
        autoPlay
        muted
        crossOrigin="use-credentials"
        className="max-h-[90vh] w-[90vw]"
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
    </div>
  );
}
