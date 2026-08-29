import { useContext } from 'react';
import { PlayIcon, StarIcon } from '../components/Icons';
import { ButtonWithIconPrimary } from '../components/layouts/Buttons';
import { MoviesContext } from '../context/MoviesContextProvider';
import { controlBorderRadius, glassShape } from '../ui.constants';

export function Home() {
  const { popularMovie } = useContext(MoviesContext);
  return (
    <>
      {popularMovie ? (
        <>
          <div className="fixed inset-0 h-150">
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
                <div className="flex items-center gap-2">
                  <StarIcon className="text-yellowRating size-4" />
                  <span className="text-yellowRating">{popularMovie.rating?.toFixed(1)}</span>
                </div>
                {popularMovie.productionYear ? (
                  <MovieTag title={`${popularMovie.productionYear}`} />
                ) : null}
                {popularMovie.categories ? <MovieTag title={popularMovie.categories[0]} /> : null}
                {popularMovie.time ? <MovieTag title={formatMovieTime(popularMovie.time)} /> : null}
              </div>
              <p className="text-grayText max-h-16 overflow-auto md:max-h-none lg:w-200">
                {popularMovie.description}
              </p>
              <ButtonWithIconPrimary
                icon={<PlayIcon className="text-blackDark" />}
                title="Watch now"
                className="w-45 flex-row-reverse"
              />
            </div>
          </div>
        </>
      ) : null}
    </>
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
