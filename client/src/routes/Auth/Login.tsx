import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { loginUser } from '../../api/auth';
import {
  ArrowRightIcon,
  FortyTwoIcon,
  GoogleIcon,
  LockIcon,
  UserIcon,
} from '../../components/Icons';
import { ButtonWithIconPrimary } from '../../components/layouts/Buttons';
import { InputPasswordWithIcon, InputWithIcon } from '../../components/layouts/Inputs';
import { LinkWithIconSecondary } from '../../components/layouts/Links';
import { VerifyEmailNotice } from '../../components/VerifyEmailNotice';
import { serverUrl } from '../../constants';
import { AuthContext } from '../../context/AuthContextProvider';
import { isValidPassword, isValidUsername } from '../../Helpers';

export default function Login() {
  const { user, setUser } = useContext(AuthContext);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [searchParams] = useSearchParams();
  const errorFromUrl: string | null = searchParams.get('error');
  const fortyTwoLoginFailed: boolean = errorFromUrl === 'oauthFailed';
  const googleLoginFailed: boolean = errorFromUrl === 'googleLoginFailed';

  let errorMessageFromUrl: string | null = null;
  if (fortyTwoLoginFailed) {
    errorMessageFromUrl = t('oauthFailed');
  } else if (googleLoginFailed) {
    errorMessageFromUrl = t('googleLoginFailed');
  }

  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(errorMessageFromUrl);
  const [showVerifyEmailNotice, setShowVerifyEmailNotice] = useState<boolean>(false);

  const errorUsernameMessage: string | null = isValidUsername(username, t);
  const errorPasswordMessage: string | null = isValidPassword(password, t);

  function handleChangeUsername(value: string) {
    setUsername(value);
    setServerErrorMessage(null);
  }

  function handleChangePassword(value: string) {
    setPassword(value);
    setServerErrorMessage(null);
  }

  async function handleClickSignIn() {
    setFormTrail(true);
    if (errorUsernameMessage || errorPasswordMessage || isSubmitting) return;

    setIsSubmitting(true);
    const result = await loginUser({ username, password });
    setIsSubmitting(false);

    if (!result.success) {
      if (result.message === 'emailNotVerified') {
        setShowVerifyEmailNotice(true);
        return;
      }
      setServerErrorMessage(t(result.message));
      return;
    }
    setUser(result.user);
    navigate('/');
  }

  function handleClickBackToSignIn() {
    setUsername('');
    setPassword('');
    setFormTrail(false);
    setShowVerifyEmailNotice(false);
  }

  if (user) return <Navigate to="/" replace />;

  if (showVerifyEmailNotice) {
    return (
      <div className="mx-auto my-8 flex w-full flex-1 flex-col justify-center sm:w-100">
        <VerifyEmailNotice onClickBack={handleClickBackToSignIn} />
      </div>
    );
  }
  return (
    <form className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">{t('sign in')}</h1>
        <h2 className="flex items-center gap-1.5 text-sm">
          <span className="text-grayText first-letter:uppercase">{t('newHere')}</span>
          <Link
            to={'/register'}
            className="hover:text-orangePrimary underline underline-offset-4 first-letter:uppercase"
          >
            {t('createAnAccount')}
          </Link>
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        <InputWithIcon
          label={t('username')}
          placeholder={t('enterYourUsername')}
          icon={<UserIcon className="size-[1.2rem]" />}
          setValue={handleChangeUsername}
          errorMessage={errorUsernameMessage}
          formTrail={formTrail}
        />
        <InputPasswordWithIcon
          label={t('password')}
          placeholder={t('enterYourPassword')}
          icon={<LockIcon className="size-4" />}
          setValue={handleChangePassword}
          errorMessage={errorPasswordMessage}
          formTrail={formTrail}
          forgetPassword={true}
        />
        {serverErrorMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {serverErrorMessage}
          </span>
        ) : null}
        <ButtonWithIconPrimary
          type="submit"
          title={t('sign in')}
          icon={<ArrowRightIcon className="text-blackText size-4" />}
          isLoading={isSubmitting}
          onClick={handleClickSignIn}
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
