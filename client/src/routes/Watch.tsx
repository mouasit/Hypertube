import { getStreamUrl, getSubtitlesUrl } from '@/api/movies';
import { AuthContext } from '@/context/AuthContextProvider';
import { MoviesContext } from '@/context/MoviesContextProvider';
import { useContext, useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';

export default function Watch() {
  const { movieId = '' } = useParams();
  const { user } = useContext(AuthContext);
  const { setMovieWatched } = useContext(MoviesContext);
  const streamUrl: string = getStreamUrl({ movieId });
  const subtitlesUrl: string = getSubtitlesUrl({ movieId });

  useEffect(() => {
    if (user) setMovieWatched(movieId);
  }, [user, movieId, setMovieWatched]);

  if (!user) return <Navigate to="/Login" replace />; // only logged-in users can watch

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
        <track src={subtitlesUrl} kind="subtitles" srcLang="en" label="English" default />
      </video>
    </div>
  );
}
