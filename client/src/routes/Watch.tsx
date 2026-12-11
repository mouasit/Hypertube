import { getMovieComments, postMovieComment } from '@/api/comments';
import { getMovie, getSubtitleLanguages } from '@/api/movies';
import { AuthContext } from '@/context/AuthContextProvider';
import { SearchContext } from '@/context/SearchContextProvider';
import { constants } from 'media-chrome';
import {
  MediaControlBar,
  MediaController,
  MediaFullscreenButton,
  MediaLoadingIndicator,
  MediaMuteButton,
  MediaPlayButton,
  MediaPosterImage,
  MediaTimeDisplay,
  MediaTimeRange,
  MediaVolumeRange,
} from 'media-chrome/react';
import { MediaCaptionsMenu, MediaCaptionsMenuButton } from 'media-chrome/react/menu';
import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router-dom';
import { LanguageCodeSchema } from '../../../common/schema/Languages.schema';
import { toProfilePictureUrl } from '../api/auth';
import { CastCarousel } from '../components/CastCarousel';
import {
  PlayerEnterFullscreenIcon,
  PlayerExitFullscreenIcon,
  PlayerPauseIcon,
  PlayerPlayIcon,
  PlayerSubtitlesIcon,
  PlayerVolumeHighIcon,
  PlayerVolumeLowIcon,
  PlayerVolumeOffIcon,
  PlayIcon,
} from '../components/Icons';
import { ButtonWithIconPrimary } from '../components/layouts/Buttons';
import { LinkBack } from '../components/layouts/Links';
import { MovieInfoLine } from '../components/MovieInfoLine';
import { serverUrl, subtitleLabels } from '../constants';
import { controlBorderRadius } from '../ui.constants';
import NotFound from './NotFound';
import type { LanguageCode } from '../../../common/types/Languages.types';
import type { Movie } from '../../../common/types/Movie.types';
import type { MovieComment } from '@/api/comments';
import type { ChangeEvent, FormEvent, MouseEvent } from 'react';

