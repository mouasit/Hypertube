import { useContext } from 'react';
import { PlayIcon, StarIcon } from '../components/Icons';
import { ButtonWithIconPrimary } from '../components/layouts/Buttons';
import { MoviesContext } from '../context/MoviesContextProvider';
import { controlBorderRadius } from '../ui.constants';

function formatMovieTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

export function Home() {
  const { popularMovie } = useContext(MoviesContext);

  return (
    <div>
      {popularMovie ? (
        <>
          <div className="fixed inset-0 mt-21 h-140 w-full">
            <img
              src={popularMovie?.backdropImageUrl}
              alt="movie"
              className="h-full w-full object-cover opacity-70"
            />
            <div className="from-blackDark absolute inset-x-0 top-0 h-32 bg-linear-to-b to-transparent" />
            <div className="from-blackDark via-blackDark/70 absolute inset-x-0 bottom-0 h-80 bg-linear-to-t to-transparent" />
          </div>
          <div className="relative z-10 flex h-140 flex-col justify-end gap-6">
            <h1 className="font-bricolageGrotesque text-5xl capitalize">{popularMovie.name}</h1>
            <div className="font-geistMono flex items-center gap-5">
              <div className="text-yellowRating flex items-center gap-1.5">
                <StarIcon className="text-yellowRating size-4" />
                <span className="text-sm">{popularMovie.rating}</span>
              </div>
              <div
                className={`border border-white/20 bg-white/10 px-3 py-1.5 text-center text-xs shadow-2xl backdrop-blur-lg ${controlBorderRadius}`}
              >
                {popularMovie.productionYear}
              </div>
              <div
                className={`border border-white/20 bg-white/10 px-3 py-1.5 text-center text-xs shadow-2xl backdrop-blur-lg ${controlBorderRadius}`}
              >
                {popularMovie.categories?.join(' - ')}
              </div>
              <div
                className={`border border-white/20 bg-white/10 px-3 py-1.5 text-center text-xs shadow-2xl backdrop-blur-lg ${controlBorderRadius}`}
              >
                {popularMovie.time !== undefined ? formatMovieTime(popularMovie.time) : null}
              </div>
            </div>
            <p className="text-grayText w-200 text-sm">{popularMovie.description}</p>
            <ButtonWithIconPrimary
              icon={<PlayIcon className="text-blackText" />}
              title="Watch now"
              className="w-50 flex-row-reverse"
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
