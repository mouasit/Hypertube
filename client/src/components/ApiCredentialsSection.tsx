import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createApiCredentials } from '../api/apiCredentials';
import { copiedFeedbackMs } from '../constants';
import { controlBorderRadius, controlHeight, sectionCard } from '../ui.constants';
import { CheckIcon, CopyIcon } from './Icons';
import { ButtonPrimary } from './layouts/Buttons';
import type { ApiCredentials } from '../api/apiCredentials';

export function ApiCredentialsSection() {
  const { t } = useTranslation();
  const [credentials, setCredentials] = useState<ApiCredentials | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  async function handleClickGenerateCredentials() {
    if (isGenerating) return;
    setErrorMessage(null);
    setIsGenerating(true);
    const result = await createApiCredentials();
    setIsGenerating(false);

    if (!result.success) {
      setErrorMessage(t(result.message));
      return;
    }
    setCredentials(result.credentials);
  }

  return (
    <section className={`flex flex-col gap-6 ${sectionCard} ${controlBorderRadius}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="font-bricolageGrotesque text-xl first-letter:uppercase">
            {t('apiAccess')}
          </h2>
          <p className="text-grayText text-sm first-letter:uppercase">{t('apiAccessHint')}</p>
        </div>
        <ButtonPrimary
          title={t('generateApiCredentials')}
          onClick={handleClickGenerateCredentials}
          className="shrink-0 px-5 sm:w-auto"
        />
      </div>
      {credentials ? (
        <div className="flex flex-col gap-4">
          <CopyField label={t('clientId')} value={credentials.clientId} />
          <CopyField label={t('clientSecret')} value={credentials.clientSecret} />
          <span className="text-orangePrimary text-xs first-letter:uppercase">
            {t('clientSecretShownOnce')}
          </span>
        </div>
      ) : null}
      {errorMessage ? (
        <span className="text-redPrimary text-xs first-letter:uppercase">{errorMessage}</span>
      ) : null}
    </section>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState<boolean>(false);

  async function handleClickCopyValue() {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
  }

  useEffect(() => {
    if (!isCopied) return;
    const timeoutId = setTimeout(() => setIsCopied(false), copiedFeedbackMs);
    return () => clearTimeout(timeoutId);
  }, [isCopied]);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-whiteText/80 text-xs first-letter:uppercase">{label}</span>
      <div
        className={`bg-blackLight border-grayBorder flex items-center gap-3 border pr-2 pl-4 ${controlHeight} ${controlBorderRadius}`}
      >
        <code className="font-geistMono text-whiteText min-w-0 flex-1 truncate text-sm">
          {value}
        </code>
        {isCopied ? (
          <span
            role="status"
            aria-label={t('copied')}
            className="flex h-9 shrink-0 cursor-default items-center px-2.5"
          >
            <CheckIcon className="text-orangePrimary" />
          </span>
        ) : (
          <button
            type="button"
            onClick={handleClickCopyValue}
            className="text-grayText hover:text-whitePrimary flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs transition-colors hover:bg-white/5"
          >
            <CopyIcon />
            <span className="first-letter:uppercase">{t('copy')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
