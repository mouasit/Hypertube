import { LinkBack } from '@/components/layouts/Links';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { requestEmailChange } from '../api/users';
import { ApiCredentialsSection } from '../components/ApiCredentialsSection';
import { ButtonPrimary } from '../components/layouts/Buttons';
import { Input } from '../components/layouts/Inputs';
import { Toast } from '../components/Toast';
import { AuthContext } from '../context/AuthContextProvider';
import { isValidEmail } from '../Helpers';
import { controlBorderRadius, sectionCard } from '../ui.constants';
import type { FieldErrors, PublicUser } from '../../../common/types/Auth.types';

export default function Settings() {
  const { user } = useContext(AuthContext);
  if (user) return <SettingsForm user={user} />;
}

function SettingsForm({ user }: { user: PublicUser }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState<string>(user.email);
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverFieldErrors, setServerFieldErrors] = useState<FieldErrors>({});
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState<number>(0);

  const serverEmailError: string | undefined = serverFieldErrors.email;
  const errorEmailMessage: string | null =
    isValidEmail(email, t) ?? (serverEmailError ? t(serverEmailError) : null);

  function clearServerFeedback() {
    setServerFieldErrors({});
    setServerErrorMessage(null);
    setSentTo(null);
  }

  function handleChangeEmail(value: string) {
    setEmail(value);
    clearServerFeedback();
  }

  async function handleClickSave() {
    setFormTrail(true);
    if (errorEmailMessage || isSubmitting) return;

    setIsSubmitting(true);
    const result = await requestEmailChange(email);
    setIsSubmitting(false);

    if (!result.success) {
      setServerFieldErrors(result.fieldErrors);
      setServerErrorMessage(Object.keys(result.fieldErrors).length > 0 ? null : t(result.message));
      return;
    }
    setSentTo(email);
    setToastKey((key) => key + 1);
  }

  function handleCloseToast() {
    setSentTo(null);
  }

  return (
    <div className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-120">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">{t('settings')}</h1>
        <h2 className="text-grayText text-sm first-letter:uppercase">{t('settingsHint')}</h2>
      </div>
      <form className={`flex flex-col gap-6 ${sectionCard} ${controlBorderRadius}`}>
        <div className="flex flex-col gap-2">
          <h2 className="font-bricolageGrotesque text-xl first-letter:uppercase">{t('email')}</h2>
          <p className="text-grayText text-sm first-letter:uppercase">
            {t('manageYourAccountEmail')}
          </p>
        </div>
        <div className="flex flex-col gap-5">
          <Input
            placeholder={t('emailPlaceholder')}
            value={email}
            setValue={handleChangeEmail}
            errorMessage={errorEmailMessage}
            formTrail={formTrail}
          />
          {serverErrorMessage ? (
            <span className="text-redPrimary text-xs first-letter:uppercase">
              {serverErrorMessage}
            </span>
          ) : null}
          {sentTo ? (
            <Toast
              key={toastKey}
              message={t('emailChangeSentTo', { email: sentTo })}
              onClose={handleCloseToast}
            />
          ) : null}
          <ButtonPrimary
            type="submit"
            title={t('changeEmail')}
            isLoading={isSubmitting}
            onClick={handleClickSave}
          />
        </div>
      </form>
      <ApiCredentialsSection />
      <div className="mt-9 flex justify-center">
        <LinkBack to="/" title={t('backToWatchingMovies')} />
      </div>
    </div>
  );
}
