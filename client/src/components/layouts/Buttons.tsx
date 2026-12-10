import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import { Language } from '../../../../common/types/Languages.types';
import { controlBorderRadius, controlHeight, glassShape } from '../../ui.constants';
import type { JSX } from 'react';

export function ButtonPrimary({
  title,
  className,
  type,
  disabled = false,
  isLoading = false,
  onClick,
}: {
  title: string;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  isLoading?: boolean;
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
      disabled={disabled || isLoading}
      className={twMerge(
        `bg-whitePrimary text-blackText ${controlHeight} flex w-full items-center justify-center gap-3 ${controlBorderRadius} cursor-pointer px-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60`,
        isLoading ? 'disabled:cursor-wait disabled:opacity-100' : '',
        className,
      )}
      onClick={handleClickButton}
    >
      {isLoading ? <LoadingContent /> : <span className="first-letter:uppercase">{title}</span>}
    </button>
  );
}

export function ButtonWithIconPrimary({
  title,
  icon,
  className,
  type,
  disabled = false,
  isLoading = false,
  onClick,
}: {
  title: string;
  icon: JSX.Element;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  isLoading?: boolean;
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
      disabled={disabled || isLoading}
      className={twMerge(
        `bg-whitePrimary text-blackText ${controlHeight} flex w-full items-center justify-center gap-3 ${controlBorderRadius} cursor-pointer px-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60`,
        isLoading ? 'disabled:cursor-wait disabled:opacity-100' : '',
        className,
      )}
      onClick={handleClickButton}
    >
      {isLoading ? (
        <LoadingContent />
      ) : (
        <>
          <span className="first-letter:uppercase">{title}</span>
          {icon}
        </>
      )}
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

function LoadingContent() {
  const { t } = useTranslation();
  return (
    <>
      <span className="border-blackText/20 border-t-blackText size-4 shrink-0 animate-spin rounded-full border-2" />
      <span className="first-letter:uppercase">{t('inProgress')}</span>
    </>
  );
}
