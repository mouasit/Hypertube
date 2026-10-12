import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EyeIcon, EyeOffIcon } from '../components/Icons';
import { controlBorderRadius, controlHeight } from '../ui.constants';
import type { JSX } from 'react';

export function Input({
  label,
  placeholder,
  value,
  setValue,
  errorMessage,
  formTrail,
}: {
  label: string;
  placeholder: string;
  value?: string;
  setValue?: React.Dispatch<React.SetStateAction<string>>;
  formTrail?: boolean;
  errorMessage?: string | null;
}) {
  const showErroMessage: boolean = Boolean(formTrail && errorMessage);
  function handleChangeInputValue(event: React.ChangeEvent<HTMLInputElement>) {
    const inputvalue: string = event.target.value;
    if (setValue) setValue(inputvalue);
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <label className="text-whiteText/80 text-xs first-letter:uppercase">{label}</label>
        <input
          type="text"
          className={`placeholder:text-grayDark bg-blackLight flex ${controlHeight} w-full items-center gap-3 ${controlBorderRadius} border px-4 placeholder:text-sm placeholder:first-letter:uppercase ${showErroMessage ? 'border-redPrimary' : 'border-grayBorder'}`}
          placeholder={placeholder}
          value={value}
          onChange={handleChangeInputValue}
        />
        {showErroMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
        ) : null}
      </div>
    </div>
  );
}

export function InputWithIcon({
  label,
  placeholder,
  icon,
  value,
  setValue,
  errorMessage,
  formTrail,
}: {
  label: string;
  placeholder: string;
  icon: JSX.Element;
  value?: string;
  setValue?: React.Dispatch<React.SetStateAction<string>>;
  formTrail?: boolean;
  errorMessage?: string | null;
}) {
  const showErroMessage: boolean = Boolean(formTrail && errorMessage);
  function handleChangeInputValue(event: React.ChangeEvent<HTMLInputElement>) {
    const inputvalue: string = event.target.value;
    if (setValue) setValue(inputvalue);
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <label className="text-whiteText/80 text-xs first-letter:uppercase">{label}</label>
        <div
          className={`bg-blackLight flex ${controlHeight} items-center gap-3 ${controlBorderRadius} border px-4 ${showErroMessage ? 'border-redPrimary' : 'border-grayBorder'}`}
        >
          {icon}
          <input
            type="text"
            className="placeholder:text-grayDark w-full placeholder:text-sm placeholder:first-letter:uppercase"
            placeholder={placeholder}
            value={value}
            onChange={handleChangeInputValue}
          />
        </div>
        {showErroMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
        ) : null}
      </div>
    </div>
  );
}

export function InputPassword({
  label,
  placeholder,
  setValue,
  formTrail,
  errorMessage,
  forgetPassword,
}: {
  label: string;
  placeholder: string;
  setValue?: React.Dispatch<React.SetStateAction<string>>;
  formTrail?: boolean;
  errorMessage?: string | null;
  forgetPassword?: boolean;
}) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const showErroMessage: boolean = Boolean(formTrail && errorMessage);

  function handleClickShowPassword() {
    setShowPassword(!showPassword);
  }

  function handleChangeInputValue(event: React.ChangeEvent<HTMLInputElement>) {
    const inputvalue: string = event.target.value;
    if (setValue) setValue(inputvalue);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <label className="text-whiteText/80 first-letter:uppercase">{label}</label>
          {forgetPassword ? (
            <Link
              to={'/forgetPassword'}
              className="text-grayText hover:text-orangePrimary first-letter:uppercase"
            >
              {t('forgotPassword')}
            </Link>
          ) : null}
        </div>
        <div
          className={`bg-blackLight flex ${controlHeight} items-center justify-between gap-3 ${controlBorderRadius} border px-4 ${showErroMessage ? 'border-redPrimary' : 'border-grayBorder'}`}
        >
          <input
            type={showPassword ? 'text' : 'password'}
            className="placeholder:text-grayDark w-full placeholder:text-sm placeholder:first-letter:uppercase"
            placeholder={placeholder}
            onChange={handleChangeInputValue}
          />
          <button type="button" className="" onClick={handleClickShowPassword}>
            {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </div>
        {showErroMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
        ) : null}
      </div>
    </div>
  );
}

export function InputPasswordWithIcon({
  label,
  placeholder,
  icon,
  setValue,
  formTrail,
  errorMessage,
  forgetPassword,
}: {
  label: string;
  placeholder: string;
  icon: JSX.Element;
  setValue?: React.Dispatch<React.SetStateAction<string>>;
  formTrail?: boolean;
  errorMessage?: string | null;
  forgetPassword?: boolean;
}) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const showErroMessage: boolean = Boolean(formTrail && errorMessage);

  function handleClickShowPassword() {
    setShowPassword(!showPassword);
  }

  function handleChangeInputValue(event: React.ChangeEvent<HTMLInputElement>) {
    const inputvalue: string = event.target.value;
    if (setValue) setValue(inputvalue);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <label className="text-whiteText/80 first-letter:uppercase">{label}</label>
          {forgetPassword ? (
            <Link
              to={'/forgetPassword'}
              className="text-grayText hover:text-orangePrimary first-letter:uppercase"
            >
              {t('forgotPassword')}
            </Link>
          ) : null}
        </div>
        <div
          className={`bg-blackLight flex ${controlHeight} items-center justify-between gap-3 ${controlBorderRadius} border px-4 ${showErroMessage ? 'border-redPrimary' : 'border-grayBorder'}`}
        >
          {icon}
          <input
            type={showPassword ? 'text' : 'password'}
            className="placeholder:text-grayDark w-full placeholder:text-sm placeholder:first-letter:uppercase"
            placeholder={placeholder}
            onChange={handleChangeInputValue}
          />
          <button type="button" className="" onClick={handleClickShowPassword}>
            {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </div>
        {showErroMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
        ) : null}
      </div>
    </div>
  );
}
