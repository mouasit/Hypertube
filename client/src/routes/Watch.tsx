import { getMovieComments, postMovieComment } from '@/api/comments';
import { getSubtitleLanguages } from '@/api/movies';
import { AuthContext } from '@/context/AuthContextProvider';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router-dom';
import { LanguageCodeSchema } from '../../../common/schema/Languages.schema';
import { toProfilePictureUrl } from '../api/auth';
import { serverUrl, subtitleLabels } from '../constants';
import NotFound from './NotFound';
import type { LanguageCode } from '../../../common/types/Languages.types';
import type { MovieComment } from '@/api/comments';
import type { ChangeEvent, FormEvent } from 'react';

export default function Watch() {
  const { user, setUser } = useContext(AuthContext);
  const { movieId } = useParams();
  const { t, i18n } = useTranslation();
  const [subtitleLanguages, setSubtitleLanguages] = useState<LanguageCode[]>([]);
  const [hasError, setHasError] = useState<boolean>(false);
  const [comments, setComments] = useState<MovieComment[]>([]);
  const [newComment, setNewComment] = useState<string>('');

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

  function handleChangeComment(event: ChangeEvent<HTMLTextAreaElement>) {
    setNewComment(event.target.value);
  }

  async function handleSubmitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!movieId || newComment.trim() === '') return;

    try {
      const savedComment = await postMovieComment(movieId, newComment);
      setComments([savedComment, ...comments]);
      setNewComment('');
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    if (!user || !movieId) return;

    async function loadComments(currentMovieId: string) {
      try {
        const movieComments = await getMovieComments(currentMovieId);
        setComments(movieComments);
      } catch {
        setComments([]);
      }
    }
    loadComments(movieId);
  }, [user, movieId]);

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
    <div className="flex flex-1 flex-col">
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

      <section>
        <h2>Comments ({comments.length})</h2>

        <form onSubmit={handleSubmitComment}>
          <textarea value={newComment} onChange={handleChangeComment} maxLength={1000} />
          <button type="submit" disabled={newComment.trim() === ''}>
            Post
          </button>
        </form>

        <ul>
          {comments.map(function renderComment(comment) {
            const pictureUrl = toProfilePictureUrl(comment.authorProfilePicture);
            return (
              <li key={comment.id}>
                {pictureUrl && <img src={pictureUrl} alt="" width={32} height={32} />}
                <strong>{comment.author ?? 'deleted user'}</strong>
                <span> · {new Date(comment.date).toLocaleString()}</span>
                <p>{comment.content}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
