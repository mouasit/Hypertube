import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { verifyEmail } from '../../api/auth';
import { LinkPrimary } from '../../components/layouts/Links';

type VerifyStatus = 'verifying' | 'verified' | 'failed';

export default function VerifyEmail() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<VerifyStatus>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>('invalidOrExpiredLink');
  const hasSentToken = useRef<boolean>(false);

  useEffect(() => {
    if (hasSentToken.current) return;
    hasSentToken.current = true;

    const token = searchParams.get('token');
    if (!token) {
      setStatus('failed');
      return;
    }
    verifyEmail({ token }).then((result) => {
      if (result.success) {
        setStatus('verified');
        return;
      }
      setErrorMessage(result.message);
      setStatus('failed');
    });
  }, [searchParams]);

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex max-w-140 flex-col items-center gap-3 text-center">
        {status === 'verifying' ? (
          <p className="text-grayText first-letter:uppercase">{t('verifyingEmail')}</p>
        ) : null}
        {status === 'verified' ? (
          <>
            <h1 className="font-bricolageGrotesque text-2xl font-medium first-letter:uppercase">
              {t('emailVerified')}
            </h1>
            <p className="text-grayText mb-6 first-letter:uppercase">{t('emailVerifiedHint')}</p>
            <LinkPrimary to="/login" title={t('sign in')} className="w-45" />
          </>
        ) : null}
        {status === 'failed' ? (
          <>
            <h1 className="font-bricolageGrotesque text-2xl font-medium first-letter:uppercase">
              {t(errorMessage)}
            </h1>
            {errorMessage === 'invalidOrExpiredLink' ? (
              <p className="text-grayText mb-6 first-letter:uppercase">
                {t('invalidOrExpiredLinkHint')}
              </p>
            ) : null}
            <LinkPrimary to="/login" title={t('sign in')} className="w-45" />
          </>
        ) : null}
      </div>
    </div>
  );
}
