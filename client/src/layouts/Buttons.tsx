import { twMerge } from 'tailwind-merge';
import type { JSX } from 'react';

export function ButtonWithIconPrimary({
  title,
  icon,
  className,
  type,
  disabled,
  onClick,
}: {
  title: string;
  icon: JSX.Element;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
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
      disabled={disabled}
      className={twMerge(
        'bg-whitePrimary text-blackText flex h-13 w-full cursor-pointer items-center justify-center gap-3 rounded-xl px-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      onClick={handleClickButton}
    >
      <span className="first-letter:uppercase">{title}</span>
      {icon}
    </button>
  );
}
