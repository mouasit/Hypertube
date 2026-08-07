import { Link } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import type { JSX } from 'react';

export function LinkPrimary({
  to,
  title,
  className,
}: {
  to: string;
  title: string;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={twMerge(
        'bg-whitePrimary text-blackText flex h-13 w-full cursor-pointer items-center justify-center rounded-xl px-3 font-semibold',
        className,
      )}
    >
      <span className="first-letter:uppercase">{title}</span>
    </Link>
  );
}

export function LinkWithIconSecondary({
  to,
  title,
  icon,
  className,
}: {
  to: string;
  title: string;
  icon: JSX.Element;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={twMerge(
        'bg-blackLight border-grayBorder flex h-13 w-full cursor-pointer items-center justify-center gap-4 rounded-xl border px-3',
        className,
      )}
    >
      {icon}
      <span className="first-letter:uppercase">{title}</span>
    </Link>
  );
}

export function LinkMobileNav({
  to,
  title,
  icon,
  className,
}: {
  to: string;
  title: string;
  icon: JSX.Element;
  className?: string;
}) {
  return (
    <Link to={to} className="flex items-center gap-4">
      {icon}
      <span className={twMerge('first-letter:uppercase', className)}>{title}</span>
    </Link>
  );
}
