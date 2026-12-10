import { LinkPrimary } from '@/components/layouts/Links';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import AutoScroll from 'embla-carousel-auto-scroll';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import { Movie } from '../../../common/types/Movie.types';
import { landingMinCardsPerRow } from '../constants';
import { MoviesContext } from '../context/MoviesContextProvider';
import { controlBorderRadius } from '../ui.constants';

export default function LandinPage() {
  const { newReleasesMovies } = useContext(MoviesContext);
  const { t } = useTranslation();
  const movies: Movie[] = (newReleasesMovies ?? []).filter(
    (movie) => movie.thumbUrl || movie.backdropImageUrl,
  );
  const rows: Movie[][] = [movies, [...movies].reverse()];

  return (
    <section className="relative flex w-full flex-1 flex-col overflow-hidden">
      {movies.length ? (
        <div className="ml-2 flex flex-1 flex-col overflow-hidden">
          <div className="flex flex-1 -rotate-5 flex-col justify-center gap-4">
            {rows.map((rowMovies, index) => (
              <MoviesRow
                key={index}
                movies={rowMovies}
                direction={index % 2 ? 'backward' : 'forward'}
              />
            ))}
          </div>
        </div>
      ) : null}
      <div className="from-blackDark via-blackDark/70 absolute inset-0 z-10 flex flex-col justify-center gap-6 bg-linear-to-r from-30% via-50% to-transparent to-80% pl-4 md:pl-8">
        <h1 className="font-bricolageGrotesque text-5xl font-medium md:w-155 md:text-[6rem] md:leading-25 md:tracking-[-.2rem]">
          {t('landingTitle')}
        </h1>
        <p className="text-grayText md:w-155 md:text-[1.1rem]">{t('landingDescription')}</p>
        <LinkPrimary to="/Register" title={t('getStartedFree')} className="mt-13 w-60" />
      </div>
    </section>
  );
}

function MoviesRow({ movies, direction }: { movies: Movie[]; direction: 'forward' | 'backward' }) {
  const loopedMovies: Movie[] = Array.from(
    { length: Math.ceil(landingMinCardsPerRow / movies.length) },
    () => movies,
  ).flat();
  return (
    <Carousel
      opts={{ loop: true, watchDrag: false }}
      plugins={[AutoScroll({ speed: 1, direction })]}
    >
      <CarouselContent>
        {loopedMovies.map((movie, index) => (
          <CarouselItem key={`${movie.imdbCode}-${index}`} className="basis-40 md:basis-48">
            <img
              src={movie.thumbUrl || movie.backdropImageUrl}
              alt={movie.name}
              className={twMerge(
                'w-full object-cover transition duration-300',
                controlBorderRadius,
              )}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  );
}
