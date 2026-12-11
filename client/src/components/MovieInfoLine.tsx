import { useTranslation } from 'react-i18next';
import { controlBorderRadius, glassShape } from '../ui.constants';
import { StarIcon } from './Icons';
import type { Movie } from '../../../common/types/Movie.types';

export function MovieInfoLine({ movie }: { movie: Movie }) {
  const { t } = useTranslation();
  return (
    <div className="font-geistMono flex flex-wrap items-center gap-3 font-light md:gap-5">
      {movie.rating !== undefined ? (
        <div className="flex items-center gap-2">
          <StarIcon className="text-yellowRating size-4" />
          <span className="text-yellowRating">{movie.rating.toFixed(1)}</span>
        </div>
      ) : null}
      {movie.productionYear ? <MovieTag title={`${movie.productionYear}`} /> : null}
      {movie.categories ? (
        <MovieTag
          title={t(`categories.${movie.categories[0]}`, { defaultValue: movie.categories[0] })}
        />
      ) : null}
      {movie.time ? <MovieTag title={formatMovieTime(movie.time)} /> : null}
    </div>
  );
}

export function MovieTag({ title }: { title: string }) {
  return <div className={`${glassShape} ${controlBorderRadius} px-2 py-1.5 text-xs`}>{title}</div>;
}

export function formatMovieTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes}m`;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}
