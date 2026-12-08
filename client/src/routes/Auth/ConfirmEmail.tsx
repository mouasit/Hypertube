import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { getCurrentUser } from '../../api/auth';
import { confirmEmailChange } from '../../api/users';
import { LinkPrimary } from '../../components/layouts/Links';
import { AuthContext } from '../../context/AuthContextProvider';

type ConfirmStatus = 'confirming' | 'confirmed' | 'failed';

export default function ConfirmEmail() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { user, setUser } = useContext(AuthContext);
  const [status, setStatus] = useState<ConfirmStatus>('confirming');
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
    confirmEmailChange(token).then(async (result) => {
      if (!result.success) {
        setErrorMessage(result.message);
        setStatus('failed');
        return;
      }
      const currentUser = await getCurrentUser();
      if (currentUser) setUser(currentUser);
      setStatus('confirmed');
    });
  }, [searchParams, setUser]);

  const nextLink = user ? (
    <LinkPrimary to="/Settings" title={t('settings')} className="w-45" />
  ) : (
    <LinkPrimary to="/login" title={t('sign in')} className="w-45" />
  );

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex max-w-140 flex-col items-center gap-3 text-center">
        {status === 'confirming' ? (
          <p className="text-grayText first-letter:uppercase">{t('confirmingEmailChange')}</p>
        ) : null}
        {status === 'confirmed' ? (
          <>
            <h1 className="font-bricolageGrotesque text-2xl font-medium first-letter:uppercase">
              {t('emailChanged')}
            </h1>
            <p className="text-grayText mb-6 first-letter:uppercase">{t('emailChangedHint')}</p>
            {nextLink}
          </>
        ) : null}
        {status === 'failed' ? (
          <>
            <h1 className="font-bricolageGrotesque text-2xl font-medium first-letter:uppercase">
              {t(errorMessage)}
            </h1>
            {errorMessage === 'invalidOrExpiredLink' ? (
              <p className="text-grayText mb-6 first-letter:uppercase">
                {t('emailChangeLinkHint')}
              </p>
            ) : null}
            {nextLink}
          </>
        ) : null}
      </div>
    </div>
  );
}
