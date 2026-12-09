import { LinkBack } from '@/components/layouts/Links';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { requestEmailChange } from '../api/users';
import { ApiCredentialsSection } from '../components/ApiCredentialsSection';
import { ButtonPrimary } from '../components/layouts/Buttons';
import { Input } from '../components/layouts/Inputs';
import { AuthContext } from '../context/AuthContextProvider';
import { isValidEmail } from '../Helpers';
import type { FieldErrors, PublicUser } from '../../../common/types/Auth.types';

export default function Settings() {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/login" replace />;
  return <SettingsForm user={user} />;
}

function SettingsForm({ user }: { user: PublicUser }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState<string>(user.email);
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverFieldErrors, setServerFieldErrors] = useState<FieldErrors>({});
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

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
  }
  return (
    <form className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">{t('settings')}</h1>
        <h2 className="text-grayText text-sm first-letter:uppercase">
          {t('manageYourAccountEmail')}
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        <Input
          label={t('email')}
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
          <span className="text-orangePrimary text-xs first-letter:uppercase">
            {t('emailChangeSentTo', { email: sentTo })}
          </span>
        ) : null}
        <ButtonPrimary
          type="submit"
          title={t('saveChanges')}
          isLoading={isSubmitting}
          onClick={handleClickSave}
        />
      </div>
      <ApiCredentialsSection />
      <div className="mt-9 flex justify-center">
        <LinkBack to="/" title={t('backToWatchingMovies')} />
      </div>
    </form>
  );
}
