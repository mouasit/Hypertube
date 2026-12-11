import { twMerge } from 'tailwind-merge';

type AvatarProps = {
  pictureUrl: string | null;
  firstName: string | null;
  lastName: string | null;
  alt: string;
  variant?: 'gradient' | 'plain';
  className?: string;
};

export function Avatar({
  pictureUrl,
  firstName,
  lastName,
  alt,
  variant = 'gradient',
  className,
}: AvatarProps) {
  const shortName: string = `${firstName?.charAt(0) ?? ''}${lastName?.charAt(0) ?? ''}`;

  if (pictureUrl)
    return (
      <img
        src={pictureUrl}
        alt={alt}
        className={twMerge('size-14 shrink-0 rounded-full object-cover', className)}
      />
    );

  return (
    <div
      className={twMerge(
        'font-geistMono flex size-14 shrink-0 items-center justify-center rounded-full text-lg uppercase',
        variant === 'gradient'
          ? 'text-blackDark bg-[linear-gradient(140deg,#F6B16B,#D23E57)] font-bold'
          : 'bg-blackLight text-whiteText',
        className,
      )}
    >
      {shortName}
    </div>
  );
}
