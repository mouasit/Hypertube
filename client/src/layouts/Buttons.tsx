import { twMerge } from 'tailwind-merge';
import { Language } from '../../../common/types/Languages.types';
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
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | {};
}) {
  function handleClickButton(event: React.MouseEvent<HTMLButtonElement>) {
    if (onClick) {
      if (type === 'submit') {
        event.preventDefault();
      }
      onClick(event);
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
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | {};
}) {
  function handleClickButton(event: React.MouseEvent<HTMLButtonElement>) {
    if (onClick) {
      onClick(event);
    }
  }
  return (
    <button
      type="button"
      className={twMerge(
        'bg-blackLight border-grayBorder flex size-10 cursor-pointer items-center justify-center rounded-full border',
        className,
      )}
      onClick={handleClickButton}
    >
      {icon}
    </button>
  );
}

export function ButtonLanguageSwitch({
  language,
  isActive,
  onClick,
}: {
  language: Language;
  isActive: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | {};
}) {
  function handleClickButton(event: React.MouseEvent<HTMLButtonElement>) {
    if (onClick) {
      onClick(event);
    }
  }
  return (
    <button
      type="button"
      className={`flex h-13 w-full cursor-pointer items-center justify-between gap-1 rounded-xl border px-3 ${isActive ? 'bg-orangePrimary/15 border-orangePrimary' : 'bg-blackLight border-grayBorder'}`}
      onClick={handleClickButton}
      value={language.code}
    >
      <span className="text-sm">{language.name}</span>
      <span className={`text-xs uppercase ${isActive ? 'text-orangePrimary' : ''}`}>
        {language.code}
      </span>
    </button>
  );
}
