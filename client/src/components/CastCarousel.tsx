import { Tooltip } from '@base-ui/react/tooltip';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tapMaxMovePx } from '../constants';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  useCarousel,
} from './ui/carousel';
import type { Cast } from '../../../common/types/Movie.types';
import type { RefObject } from 'react';

type PointerPosition = {
  x: number;
  y: number;
};

type CastPerson = {
  name: string;
  role: string;
  profileImageUrl?: string;
};

type CastCarouselProps = {
  cast: Cast;
  tooltipContainer: RefObject<HTMLElement | null>;
  className?: string;
};

function getPersonKey(person: CastPerson): string {
  return `${person.role}-${person.name}`;
}

function getInitials(name: string): string {
  const words: string[] = name.split(' ').filter((word) => word.length > 0);
  const firstLetter: string = words[0]?.[0] ?? '';
  const lastLetter: string = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return `${firstLetter}${lastLetter}`.toUpperCase();
}

function CastCarouselArrows() {
  const { canScrollPrev, canScrollNext } = useCarousel();

  if (!canScrollPrev && !canScrollNext) return null;

  return (
    <div className="hidden items-center gap-2 md:flex">
      <CarouselPrevious className="bg-blackLight border-grayBorder focus-visible:border-grayBorder static size-9 border shadow-none focus-visible:ring-0" />
      <CarouselNext className="bg-blackLight border-grayBorder focus-visible:border-grayBorder static size-9 border shadow-none focus-visible:ring-0" />
    </div>
  );
}

export function CastCarousel({ cast, tooltipContainer, className }: CastCarouselProps) {
  const { t } = useTranslation();
  const [openPersonKey, setOpenPersonKey] = useState<string | null>(null);
  const tapStartRef = useRef<PointerPosition | null>(null);

  const directors: CastPerson[] = (cast.directors ?? []).flatMap((person) =>
    person.name
      ? [{ name: person.name, role: t('director'), profileImageUrl: person.profileImageUrl }]
      : [],
  );
  const producers: CastPerson[] = (cast.producers ?? []).flatMap((person) =>
    person.name
      ? [{ name: person.name, role: t('producer'), profileImageUrl: person.profileImageUrl }]
      : [],
  );
  const actors: CastPerson[] = (cast.actors ?? []).flatMap((person) =>
    person.name
      ? [
          {
            name: person.name,
            role: person.character || t('actor'),
            profileImageUrl: person.profileImageUrl,
          },
        ]
      : [],
  );
  const people: CastPerson[] = [...directors, ...producers, ...actors];

  if (people.length === 0) return null;

  return (
    <Carousel
      opts={{
        align: 'start',
        slidesToScroll: 3,
        breakpoints: { '(min-width: 768px)': { slidesToScroll: 1, watchDrag: false } },
        watchDrag: (emblaApi) => emblaApi.canScrollPrev() || emblaApi.canScrollNext(),
      }}
      className={className}
    >
      <div className="flex items-center justify-between gap-3 md:h-9">
        <h2 className="font-geistMono text-grayText text-sm uppercase">{t('castAndCrew')}</h2>
        <CastCarouselArrows />
      </div>
      <div className="mt-3">
        <Tooltip.Provider delay={0}>
          <CarouselContent className="-ml-3 py-0.5">
            {people.map((person) => (
              <CarouselItem key={getPersonKey(person)} className="basis-auto pl-3">
                <Tooltip.Root
                  open={openPersonKey === getPersonKey(person)}
                  onOpenChange={(isOpen) =>
                    setOpenPersonKey((currentKey) => {
                      if (isOpen) return getPersonKey(person);
                      return currentKey === getPersonKey(person) ? null : currentKey;
                    })
                  }
                >
                  <Tooltip.Trigger
                    aria-label={`${person.role}: ${person.name}`}
                    closeOnClick={false}
                    onClick={() => setOpenPersonKey(getPersonKey(person))}
                    onPointerDown={(event) => {
                      tapStartRef.current = { x: event.clientX, y: event.clientY };
                    }}
                    onPointerUp={(event) => {
                      if (event.pointerType === 'mouse' || !tapStartRef.current) return;
                      const movedDistance: number = Math.hypot(
                        event.clientX - tapStartRef.current.x,
                        event.clientY - tapStartRef.current.y,
                      );
                      if (movedDistance < tapMaxMovePx) setOpenPersonKey(getPersonKey(person));
                    }}
                    className="bg-blackLight hover:border-orangePrimary data-popup-open:border-orangePrimary text-whiteText font-geistMono flex size-10 cursor-default! items-center justify-center overflow-hidden rounded-full border-2 border-white/20 text-sm transition-colors md:size-14"
                  >
                    {person.profileImageUrl ? (
                      <img
                        src={person.profileImageUrl}
                        alt={person.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(person.name)
                    )}
                  </Tooltip.Trigger>
                  <Tooltip.Portal container={tooltipContainer}>
                    <Tooltip.Positioner side="top" sideOffset={8} className="z-30">
                      <Tooltip.Popup className="bg-blackLight border-grayBorder flex flex-col rounded-lg border px-3 py-2 text-xs">
                        <span className="text-whiteText">{person.name}</span>
                        <span className="text-orangePrimary">{person.role}</span>
                      </Tooltip.Popup>
                    </Tooltip.Positioner>
                  </Tooltip.Portal>
                </Tooltip.Root>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Tooltip.Provider>
      </div>
    </Carousel>
  );
}
