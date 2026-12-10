import { getAllMovies } from '@/api/movies';
import Footer from '@/components/Footer';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { SearchContext } from '@/context/SearchContextProvider';
import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import { CriterionSortSchema } from '../../../common/schema/Criteria.schema';
import {
  CriteriaParamsToDb,
  Criterion,
  CriterionId,
  CriterionSort,
} from '../../../common/types/Criteria.types';
import { Movie } from '../../../common/types/Movie.types';
import {
  ChevDownIcon,
  ClockIcon,
  PlayIcon,
  SearchIcon,
  StarIcon,
  WatchedIcon,
} from '../components/Icons';
import { LinkWithIconPrimary } from '../components/layouts/Links';
import {
  maxRating,
  movieCategories,
  moviesPerPage,
  oldestMovieYear,
  searchDebounceDelayMs,
} from '../constants';
import { AuthContext } from '../context/AuthContextProvider';
import { MoviesContext } from '../context/MoviesContextProvider';
import { appMaxWidth, controlBorderRadius, glassShape } from '../ui.constants';
import LandinPage from './LandinPage';

export function Home() {
  const { user } = useContext(AuthContext);
  const { newReleasesMovies } = useContext(MoviesContext);
  const { searchValue } = useContext(SearchContext);
  const { t } = useTranslation();

  if (!user) return <LandinPage />;

  return (
    <>
      <HeroSection />
      <NewReleasesMoviesSection />
      {newReleasesMovies ? (
        <AllMovies sectionTitle={t('allMovies')} newReleasesMovies={newReleasesMovies} />
      ) : null}
      {searchValue.length ? <SearchResultsView searchValue={searchValue} /> : null}
    </>
  );
}

function HeroSection() {
  const { popularMovie } = useContext(MoviesContext);
  const { t } = useTranslation();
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
        <div
          className={`absolute inset-x-0 bottom-10 mx-auto flex w-full flex-col gap-6 px-12 text-sm ${appMaxWidth}`}
        >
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
            {popularMovie.categories ? (
              <MovieTag
                title={t(`categories.${popularMovie.categories[0]}`, {
                  defaultValue: popularMovie.categories[0],
                })}
              />
            ) : null}
            {popularMovie.time ? <MovieTag title={formatMovieTime(popularMovie.time)} /> : null}
          </div>
          <p className="text-grayText max-h-16 overflow-auto text-left md:max-h-none lg:w-200">
            {popularMovie.description}
          </p>
          <LinkWithIconPrimary
            to={`/Watch/${popularMovie.imdbCode}`}
            icon={<PlayIcon className="text-blackDark" />}
            title={t('watchNow')}
            className="w-45 flex-row-reverse"
          />
        </div>
      </div>
    );
}

function NewReleasesMoviesSection() {
  const { newReleasesMovies } = useContext(MoviesContext);
  const { t } = useTranslation();
  if (newReleasesMovies)
    return (
      <Carousel
        opts={{
          watchDrag: true,
          loop: true,
          align: 'start',
          breakpoints: { '(min-width: 1024px)': { watchDrag: false } },
        }}
        className="mt-145 md:mt-150"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-bricolageGrotesque text-2xl">{t('newReleasesMovies')}</h2>
          <div className="flex items-center gap-2">
            <CarouselPrevious className="bg-blackLight border-grayBorder focus-visible:border-grayBorder static size-9 border shadow-none focus-visible:ring-0" />
            <CarouselNext className="bg-blackLight border-grayBorder focus-visible:border-grayBorder static size-9 border shadow-none focus-visible:ring-0" />
          </div>
        </div>
        <CarouselContent className="mt-6 -ml-5 items-start">
          {newReleasesMovies.map((movie) => (
            <CarouselItem
              key={movie.imdbCode}
              className="basis-1/2 pl-5 sm:basis-1/3 lg:basis-1/4 xl:basis-1/5 2xl:basis-1/6"
            >
              <MovieCard movie={movie} className="h-87 hover:scale-105" />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    );
}
export function SearchResultsView({ searchValue }: { searchValue: string }) {
  const [debouncedSearchValue, setDebouncedSearchValue] = useState<string>('');

  useEffect(() => {
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
    };
  }, []);
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearchValue(searchValue), searchDebounceDelayMs);
    return () => clearTimeout(timeout);
  }, [searchValue]);
  return (
    <div
      data-scroll-container
      className="bg-blackDark fixed inset-0 z-10 flex flex-col overflow-auto px-4 pt-21 md:px-6"
    >
      <div className={`mx-auto flex w-full flex-1 flex-col ${appMaxWidth}`}>
        {debouncedSearchValue ? (
          <AllMovies searchValue={debouncedSearchValue} />
        ) : (
          <SkeletonLoadingWithCriteria />
        )}
      </div>
      <Footer />
    </div>
  );
}

