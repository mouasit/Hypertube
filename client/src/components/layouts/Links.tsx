import { startTransition } from 'react';
import { Link } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import { controlBorderRadius, controlHeight } from '../../ui.constants';
import { ArrowRightIcon } from '../Icons';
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

export function LinkWithIconPrimary({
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
        `bg-whitePrimary text-blackText ${controlHeight} flex w-full items-center justify-center gap-3 ${controlBorderRadius} px-3 font-semibold`,
        className,
      )}
    >
      <span className="first-letter:uppercase">{title}</span>
      {icon}
    </Link>
  );
}

export function LinkWithIconSecondary({
  to,
  title,
  icon,
  className,
  external = false,
}: {
  to: string;
  title: string;
  icon: JSX.Element;
  className?: string;
  external?: boolean;
}) {
  const classes = twMerge(
    `bg-blackLight border-grayBorder ${controlHeight} flex w-full items-center justify-center gap-4 ${controlBorderRadius} border px-3`,
    className,
  );
  const content = (
    <>
      {icon}
      <span className="first-letter:uppercase">{title}</span>
    </>
  );

  if (external) {
    return (
      <a href={to} className={classes}>
        {content}
      </a>
    );
  }
  return (
    <Link to={to} className={classes}>
      {content}
    </Link>
  );
}

export function UserMenuItem({
  to,
  title,
  icon,
  className,
  setShowMenu,
}: {
  to: string;
  title: string;
  icon: JSX.Element;
  className?: string;
  setShowMenu: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  function handleClickMenuItem() {
    startTransition(() => setShowMenu(false));
  }
  return (
    <Link
      to={to}
      className={twMerge('flex w-full items-center gap-4', className)}
      onClick={handleClickMenuItem}
    >
      {icon}
      <span className="text-sm first-letter:uppercase">{title}</span>
    </Link>
  );
}

export function LinkBack({
  title,
  to,
  className,
}: {
  title: string;
  to: string;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={twMerge(
        'text-grayText hover:text-whitePrimary group flex items-center gap-2 text-sm',
        className,
      )}
    >
      <ArrowRightIcon className="group-hover:text-whitePrimary size-4 rotate-180" />
      <span className="first-letter:uppercase">{title}</span>
    </Link>
  );
}
