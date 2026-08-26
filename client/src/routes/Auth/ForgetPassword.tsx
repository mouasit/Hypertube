import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, MailIcon } from '../../components/Icons';
import { ButtonWithIconPrimary } from '../../components/layouts/Buttons';
import { InputWithIcon } from '../../components/layouts/Inputs';
import { isValidEmail } from '../../Helpers';

export default function ForgetPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);

  const errorEmailMessage: string | null = isValidEmail(email, t);

  function handleClickSignIn() {
    setFormTrail(true);
    if (!errorEmailMessage) {
      console.info('email:', email);
    }
  }
  return (
    <form className="mx-auto flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('resetPassword')}
        </h1>
        <h2 className="flex items-center gap-1.5 text-sm">
          <span className="text-grayText first-letter:uppercase">{t('rememberIt')}</span>
          <Link
            to={'/login'}
            className="hover:text-orangePrimary underline underline-offset-4 first-letter:uppercase"
          >
            {t('sign in')}
          </Link>
        </h2>
      </div>
      <p className="text-whiteText/80 text-sm first-letter:uppercase">{t('resetPasswordHint')}</p>
      <div className="flex flex-col gap-5">
        <InputWithIcon
          label={t('email')}
          placeholder={t('emailPlaceholder')}
          icon={<MailIcon className="size-[1.2rem]" />}
          setValue={setEmail}
          errorMessage={errorEmailMessage}
          formTrail={formTrail}
        />
        <ButtonWithIconPrimary
          type="submit"
          title={t('sendResetLink')}
          icon={<ArrowRightIcon className="text-blackText size-4" />}
          onClick={handleClickSignIn}
        />
      </div>
    </form>
  );
}