function AllMovies({
  sectionTitle,
  newReleasesMovies,
  searchValue,
}: {
  sectionTitle?: string;
  newReleasesMovies?: Movie[];
  searchValue?: string;
}) {
  const { t } = useTranslation();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [allMovies, setAllMovies] = useState<Movie[] | null>(null);
  const [isLoadingMovies, setIsLoadingMovies] = useState<boolean>(false);
  const [criteria, setCriteria] = useState<Criterion[]>(() =>
    getDefaultCriteria({ defaultSort: searchValue ? 'titleAZ' : 'recentlyAdded' }),
  );
  const [hasMoreMovies, setHasMoreMovies] = useState(true);
  const [pageNumber, setPageNumber] = useState<number>(1);

  const selectedCriteria: CriteriaParamsToDb = {
    sort: getSelectedSortOptionValue({ criteria }),
    category: getSelectedFilterOptionValue({ criteria, criterionId: 'genre' }),
    year: getSelectedFilterOptionValue({ criteria, criterionId: 'year' }),
    rating: getSelectedFilterOptionValue({ criteria, criterionId: 'rating' }),
    ...(searchValue && {
      searchedMovieName: searchValue,
    }),
  };

  const showNoMovieFoundMessage: boolean = Boolean(searchValue && !isLoadingMovies);

  const moviesNotInNewReleasesMovies: Movie[] | null = allMovies
    ? newReleasesMovies
      ? allMovies.filter(
          (movie) =>
            !newReleasesMovies.some(
              (newReleaseMovie) => newReleaseMovie.imdbCode === movie.imdbCode,
            ),
        )
      : allMovies
    : [];

  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingMovies(true);
    getAllMovies({ pageNumber, criteria: selectedCriteria, signal: controller.signal })
      .then((movies) => {
        if (movies.length < moviesPerPage) setHasMoreMovies(false);
        const moviesOfSelectedYear: Movie[] =
          selectedCriteria.year === 'all'
            ? movies
            : movies.filter((movie) => movie.productionYear === Number(selectedCriteria.year));
        setAllMovies((previousAllMovies) => {
          const currentAllMovies: Movie[] = previousAllMovies || [];
          const currentAllMoviesImdbCodes: string[] = currentAllMovies.map(
            (movie) => movie.imdbCode,
          );
          return [
            ...currentAllMovies,
            ...moviesOfSelectedYear.filter(
              (movie) => !currentAllMoviesImdbCodes.includes(movie.imdbCode),
            ),
          ];
        });
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        console.error(error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingMovies(false);
      });
    return () => {
      controller.abort();
    };
  }, [pageNumber, criteria, searchValue]);
  useEffect(() => {
    if (searchValue?.length) {
      setAllMovies(null);
      setPageNumber(1);
      setHasMoreMovies(true);
    }
  }, [searchValue]);

  useEffect(() => {
    if (!allMovies || !hasMoreMovies) return;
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
  }, [allMovies, isLoadingMovies, hasMoreMovies]);
  if (moviesNotInNewReleasesMovies)
    return (
      <div className={`mt-13 ${showNoMovieFoundMessage ? 'flex flex-1 flex-col' : ''}`}>
        <div className="flex flex-col justify-between gap-3 sm:flex-row md:flex-row md:items-center">
          {sectionTitle ? (
            <h2 className="font-bricolageGrotesque text-2xl">{sectionTitle}</h2>
          ) : null}
          <div
            className={`bg-blackLight ${controlBorderRadius} border-grayBorder flex w-full justify-between gap-2 border p-1 text-xs sm:w-auto`}
          >
            {criteria.map((criterion) => (
              <CriterionItem
                key={criterion.id}
                criterion={criterion}
                criteria={criteria}
                setCriteria={setCriteria}
                setAllMovies={setAllMovies}
                setPageNumber={setPageNumber}
                setHasMoreMovies={setHasMoreMovies}
              />
            ))}
          </div>
        </div>
        <div
          className={`mt-6 flex flex-wrap gap-x-[4%] gap-y-4 sm:gap-x-[2.7%] lg:gap-x-[1.7%] xl:gap-x-[1.3%] 2xl:gap-x-[0.9%] ${showNoMovieFoundMessage ? 'flex-1' : ''}`}
        >
          {moviesNotInNewReleasesMovies.length ? (
            moviesNotInNewReleasesMovies.map((movie) => (
              <div
                key={movie.imdbCode}
                className="relative h-64 w-[48%] sm:w-[31.5%] lg:w-[23.7%] xl:w-[18.9%] 2xl:w-[15.9%]"
              >
                <MovieCard
                  movie={movie}
                  className="absolute inset-0 hover:z-10 hover:h-87 hover:scale-105"
                />
              </div>
            ))
          ) : showNoMovieFoundMessage ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="bg-blackLight border-grayBorder flex size-20 items-center justify-center rounded-full border">
                <SearchIcon className="size-9" />
              </div>
              <div className="mt-4 flex flex-col items-center">
                <span className="font-bricolageGrotesque text-xl">
                  {t('noTitlesMatchYourSearch')}
                </span>
                <span className="text-grayText text-xs">{t('noTitlesMatchYourSearchHint')}</span>
              </div>
            </div>
          ) : null}
        </div>

        <div ref={loadMoreRef} />
        {isLoadingMovies ? <SkeletonLoading /> : null}
      </div>
    );
}

