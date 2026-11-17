import { Link } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import { controlBorderRadius, controlHeight } from '../../ui.constants';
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
        `bg-whitePrimary text-blackText flex ${controlHeight} w-full items-center justify-center ${controlBorderRadius} px-3 font-semibold`,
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
        `bg-blackLight border-grayBorder ${controlHeight} flex w-full items-center justify-center gap-4 ${controlBorderRadius} border px-3`,
        className,
      )}
    >
      {icon}
      <span className="first-letter:uppercase">{title}</span>
    </Link>
  );
}

export function UserMenuItem({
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
    <Link to={to} className={twMerge('flex items-center gap-4', className)}>
      {icon}
      <span className="text-sm first-letter:uppercase">{title}</span>
    </Link>
  );
}
