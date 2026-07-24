import { twMerge } from 'tailwind-merge';
import type { JSX } from 'react';

export function ButtonWithIconPrimary({
  title,
  icon,
  className,
}: {
  title: string;
  icon: JSX.Element;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={twMerge(
        'bg-whitePrimary text-blackText flex h-13 w-full cursor-pointer items-center justify-center gap-3 rounded-xl px-3 font-semibold',
        className,
      )}
    >
      <span className="first-letter:uppercase">{title}</span>
      {icon}
    </button>
  );
}
