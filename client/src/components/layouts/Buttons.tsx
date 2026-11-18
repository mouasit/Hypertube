import { twMerge } from 'tailwind-merge';
import { Language } from '../../../../common/types/Languages.types';
import { controlBorderRadius, controlHeight, glassShape } from '../../ui.constants';
import type { JSX } from 'react';

export function ButtonPrimary({
  title,
  className,
  type,
  onClick,
}: {
  title: string;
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
        `bg-whitePrimary text-blackText ${controlHeight} flex w-full items-center justify-center gap-3 ${controlBorderRadius} px-3 font-semibold`,
        className,
      )}
      onClick={handleClickButton}
    >
      <span className="first-letter:uppercase">{title}</span>
    </button>
  );
}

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
      disabled={disabled}
      className={twMerge(
        `bg-whitePrimary text-blackText ${controlHeight} flex w-full items-center justify-center gap-3 ${controlBorderRadius} cursor-pointer px-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60`,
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
        `flex size-10 items-center justify-center rounded-full ${glassShape}`,
        className,
      )}
      onClick={handleClickButton}
    >
      {icon}
    </button>
  );
}

export function LanguageSwitchButton({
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
      className={`flex ${controlHeight} w-full items-center justify-between gap-1 ${controlBorderRadius} border px-3 ${isActive ? 'bg-orangePrimary/15 border-orangePrimary' : 'bg-blackLight border-grayBorder'}`}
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
