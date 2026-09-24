import { getAllMovies } from '@/Api';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { useContext, useEffect, useRef, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { Movie } from '../../../common/types/Movie.types';
import { ClockIcon, PlayIcon, StarIcon } from '../components/Icons';
import { ButtonWithIconPrimary } from '../components/layouts/Buttons';
import { MoviesContext } from '../context/MoviesContextProvider';
import { controlBorderRadius, glassShape } from '../ui.constants';

const MOVIES_PER_PAGE = 10;

export function Home() {
  return (
    <>
      <HeroSection />
      <NewReleasesMoviesSection />
      <AllMovies />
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
      <Carousel
        opts={{ watchDrag: false, loop: true, align: 'start' }}
        className="mt-145 md:mt-150"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bricolageGrotesque text-2xl">New releases movies</h2>
          <div className="flex items-center gap-2">
            <CarouselPrevious className="bg-blackLight border-grayBorder focus-visible:border-grayBorder static size-9 border shadow-none focus-visible:ring-0" />
            <CarouselNext className="bg-blackLight border-grayBorder focus-visible:border-grayBorder static size-9 border shadow-none focus-visible:ring-0" />
          </div>
        </div>
        <CarouselContent className="mt-6 items-start">
          {newReleasesMovies.map((movie) => (
            <CarouselItem key={movie.imdbCode} className="basis-1/2 sm:basis-1/3 lg:basis-1/4">
              <MovieCard movie={movie} className="h-87 hover:scale-105" />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    );
}

function AllMovies() {
  const { newReleasesMovies } = useContext(MoviesContext);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [allMovies, setAllMovies] = useState<Movie[] | null>(null);
  const [isLoadingMovies, setIsLoadingMovies] = useState<boolean>(false);
  const [hasMoreMovies, setHasMoreMovies] = useState(true);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const filteredAllMovies: Movie[] | null = allMovies
    ? newReleasesMovies
      ? allMovies.filter((movie) => {
          return !newReleasesMovies.some(
            (newReleaseMovie) => newReleaseMovie.imdbCode === movie.imdbCode,
          );
        })
      : allMovies
    : null;
  useEffect(() => {
    setIsLoadingMovies(true);
    getAllMovies({ pageNumber })
      .then((movies) => {
        if (movies.length < MOVIES_PER_PAGE) setHasMoreMovies(false);

        setAllMovies((currentMovies) => {
          const loadedMovies: Movie[] = currentMovies ?? [];
          const loadedImdbCodes = new Set(loadedMovies.map((movie) => movie.imdbCode));
          return [
            ...loadedMovies,
            ...movies.filter((movie) => !loadedImdbCodes.has(movie.imdbCode)),
          ];
        });
      })
      .catch((error) => {
        console.error(error);
        return null;
      })
      .finally(() => setIsLoadingMovies(false));
  }, [pageNumber]);
  useEffect(() => {
    if (!filteredAllMovies || !hasMoreMovies) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isLoadingMovies) {
        setPageNumber((currentPage) => currentPage + 1);
      }
    });

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [filteredAllMovies, isLoadingMovies, hasMoreMovies]);
  if (filteredAllMovies)
    return (
      <div className="mt-13">
        <div className="flex items-center justify-between">
          <h2 className="font-bricolageGrotesque text-2xl">All movies</h2>
          <div>Filter</div>
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          {filteredAllMovies.map((movie) => (
            <div key={movie.imdbCode} className="relative h-64 w-[24.1%]">
              <MovieCard
                movie={movie}
                className="absolute inset-0 hover:z-10 hover:h-87 hover:scale-105"
              />
            </div>
          ))}
        </div>
        <div ref={loadMoreRef} />
        {isLoadingMovies ? <SkeletonLoading /> : null}
      </div>
    );
}

function MovieCard({ movie, className }: { movie: Movie; className?: string }) {
  return (
    <button
      type="button"
      className={twMerge(
        'hover:bg-blackLight border-grayBorder group flex w-full flex-col overflow-hidden transition hover:rounded-xl hover:border',
        className,
      )}
    >
      <div className="relative flex h-45 items-center justify-center">
        <img
          src={movie.backdropImageUrl ?? movie.thumbUrl}
          alt="movie"
          className={`bg-blackLight size-full object-cover ${controlBorderRadius} border-grayBorder border group-hover:rounded-none group-hover:border-none`}
        />
        <div className="bg-whitePrimary absolute hidden size-10 items-center justify-center rounded-full group-hover:flex">
          <PlayIcon className="text-blackDark absolute size-5" />
        </div>
      </div>
      <div className="hidden flex-col gap-4 px-4 pt-4 text-xs group-hover:flex">
        <div className="flex items-center gap-2">
          <span className="text-sm capitalize">{movie.name}</span>
          {movie.rating !== undefined ? (
            <div className="flex items-center gap-1">
              <StarIcon className="text-yellowRating size-3" />
              <span className="text-yellowRating">{movie.rating.toFixed(1)}</span>
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {movie.productionYear ? (
            <>
              <span className="font-geistMono">{movie.productionYear}</span>
              <div className="bg-grayText size-0.5 rounded-full" />
            </>
          ) : null}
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
      <div className="mt-4 flex flex-col gap-4 text-xs group-hover:hidden">
        <span className="text-left text-sm capitalize">{movie.name}</span>
        <div className="flex items-center gap-2">
          {movie.productionYear ? (
            <span className="font-geistMono text-grayText">{movie.productionYear}</span>
          ) : null}
          {movie.rating !== undefined ? (
            <>
              <div className="bg-grayText size-0.5 rounded-full" />
              <div className="flex items-center gap-1">
                <StarIcon className="text-yellowRating size-3" />
                <span className="text-yellowRating">{movie.rating.toFixed(1)}</span>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </button>
  );
}

function SkeletonLoading() {
  const cards = Array.from({ length: 4 });
  return (
    <div className="mt-4 flex items-center gap-4">
      {cards.map((_, index) => (
        <div
          key={index}
          className={`h-45 w-[24.1%] animate-pulse bg-gray-600 ${controlBorderRadius}`}
        />
      ))}
    </div>
  );
}

function MovieTag({ title }: { title: string }) {
  return <div className={`${glassShape} ${controlBorderRadius} px-2 py-1.5 text-xs`}>{title}</div>;
}

function formatMovieTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes}m`;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}
