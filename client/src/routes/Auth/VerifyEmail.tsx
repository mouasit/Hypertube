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
    <div className="mx-auto my-8 flex w-full flex-1 flex-col items-center justify-center gap-8 text-center sm:w-100">
      {status === 'verifying' ? (
        <p className="text-whiteText/80 text-sm first-letter:uppercase">{t('verifyingEmail')}</p>
      ) : null}
      {status === 'verified' ? (
        <>
          <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
            {t('emailVerified')}
          </h1>
          <p className="text-whiteText/80 text-sm first-letter:uppercase">
            {t('emailVerifiedHint')}
          </p>
          <LinkPrimary to="/login" title={t('sign in')} className="w-45" />
        </>
      ) : null}
      {status === 'failed' ? (
        <>
          <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
            {t(errorMessage)}
          </h1>
          {errorMessage === 'invalidOrExpiredLink' ? (
            <p className="text-whiteText/80 text-sm first-letter:uppercase">
              {t('invalidOrExpiredLinkHint')}
            </p>
          ) : null}
          <LinkPrimary to="/login" title={t('sign in')} className="w-45" />
        </>
      ) : null}
    </div>
  );
}
