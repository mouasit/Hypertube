import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../../api/auth';
import { ArrowRightIcon, MailIcon } from '../../components/Icons';
import { ButtonWithIconPrimary } from '../../components/layouts/Buttons';
import { InputWithIcon } from '../../components/layouts/Inputs';
import { isValidEmail } from '../../Helpers';

export default function ForgetPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);

  const errorEmailMessage: string | null = isValidEmail(email, t);

  function handleChangeEmail(value: string) {
    setEmail(value);
    setServerErrorMessage(null);
  }

  async function handleClickSendResetLink() {
    setFormTrail(true);
    if (errorEmailMessage || isSubmitting) return;

    setIsSubmitting(true);
    const result = await requestPasswordReset({ email });
    setIsSubmitting(false);

    if (!result.success) {
      setServerErrorMessage(t(result.message));
      return;
    }
    setSentToEmail(email);
  }

  if (sentToEmail) {
    return (
      <div className="mx-auto flex w-full flex-1 flex-col justify-center gap-6 sm:w-100">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('checkYourEmail')}
        </h1>
        <p className="text-whiteText/80 text-sm first-letter:uppercase">
          {t('passwordResetEmailSent', { email: sentToEmail })}
        </p>
        <Link
          to={'/login'}
          className="hover:text-orangePrimary self-start text-sm underline underline-offset-4 first-letter:uppercase"
        >
          {t('backToSignIn')}
        </Link>
      </div>
    );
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
          setValue={handleChangeEmail}
          errorMessage={errorEmailMessage}
          formTrail={formTrail}
        />
        {serverErrorMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {serverErrorMessage}
          </span>
        ) : null}
        <ButtonWithIconPrimary
          type="submit"
          title={t('sendResetLink')}
          icon={<ArrowRightIcon className="text-blackText size-4" />}
          isLoading={isSubmitting}
          onClick={handleClickSendResetLink}
        />
      </div>
    </form>
  );
}