function MovieCard({ movie, className }: { movie: Movie; className?: string }) {
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();

  const isWatched: boolean = user?.watchedMovies.includes(movie.imdbCode) ?? false;
  return (
    <Link
      to={`/Watch/${movie.imdbCode}`}
      className={twMerge(
        'hover:bg-blackLight border-grayBorder group flex w-full flex-col overflow-hidden transition hover:rounded-xl hover:border',
        className,
      )}
    >
      <div className="relative flex h-45 items-center justify-center">
        <img
          src={movie.thumbUrl || movie.backdropImageUrl}
          alt="movie"
          className={`bg-blackLight size-full object-cover ${controlBorderRadius} border-grayBorder border group-hover:rounded-none group-hover:border-none ${isWatched ? 'brightness-[0.78] saturate-[0.55]' : ''}`}
        />
        <div className="bg-whitePrimary absolute hidden size-10 items-center justify-center rounded-full group-hover:flex">
          <PlayIcon className="text-blackDark absolute size-5" />
        </div>
        {isWatched ? (
          <div
            className={twMerge(
              `font-geistMono text-whiteText/90 absolute top-2.5 right-2.5 flex items-center gap-1.5 ${controlBorderRadius} ${glassShape} py-1 pr-2.5 pl-1 text-[9.5px] font-medium tracking-widest uppercase`,
              'bg-white/5 backdrop-blur-sm',
            )}
          >
            <div className="bg-orangePrimary flex size-4.5 items-center justify-center rounded-full">
              <WatchedIcon className="text-blackText size-3" />
            </div>
            {t('watched')}
          </div>
        ) : null}
      </div>
      <div className="hidden flex-col gap-4 px-4 pt-4 text-xs group-hover:flex">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm capitalize">{movie.name}</span>
          {movie.rating !== undefined ? (
            <div className="flex shrink-0 items-center gap-1">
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
            <span className="text-grayText uppercase">
              {t(`categories.${movie.categories[0]}`, { defaultValue: movie.categories[0] })}
            </span>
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
          <p className="text-grayText line-clamp-4 h-16 text-left">{movie.description}</p>
        ) : null}
      </div>
      <div className="mt-4 flex flex-col gap-4 text-xs group-hover:hidden">
        <span className="truncate text-left text-sm capitalize">{movie.name}</span>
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
    </Link>
  );
}

