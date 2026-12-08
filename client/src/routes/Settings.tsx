import { LinkBack } from '@/components/layouts/Links';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiCredentialsSection } from '../components/ApiCredentialsSection';
import { ButtonPrimary } from '../components/layouts/Buttons';
import { Input } from '../components/layouts/Inputs';
import { isValidEmail } from '../Helpers';

export default function Settings() {
  const { t } = useTranslation();
  const [email, setEmail] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const errorEmailMessage: string | null = isValidEmail(email, t);

  function handleClickSave() {
    setFormTrail(true);
    if (!errorEmailMessage) {
      console.info('email:', email);
    }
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
          setValue={setEmail}
          errorMessage={errorEmailMessage}
          formTrail={formTrail}
        />
        <ButtonPrimary type="submit" title={t('saveChanges')} onClick={handleClickSave} />
      </div>
      <ApiCredentialsSection />
      <div className="mt-9 flex justify-center">
        <LinkBack to="/" title={t('backToWatchingMovies')} />
      </div>
    </form>
  );
}
