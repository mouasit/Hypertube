import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import { registerUser } from '../../api/auth';
import { ArrowRightIcon, FortyTwoIcon, GoogleIcon } from '../../components/Icons';
import { ButtonWithIconPrimary } from '../../components/layouts/Buttons';
import { DownloadImage } from '../../components/layouts/DownloadImage';
import { Input, InputPassword } from '../../components/layouts/Inputs';
import { LinkWithIconSecondary } from '../../components/layouts/Links';
import { VerifyEmailNotice } from '../../components/VerifyEmailNotice';
import { serverUrl } from '../../constants';
import { AuthContext } from '../../context/AuthContextProvider';
import {
  isValidConfirmedPassword,
  isValidEmail,
  isValidName,
  isValidPassword,
  isValidUsername,
} from '../../Helpers';
import type { FieldErrors } from '../../../../common/types/Auth.types';

export default function Register() {
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();
  const [profileImageBuffer, setProfileImageBuffer] = useState<string | undefined>();
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmedPassword, setConfirmedPassword] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverFieldErrors, setServerFieldErrors] = useState<FieldErrors>({});
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const errorFirstNameMessage: string | null =
    isValidName(firstName, t) ?? translateServerError('firstName');
  const errorLastNameMessage: string | null =
    isValidName(lastName, t) ?? translateServerError('lastName');
  const errorEmailMessage: string | null = isValidEmail(email, t) ?? translateServerError('email');
  const errorUsernameMessage: string | null =
    isValidUsername(username, t) ?? translateServerError('username');
  const errorPasswordMessage: string | null =
    isValidPassword(password, t) ?? translateServerError('password');
  const errorConfirmedPasswordMessage: string | null =
    isValidConfirmedPassword({
      password,
      confirmedPassword,
      t,
    }) ?? translateServerError('confirmedPassword');
  const errorProfilePictureMessage: string | null = translateServerError('profilePicture');

  function translateServerError(field: string): string | null {
    const errorKey = serverFieldErrors[field];
    return errorKey ? t(errorKey) : null;
  }

  async function handleClickRegister() {
    setFormTrail(true);
    if (
      errorFirstNameMessage ||
      errorLastNameMessage ||
      errorEmailMessage ||
      errorUsernameMessage ||
      errorPasswordMessage ||
      errorConfirmedPasswordMessage ||
      isSubmitting
    )
      return;

    setIsSubmitting(true);
    const result = await registerUser({
      firstName,
      lastName,
      username,
      email,
      password,
      confirmedPassword,
      profilePicture: profileImageBuffer,
    });
    setIsSubmitting(false);

    if (!result.success) {
      setServerFieldErrors(result.fieldErrors);
      setServerErrorMessage(Object.keys(result.fieldErrors).length > 0 ? null : t(result.message));
      return;
    }
    setRegisteredEmail(result.user.email);
  }

  useEffect(() => {
    setServerFieldErrors({});
    setServerErrorMessage(null);
  }, [firstName, lastName, email, username, password, confirmedPassword, profileImageBuffer]);

  if (user) return <Navigate to="/" replace />;

  if (registeredEmail) {
    return (
      <div className="mx-auto my-8 flex w-full flex-1 flex-col justify-center sm:w-100">
        <VerifyEmailNotice email={registeredEmail} />
      </div>
    );
  }
  return (
    <form className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('createAccount')}
        </h1>
        <h2 className="flex items-center gap-1.5 text-sm">
          <span className="text-grayText first-letter:uppercase">{t('alreadyHaveAnAccount')}</span>
          <Link
            to={'/login'}
            className="hover:text-orangePrimary underline underline-offset-4 first-letter:uppercase"
          >
            {t('sign in')}
          </Link>
        </h2>
      </div>
      <div className="flex flex-col gap-2">
        <DownloadImage imageBuffer={profileImageBuffer} setImageBuffer={setProfileImageBuffer} />
        {errorProfilePictureMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {errorProfilePictureMessage}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-5">
        <Input
          label={t('firstName')}
          placeholder={t('enterYourFirstName')}
          setValue={setFirstName}
          errorMessage={errorFirstNameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('lastName')}
          placeholder={t('enterYourLastName')}
          setValue={setLastName}
          errorMessage={errorLastNameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('username')}
          placeholder={t('enterYourUsername')}
          setValue={setUsername}
          errorMessage={errorUsernameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('email')}
          placeholder={t('emailPlaceholder')}
          setValue={setEmail}
          errorMessage={errorEmailMessage}
          formTrail={formTrail}
        />
        <InputPassword
          label={t('password')}
          placeholder={t('enterYourPassword')}
          setValue={setPassword}
          errorMessage={errorPasswordMessage}
          formTrail={formTrail}
        />
        <InputPassword
          label={t('confirmPassword')}
          placeholder={t('confirmYourPassword')}
          setValue={setConfirmedPassword}
          errorMessage={errorConfirmedPasswordMessage}
          formTrail={formTrail}
        />
        {serverErrorMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {serverErrorMessage}
          </span>
        ) : null}
        <ButtonWithIconPrimary
          type="submit"
          title={t('createAccount')}
          icon={<ArrowRightIcon className="text-blackText size-4" />}
          isLoading={isSubmitting}
          onClick={handleClickRegister}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="bg-grayBorder h-[0.1rem] w-full" />
        <span className="font-geistMono text-grayText shrink-0 text-[0.7rem] tracking-widest uppercase">
          {t('orContinueWith')}
        </span>
        <div className="bg-grayBorder h-[0.1rem] w-full" />
      </div>
      <div className="flex flex-col gap-5">
        <LinkWithIconSecondary
          title={t('continueWith42')}
          to={`${serverUrl}/auth/42`}
          icon={<FortyTwoIcon />}
          external
        />
        <LinkWithIconSecondary
          title={t('continueWithGoogle')}
          to={`${serverUrl}/auth/google`}
          icon={<GoogleIcon className="size-5" />}
          external
        />
      </div>
    </form>
  );
}