function CriterionItem({
  criterion,
  criteria,
  setCriteria,
  setAllMovies,
  setPageNumber,
  setHasMoreMovies,
}: {
  criterion: Criterion;
  criteria: Criterion[];
  setCriteria: React.Dispatch<React.SetStateAction<Criterion[]>>;
  setAllMovies: React.Dispatch<React.SetStateAction<Movie[] | null>>;
  setPageNumber: React.Dispatch<React.SetStateAction<number>>;
  setHasMoreMovies: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { t } = useTranslation();
  const [showOptions, setShowOptions] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const selectedOptionValue: string | number | undefined = criterion.options.find(
    (option) => option.selected,
  )?.value;

  function getOptionLabel(value: string | number): string {
    if (value === 'all') return t('all');
    if (criterion.id === 'sort') return t(`sortOptions.${value}`);
    if (criterion.id === 'genre') return t(`categories.${value}`);
    return String(value);
  }
  function handleClickCriterionItem() {
    setShowOptions(!showOptions);
  }

  function handleClickCriterionOption(event: React.MouseEvent<HTMLButtonElement>) {
    const selectedOption: string = event.currentTarget.value;
    const currentSelectedOption: string | undefined = criterion.options
      .find((option) => option.selected)
      ?.value.toString();
    if (selectedOption === currentSelectedOption) {
      setShowOptions(false);
      return;
    }
    const updatedCriteriaWithSelectedCurrentOption: Criterion[] = criteria.map(
      (currentCriterion) => {
        if (currentCriterion.id === criterion.id)
          return {
            id: currentCriterion.id,
            options: currentCriterion.options.map((option) => {
              return {
                value: option.value,
                selected: String(option.value) === selectedOption,
              };
            }),
          };
        return currentCriterion;
      },
    );
    setAllMovies(null);
    setPageNumber(1);
    setHasMoreMovies(true);
    setCriteria(updatedCriteriaWithSelectedCurrentOption);
    setShowOptions(false);
  }
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !event.composedPath().includes(dropdownRef.current)) {
        setShowOptions(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        className={`flex items-center p-3 ${controlBorderRadius} hover:bg-[#FFFFFF12] ${showOptions ? 'bg-[#FFFFFF12]' : ''}`}
        onClick={handleClickCriterionItem}
      >
        <div className="flex items-center gap-2">
          <span className="text-grayText first-letter:uppercase">{t(criterion.id)}</span>
          <span className="first-letter:uppercase">
            {selectedOptionValue !== undefined ? getOptionLabel(selectedOptionValue) : null}
          </span>
        </div>
        <ChevDownIcon className={`ml-2 size-4 ${showOptions ? 'rotate-180' : ''}`} />
      </button>
      {showOptions ? (
        <div
          className={`absolute ${criterion.id === 'rating' ? 'right-0' : 'left-0'} z-50 mt-2.5 w-36 ${controlBorderRadius} ${glassShape} flex max-h-85 flex-col overflow-auto p-1`}
        >
          {criterion.options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`flex items-center gap-2 p-3 text-left hover:bg-[#FFFFFF14] ${controlBorderRadius}`}
              value={option.value}
              onClick={handleClickCriterionOption}
            >
              {option.selected ? (
                <div className="bg-orangePrimary border-grayBorder size-1 rounded-full" />
              ) : null}
              <span className="first-letter:uppercase">
                {getOptionLabel(option.value)}
                {criterion.id === 'rating' && option.value !== 'all' ? '+' : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SkeletonLoadingWithCriteria() {
  const { t } = useTranslation();
  const defaultCriteriaLabels: { id: CriterionId; value: string }[] = [
    { id: 'sort', value: t('sortOptions.titleAZ') },
    { id: 'genre', value: t('all') },
    { id: 'year', value: t('all') },
    { id: 'rating', value: t('all') },
  ];
  return (
    <div className="mt-13 flex flex-col">
      <div
        className={`bg-blackLight ${controlBorderRadius} border-grayBorder flex w-full justify-between gap-2 border p-1 text-xs sm:w-fit`}
      >
        {defaultCriteriaLabels.map((criterion) => (
          <button
            key={criterion.id}
            type="button"
            disabled
            className={`flex cursor-default items-center p-3 ${controlBorderRadius}`}
          >
            <div className="flex items-center gap-2">
              <span className="text-grayText first-letter:uppercase">{t(criterion.id)}</span>
              <span className="first-letter:uppercase">{criterion.value}</span>
            </div>
            <ChevDownIcon className="ml-2 size-4" />
          </button>
        ))}
      </div>
      <SkeletonLoading className="mt-10" />
    </div>
  );
}

function SkeletonLoading({ className }: { className?: string }) {
  const cards = Array.from({ length: 6 });
  return (
    <div
      className={twMerge(
        'mt-4 flex items-center justify-between gap-x-[4%] gap-y-4 overflow-hidden sm:gap-x-[2.7%] lg:gap-x-[1.7%] xl:gap-x-[1.3%] 2xl:gap-x-[0.9%]',
        className,
      )}
    >
      {cards.map((_, index) => (
        <div
          key={index}
          className={`h-45 w-[48%] shrink-0 animate-pulse bg-gray-600 sm:w-[31.5%] lg:w-[23.7%] xl:w-[18.9%] 2xl:w-[15.9%] ${controlBorderRadius}`}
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

function getSelectedFilterOptionValue({
  criteria,
  criterionId,
}: {
  criteria: Criterion[];
  criterionId: CriterionId;
}): string {
  return String(
    criteria
      .find((criterion) => criterion.id === criterionId)
      ?.options.find((option) => option.selected)?.value ?? 'all',
  );
}

function getSelectedSortOptionValue({ criteria }: { criteria: Criterion[] }): CriterionSort {
  const unparsedSelectedSortOptionValue = criteria
    .find((criterion) => criterion.id === 'sort')
    ?.options.find((option) => option.selected)?.value;

  const { data: parsedSelectedSortOptionValue } = CriterionSortSchema.safeParse(
    unparsedSelectedSortOptionValue,
  );
  return parsedSelectedSortOptionValue || 'recentlyAdded';
}

function getDefaultCriteria({ defaultSort }: { defaultSort: CriterionSort }): Criterion[] {
  const currentYear: number = new Date().getFullYear();
  const sortOptions: CriterionSort[] = CriterionSortSchema.options;
  return [
    {
      id: 'sort',
      options: sortOptions.map((sortOption) => ({
        value: sortOption,
        selected: sortOption === defaultSort,
      })),
    },
    {
      id: 'genre',
      options: [
        { value: 'all', selected: true },
        ...movieCategories.map((category) => ({ value: category, selected: false })),
      ],
    },
    {
      id: 'year',
      options: [
        { value: 'all', selected: true },
        ...Array.from({ length: currentYear - oldestMovieYear + 1 }, (_, index) => ({
          value: currentYear - index,
          selected: false,
        })),
      ],
    },
    {
      id: 'rating',
      options: [
        { value: 'all', selected: true },
        ...Array.from({ length: maxRating }, (_, index) => ({
          value: maxRating - index,
          selected: false,
        })),
      ],
    },
  ];
}
