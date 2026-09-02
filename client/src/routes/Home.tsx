import { useContext } from 'react';
import { Movie } from '../../../common/types/Movie.types';
import { ChevDownIcon, ClockIcon, PlayIcon, StarIcon } from '../components/Icons';
import { ButtonNav, ButtonWithIconPrimary } from '../components/layouts/Buttons';
import { MoviesContext } from '../context/MoviesContextProvider';
import { controlBorderRadius, glassShape } from '../ui.constants';

export function Home() {
  return (
    <>
      <HeroSection />
      <NewReleasesMoviesSection />
    </>
  );
}

function HeroSection() {
  const { popularMovie } = useContext(MoviesContext);
  if (popularMovie)
    return (
      <div className="absolute inset-0 h-150">
        <img
          src={popularMovie.backdropImageUrl}
          alt="movie"
          className="h-full w-full object-cover"
        />
        <div className="from-blackDark absolute inset-x-0 top-0 h-32 bg-linear-to-b to-transparent" />
        <div className="from-blackDark via-blackDark/80 absolute inset-x-0 bottom-0 h-96 bg-linear-to-t to-transparent" />
        <div className="absolute bottom-10 left-0 flex flex-col gap-6 px-12 text-sm">
          <h1 className="font-bricolageGrotesque text-4xl md:text-5xl">{popularMovie.name}</h1>
          <div className="font-geistMono flex items-center gap-5 font-light">
            {popularMovie.rating !== undefined ? (
              <div className="flex items-center gap-2">
                <StarIcon className="text-yellowRating size-4" />
                <span className="text-yellowRating">{popularMovie.rating.toFixed(1)}</span>
              </div>
            ) : null}
            {popularMovie.productionYear ? (
              <MovieTag title={`${popularMovie.productionYear}`} />
            ) : null}
            {popularMovie.categories ? <MovieTag title={popularMovie.categories[0]} /> : null}
            {popularMovie.time ? <MovieTag title={formatMovieTime(popularMovie.time)} /> : null}
          </div>
          <p className="text-grayText max-h-16 overflow-auto text-left md:max-h-none lg:w-200">
            {popularMovie.description}
          </p>
          <ButtonWithIconPrimary
            icon={<PlayIcon className="text-blackDark" />}
            title="Watch now"
            className="w-45 flex-row-reverse"
          />
        </div>
      </div>
    );
}

function NewReleasesMoviesSection() {
  const { newReleasesMovies } = useContext(MoviesContext);
  if (newReleasesMovies)
    return (
      <div className="mt-128 md:mt-155">
        <div className="flex items-center justify-between">
          <h2 className="font-bricolageGrotesque text-2xl">New releases movies</h2>
          <div className="flex items-center gap-2">
            <ButtonNav
              icon={<ChevDownIcon className="size-5 rotate-90" />}
              className="bg-blackLight size-9"
            />
            <ButtonNav
              icon={<ChevDownIcon className="size-5 -rotate-90" />}
              className="bg-blackLight size-9"
            />
          </div>
        </div>
        <div className="mt-6 flex items-start gap-5">
          {newReleasesMovies.map((movie) => (
            <MovieCard key={movie.imdbCode} movie={movie} />
          ))}
        </div>
      </div>
    );
}

function MovieCard({ movie }: { movie: Movie }) {
  return (
    <button
      type="button"
      className={`border-grayBorder bg-blackLight group flex w-85 shrink-0 flex-col border transition hover:h-87 hover:scale-105 ${controlBorderRadius} overflow-hidden`}
    >
      <div className="relative flex h-45 items-center justify-center">
        <img
          src={movie.backdropImageUrl ?? movie.thumbUrl}
          alt="movie"
          className="size-full object-cover"
        />
        <div className="bg-whitePrimary absolute hidden size-10 items-center justify-center rounded-full group-hover:flex">
          <PlayIcon className="text-blackDark absolute size-5" />
        </div>
      </div>
      <div className="hidden flex-col gap-4 px-4 pt-4 text-xs group-hover:flex">
        <div className="flex items-center gap-2">
          <span className="text-sm capitalize">{movie.name}</span>
          {movie.rating !== undefined ? (
            <div className="flex items-center gap-2">
              <StarIcon className="text-yellowRating size-2" />
              <span className="text-yellowRating">{movie.rating.toFixed(1)}</span>
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-geistMono">{movie.productionYear}</span>
          <div className="bg-grayText size-0.5 rounded-full" />
          {movie.categories ? (
            <span className="text-grayText uppercase">{movie.categories[0]}</span>
          ) : null}
          {movie.time ? (
            <>
              <div className="bg-grayText size-0.5 rounded-full" />
              <div className="flex items-center gap-2">
                <ClockIcon className="text-grayText size-3" />
                {formatMovieTime(movie.time)}
              </div>
            </>
          ) : null}
        </div>
        {movie.description ? (
          <p className="text-grayText h-16 overflow-hidden text-left">{movie.description}</p>
        ) : null}
      </div>
    </button>
  );
}

function MovieTag({ title }: { title: string }) {
  return <div className={`${glassShape} ${controlBorderRadius} px-2 py-1.5 text-xs`}>{title}</div>;
}

function formatMovieTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}
