import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createApiCredentials } from '../api/apiCredentials';
import { ButtonPrimary } from './layouts/Buttons';
import type { ApiCredentials } from '../api/apiCredentials';

export function ApiCredentialsSection() {
  const { t } = useTranslation();
  const [credentials, setCredentials] = useState<ApiCredentials | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleClickGenerateCredentials() {
    setErrorMessage(null);
    const result = await createApiCredentials();

    if (!result.success) {
      setErrorMessage(t(result.message));
      return;
    }
    setCredentials(result.credentials);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="font-bricolageGrotesque text-2xl first-letter:uppercase">
          {t('apiAccess')}
        </h2>
        <p className="text-grayText text-sm first-letter:uppercase">{t('apiAccessHint')}</p>
      </div>
      {credentials ? (
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <span className="text-grayText first-letter:uppercase">{t('clientId')}</span>
            <code className="break-all select-all">{credentials.clientId}</code>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-grayText first-letter:uppercase">{t('clientSecret')}</span>
            <code className="break-all select-all">{credentials.clientSecret}</code>
          </div>
          <span className="text-orangePrimary text-xs first-letter:uppercase">
            {t('clientSecretShownOnce')}
          </span>
        </div>
      ) : null}
      {errorMessage ? (
        <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
      ) : null}
      <ButtonPrimary title={t('generateApiCredentials')} onClick={handleClickGenerateCredentials} />
    </div>
  );
}
