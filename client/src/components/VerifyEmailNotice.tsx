import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { resendVerificationEmail } from '../api/auth';
import { isValidEmail } from '../Helpers';
import { MailIcon } from './Icons';
import { ButtonWithIconPrimary } from './layouts/Buttons';
import { InputWithIcon } from './layouts/Inputs';

const backLinkClassName =
  'hover:text-orangePrimary text-sm underline underline-offset-4 first-letter:uppercase';

export function VerifyEmailNotice({
  email,
  onClickBack,
}: {
  email?: string;
  onClickBack?: () => void;
}) {
  const { t } = useTranslation();
  const [enteredEmail, setEnteredEmail] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isSent, setIsSent] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const errorEmailMessage: string | null = email ? null : isValidEmail(enteredEmail, t);

  async function handleClickResendEmail() {
    setFormTrail(true);
    if (errorEmailMessage || isSending) return;

    setIsSending(true);
    setErrorMessage(null);
    const result = await resendVerificationEmail({ email: email ?? enteredEmail });
    setIsSending(false);

    if (!result.success) {
      setErrorMessage(t(result.message));
      return;
    }
    setIsSent(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {email ? t('checkYourEmail') : t('emailNotVerified')}
        </h1>
        <p className="text-whiteText/80 text-sm first-letter:uppercase">
          {email ? t('verificationEmailSentTo', { email }) : t('emailNotVerifiedHint')}
        </p>
      </div>
      {email ? null : (
        <InputWithIcon
          label={t('email')}
          placeholder={t('emailPlaceholder')}
          icon={<MailIcon className="size-[1.2rem]" />}
          setValue={setEnteredEmail}
          errorMessage={errorEmailMessage}
          formTrail={formTrail}
        />
      )}
      {isSent ? (
        <span className="text-grayText text-sm first-letter:uppercase">
          {t('verificationEmailSent')}
        </span>
      ) : null}
      {errorMessage ? (
        <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
      ) : null}
      <ButtonWithIconPrimary
        title={t('resendVerificationEmail')}
        icon={<MailIcon className="text-blackText size-4" />}
        disabled={isSent}
        isLoading={isSending}
        onClick={handleClickResendEmail}
      />
      {onClickBack ? (
        <button
          type="button"
          className={`${backLinkClassName} cursor-pointer self-start`}
          onClick={onClickBack}
        >
          {t('backToSignIn')}
        </button>
      ) : (
        <Link to="/login" className={`${backLinkClassName} self-start`}>
          {t('backToSignIn')}
        </Link>
      )}
    </div>
  );
}
