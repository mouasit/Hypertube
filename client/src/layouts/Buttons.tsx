import { twMerge } from 'tailwind-merge';
import type { JSX } from 'react';

export function ButtonWithIconPrimary({
  title,
  icon,
  className,
  type,
  onClick,
}: {
  title: string;
  icon: JSX.Element;
  className?: string;
  type?: 'button' | 'submit';
  onClick?: () => void | {};
}) {
  function handleClickButton(event: React.MouseEvent<HTMLButtonElement>) {
    if (onClick) {
      if (type === 'submit') {
        event.preventDefault();
      }
      onClick();
    }
  }
  return (
    <button
      type={type || 'button'}
      className={twMerge(
        'bg-whitePrimary text-blackText flex h-13 w-full cursor-pointer items-center justify-center gap-3 rounded-xl px-3 font-semibold',
        className,
      )}
      onClick={handleClickButton}
    >
      <span className="first-letter:uppercase">{title}</span>
      {icon}
    </button>
  );
}

export function ButtonNav({
  icon,
  className,
  onClick,
}: {
  icon: JSX.Element;
  className?: string;
  onClick?: () => void | {};
}) {
  function handleClickButton() {
    if (onClick) {
      onClick();
    }
  }
  return (
    <button
      type="button"
      className={twMerge(
        'bg-blackLight border-grayBorder flex size-10 cursor-pointer items-center justify-center gap-1 rounded-full border',
        className,
      )}
      onClick={handleClickButton}
    >
      {icon}
    </button>
  );
}
