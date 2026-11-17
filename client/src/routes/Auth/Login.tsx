import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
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
import { isValidPassword, isValidUsername } from '../../Helpers';

export default function Login() {
  const { t } = useTranslation();
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);

  const errorUsernameMessage: string | null = isValidUsername(username, t);
  const errorPasswordMessage: string | null = isValidPassword(password, t);

  function handleClickSignIn() {
    setFormTrail(true);
    if (!errorUsernameMessage && !errorPasswordMessage) {
      console.info('username:', username);
      console.info('password:', password);
    }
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
          setValue={setUsername}
          errorMessage={errorUsernameMessage}
          formTrail={formTrail}
        />
        <InputPasswordWithIcon
          label={t('password')}
          placeholder={t('enterYourPassword')}
          icon={<LockIcon className="size-4" />}
          setValue={setPassword}
          errorMessage={errorPasswordMessage}
          formTrail={formTrail}
          forgetPassword={true}
        />
        <ButtonWithIconPrimary
          type="submit"
          title={t('sign in')}
          icon={<ArrowRightIcon className="text-blackText size-4" />}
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
        <LinkWithIconSecondary title={t('continueWith42')} to="" icon={<FortyTwoIcon />} />
        <LinkWithIconSecondary
          title={t('continueWithGoogle')}
          to=""
          icon={<GoogleIcon className="size-5" />}
        />
      </div>
    </form>
  );
}