export default function Watch() {
  const { user, setUser } = useContext(AuthContext);
  const { setSearchValue } = useContext(SearchContext);
  const { movieId } = useParams();
  const { t, i18n } = useTranslation();
  const [subtitleLanguages, setSubtitleLanguages] = useState<LanguageCode[]>([]);
  const [hasError, setHasError] = useState<boolean>(false);
  const [comments, setComments] = useState<MovieComment[]>([]);
  const [newComment, setNewComment] = useState<string>('');
  const [isPaused, setIsPaused] = useState<boolean>(true);
  const [movie, setMovie] = useState<Movie | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const { data: selectedLanguage = 'en' } = LanguageCodeSchema.safeParse(i18n.resolvedLanguage);
  const isLoggedIn: boolean = Boolean(user);
  const loadedMovieId: string | undefined = movie?.imdbCode;
  const posterUrl: string | undefined = movie?.backdropImageUrl || movie?.thumbUrl;

  function handleClickBackCloseSearch() {
    setSearchValue('');
  }

  function handleMouseUpFocusVideo() {
    videoRef.current?.focus();
  }

  function handleDoubleClickToggleFullscreen(event: MouseEvent<HTMLElement>) {
    if (event.target instanceof Element && event.target.closest('button')) return;
    const eventName: string = document.fullscreenElement
      ? constants.MediaUIEvents.MEDIA_EXIT_FULLSCREEN_REQUEST
      : constants.MediaUIEvents.MEDIA_ENTER_FULLSCREEN_REQUEST;
    videoRef.current?.dispatchEvent(new CustomEvent(eventName, { bubbles: true, composed: true }));
  }

  function handleErrorShowMessage() {
    setHasError(true);
  }

  function handleClickPlayMovie() {
    videoRef.current?.dispatchEvent(
      new CustomEvent(constants.MediaUIEvents.MEDIA_PLAY_REQUEST, {
        bubbles: true,
        composed: true,
      }),
    );
  }

  function handleClickOverlayPlayMovie(event: MouseEvent<HTMLElement>) {
    if (event.target instanceof Element && event.target.closest('button')) return;
    handleClickPlayMovie();
  }

  function handlePauseShowMovieInfo() {
    setIsPaused(true);
  }

  function handlePlayStartMovie() {
    setIsPaused(false);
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
    if (!isLoggedIn || !movieId) return;
    let isCurrentMovie: boolean = true;
    setMovie(null);
    getMovie(movieId)
      .then((fetchedMovie) => {
        if (isCurrentMovie) setMovie(fetchedMovie);
      })
      .catch((error) => {
        console.error(error);
        if (isCurrentMovie) setHasError(true);
      });
    return () => {
      isCurrentMovie = false;
    };
  }, [isLoggedIn, movieId]);

  useEffect(() => {
    if (!isLoggedIn || !loadedMovieId) return;

    async function loadComments(currentMovieId: string) {
      try {
        const movieComments = await getMovieComments(currentMovieId);
        setComments(movieComments);
      } catch {
        setComments([]);
      }
    }
    loadComments(loadedMovieId);
  }, [isLoggedIn, loadedMovieId]);

  useEffect(() => {
    if (!isLoggedIn || !loadedMovieId) return;
    getSubtitleLanguages({ movieId: loadedMovieId, languages: ['en', selectedLanguage] })
      .then((languages) => setSubtitleLanguages(languages))
      .catch(() => setSubtitleLanguages([]));
  }, [isLoggedIn, loadedMovieId, selectedLanguage]);

  useEffect(() => {
    function handleKeyDownControlVideo(event: KeyboardEvent) {
      const isSpace: boolean = event.key === ' ';
      const isF: boolean = event.key.toLowerCase() === 'f';
      if (!isSpace && !isF) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target: EventTarget | null = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      )
        return;
      event.preventDefault();
      if (event.repeat || !videoRef.current) return;
      let eventName: string;
      if (isSpace)
        eventName = videoRef.current.paused
          ? constants.MediaUIEvents.MEDIA_PLAY_REQUEST
          : constants.MediaUIEvents.MEDIA_PAUSE_REQUEST;
      else
        eventName = document.fullscreenElement
          ? constants.MediaUIEvents.MEDIA_EXIT_FULLSCREEN_REQUEST
          : constants.MediaUIEvents.MEDIA_ENTER_FULLSCREEN_REQUEST;
      videoRef.current.dispatchEvent(new CustomEvent(eventName, { bubbles: true, composed: true }));
    }
    window.addEventListener('keydown', handleKeyDownControlVideo);
    return () => window.removeEventListener('keydown', handleKeyDownControlVideo);
  }, []);

  if (!movieId) return <Navigate to="/" replace />;

  if (hasError) return <NotFound message={t('movieUnavailable')} />;

  if (!movie)
    return (
      <div className="flex flex-1 items-center justify-center">
        <span
          role="status"
          aria-label={t('loading')}
          className="border-whiteText/20 border-t-whiteText size-10 animate-spin rounded-full border-3"
        />
      </div>
    );

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex w-full flex-col gap-4 py-6">
        <LinkBack
          to="/"
          title={t('watchOtherMovies')}
          onClick={handleClickBackCloseSearch}
          className="self-start"
        />
        <MediaController
          hotkeys="nospace nof"
          className={`aspect-[4/3] w-full overflow-hidden border border-white/20 bg-black sm:aspect-video ${controlBorderRadius} [&:fullscreen]:rounded-none [&:fullscreen]:border-0`}
        >
          <video
            key={movieId}
            ref={videoRef}
            slot="media"
            src={`${serverUrl}/stream/${movieId}`}
            preload="none"
            crossOrigin="use-credentials"
            className="h-full w-full object-cover [:fullscreen_&]:object-contain"
            onPlay={handlePlayStartMovie}
            onPause={handlePauseShowMovieInfo}
            onError={handleErrorShowMessage}
            onDoubleClick={handleDoubleClickToggleFullscreen}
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
          {posterUrl ? (
            <MediaPosterImage
              slot="poster"
              src={posterUrl}
              className="[--media-object-fit:cover] [:fullscreen_&]:[--media-object-fit:contain]"
            />
          ) : null}
          <MediaLoadingIndicator slot="centered-chrome" noAutohide />
          {isPaused ? (
            <div
              ref={overlayRef}
              onClick={handleClickOverlayPlayMovie}
              onDoubleClick={handleDoubleClickToggleFullscreen}
              className="from-blackDark via-blackDark/70 absolute inset-0 flex flex-col justify-end bg-linear-to-t to-transparent p-4 select-none md:p-8"
            >
              <div className="flex flex-col gap-3 text-sm md:gap-5">
                <h1 className="font-bricolageGrotesque text-2xl md:text-4xl">{movie.name}</h1>
                <MovieInfoLine movie={movie} />
                {movie.description ? (
                  <p className="text-grayText line-clamp-2 text-left md:line-clamp-3 lg:w-200">
                    {movie.description}
                  </p>
                ) : null}
                <div className="flex items-end justify-between gap-4 md:gap-6">
                  <ButtonWithIconPrimary
                    title={t('play')}
                    icon={<PlayIcon className="text-blackDark size-4 md:size-6" />}
                    className="h-9 w-24 shrink-0 flex-row-reverse gap-2 text-sm md:h-13 md:w-45 md:gap-3 md:text-base"
                    onClick={handleClickPlayMovie}
                  />
                  {movie.cast ? (
                    <CastCarousel
                      cast={movie.cast}
                      tooltipContainer={overlayRef}
                      className="w-fit max-w-36 min-w-0 shrink-0 md:max-w-65 lg:max-w-82"
                    />
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
          <MediaCaptionsMenu hidden className="absolute right-3 bottom-14 z-10" />
          <div
            className={`flex w-full flex-col bg-linear-to-t from-black/80 via-black/40 to-transparent px-2 pt-12 pb-2 ${isPaused ? 'hidden' : ''}`}
            onMouseUp={handleMouseUpFocusVideo}
          >
            <MediaControlBar className="w-full px-1">
              <MediaTimeRange className="w-full" />
            </MediaControlBar>
            <MediaControlBar className="w-full">
              <MediaPlayButton>
                <span slot="play" className="flex">
                  <PlayerPlayIcon />
                </span>
                <span slot="pause" className="flex">
                  <PlayerPauseIcon />
                </span>
              </MediaPlayButton>
              <div className="mr-1 ml-0.5 flex items-center rounded-lg transition-colors hover:bg-white/12 sm:mr-3 sm:pr-3 sm:pl-3">
                <MediaMuteButton>
                  <span slot="off" className="flex">
                    <PlayerVolumeOffIcon />
                  </span>
                  <span slot="low" className="flex">
                    <PlayerVolumeLowIcon />
                  </span>
                  <span slot="medium" className="flex">
                    <PlayerVolumeLowIcon />
                  </span>
                  <span slot="high" className="flex">
                    <PlayerVolumeHighIcon />
                  </span>
                </MediaMuteButton>
                <MediaVolumeRange className="hidden sm:inline-flex" />
              </div>
              <MediaTimeDisplay showDuration />
              <div className="grow" />
              <MediaCaptionsMenuButton disabled={subtitleLanguages.length === 0}>
                <span slot="on" className="flex">
                  <PlayerSubtitlesIcon />
                </span>
                <span slot="off" className="flex">
                  <PlayerSubtitlesIcon className="opacity-50" />
                </span>
              </MediaCaptionsMenuButton>
              <MediaFullscreenButton>
                <span slot="enter" className="flex">
                  <PlayerEnterFullscreenIcon />
                </span>
                <span slot="exit" className="flex">
                  <PlayerExitFullscreenIcon />
                </span>
              </MediaFullscreenButton>
            </MediaControlBar>
          </div>
        </MediaController>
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
