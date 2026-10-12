import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, FortyTwoIcon, GoogleIcon } from '../../components/Icons';
import { ButtonWithIconPrimary } from '../../components/layouts/Buttons';
import { DownloadImage } from '../../components/layouts/DownloadImage';
import { Input, InputPassword } from '../../components/layouts/Inputs';
import { LinkWithIconSecondary } from '../../components/layouts/Links';
import {
  isValidConfirmedPassword,
  isValidEmail,
  isValidName,
  isValidPassword,
  isValidUsername,
} from '../../Helpers';

export default function Register() {
  const { t } = useTranslation();
  const [profileImageBuffer, setProfileImageBuffer] = useState<string | undefined>();
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmedPassword, setConfirmedPassword] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);

  const errorFirstNameMessage: string | null = isValidName(firstName, t);
  const errorLastNameMessage: string | null = isValidName(lastName, t);
  const errorEmailMessage: string | null = isValidEmail(email, t);
  const errorUsernameMessage: string | null = isValidUsername(username, t);
  const errorPasswordMessage: string | null = isValidPassword(password, t);
  const errorConfirmedPasswordMessage: string | null = isValidConfirmedPassword({
    password,
    confirmedPassword,
    t,
  });

  function handleClickRegister() {
    setFormTrail(true);
    if (
      !errorFirstNameMessage &&
      !errorLastNameMessage &&
      !errorEmailMessage &&
      !errorUsernameMessage &&
      !errorPasswordMessage &&
      !errorConfirmedPasswordMessage
    ) {
      console.info('profileImageBuffer:', profileImageBuffer);
      console.info('firstName:', firstName);
      console.info('lastName:', lastName);
      console.info('email:', email);
      console.info('username:', username);
      console.info('password:', password);
      console.info('confirmedPassword:', confirmedPassword);
    }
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
      <DownloadImage imageBuffer={profileImageBuffer} setImageBuffer={setProfileImageBuffer} />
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
        <ButtonWithIconPrimary
          type="submit"
          title={t('createAccount')}
          icon={<ArrowRightIcon className="text-blackText size-4" />}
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
