import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resendVerificationEmail } from '../api/auth';
import { isValidEmail } from '../Helpers';
import { MailIcon } from './Icons';
import { ButtonPrimary } from './layouts/Buttons';
import { InputWithIcon } from './layouts/Inputs';
import { LinkBack } from './layouts/Links';
import { Toast } from './Toast';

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
  const [isToastVisible, setIsToastVisible] = useState<boolean>(false);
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
    setIsToastVisible(true);
  }

  function handleCloseToast() {
    setIsToastVisible(false);
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
        {email ? t('checkYourEmail') : t('emailNotVerified')}
      </h1>
      <p className="text-whiteText/80 text-sm first-letter:uppercase">
        {email ? t('verificationEmailSentTo', { email }) : t('emailNotVerifiedHint')}
      </p>
      <div className="flex flex-col gap-5">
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
        {errorMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
        ) : null}
        {isToastVisible ? (
          <Toast message={t('verificationEmailSent')} onClose={handleCloseToast} />
        ) : null}
        <ButtonPrimary
          title={t('resendVerificationEmail')}
          disabled={isSent}
          isLoading={isSending}
          onClick={handleClickResendEmail}
        />
      </div>
      <div className="mt-9 flex justify-center">
        <LinkBack to="/login" title={t('backToSignIn')} onClick={onClickBack} />
      </div>
    </div>
  );
}
