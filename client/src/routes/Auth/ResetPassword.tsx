import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/auth';
import { LockIcon } from '../../components/Icons';
import { ButtonPrimary } from '../../components/layouts/Buttons';
import { InputPasswordWithIcon } from '../../components/layouts/Inputs';
import { LinkBack } from '../../components/layouts/Links';
import { isValidConfirmedPassword, isValidPassword } from '../../Helpers';

export default function ResetPassword() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState<string>('');
  const [confirmedPassword, setConfirmedPassword] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
  const [isLinkInvalid, setIsLinkInvalid] = useState<boolean>(false);
  const [isPasswordChanged, setIsPasswordChanged] = useState<boolean>(false);

  const token: string | null = searchParams.get('token');
  const errorPasswordMessage: string | null = isValidPassword(password, t);
  const errorConfirmedPasswordMessage: string | null = isValidConfirmedPassword({
    password,
    confirmedPassword,
    t,
  });

  function handleChangePassword(value: string) {
    setPassword(value);
    setServerErrorMessage(null);
  }

  function handleChangeConfirmedPassword(value: string) {
    setConfirmedPassword(value);
    setServerErrorMessage(null);
  }

  async function handleClickSaveNewPassword() {
    setFormTrail(true);
    if (!token || errorPasswordMessage || errorConfirmedPasswordMessage || isSubmitting) return;

    setIsSubmitting(true);
    const result = await resetPassword({ token, password, confirmedPassword });
    setIsSubmitting(false);

    if (result.success) {
      setIsPasswordChanged(true);
      return;
    }
    if (result.message === 'invalidOrExpiredLink') {
      setIsLinkInvalid(true);
      return;
    }
    setServerErrorMessage(t(result.message));
  }

  if (isPasswordChanged) {
    return (
      <div className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('passwordChanged')}
        </h1>
        <p className="text-whiteText/80 text-sm first-letter:uppercase">
          {t('passwordChangedHint')}
        </p>
        <div className="mt-9 flex justify-center">
          <LinkBack to="/login" title={t('backToSignIn')} />
        </div>
      </div>
    );
  }
  if (!token || isLinkInvalid) {
    return (
      <div className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('invalidOrExpiredLink')}
        </h1>
        <div className="mt-9 flex justify-center">
          <LinkBack to="/ForgetPassword" title={t('requestNewResetLink')} />
        </div>
      </div>
    );
  }
  return (
    <form className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('chooseNewPassword')}
        </h1>
        <h2 className="text-grayText text-sm first-letter:uppercase">
          {t('chooseNewPasswordHint')}
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        <InputPasswordWithIcon
          label={t('newPassword')}
          placeholder={t('enterNewPassword')}
          icon={<LockIcon className="size-4" />}
          setValue={handleChangePassword}
          errorMessage={errorPasswordMessage}
          formTrail={formTrail}
        />
        <InputPasswordWithIcon
          label={t('confirmPassword')}
          placeholder={t('confirmYourPassword')}
          icon={<LockIcon className="size-4" />}
          setValue={handleChangeConfirmedPassword}
          errorMessage={errorConfirmedPasswordMessage}
          formTrail={formTrail}
        />
        {serverErrorMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {serverErrorMessage}
          </span>
        ) : null}
        <ButtonPrimary
          type="submit"
          title={t('saveNewPassword')}
          isLoading={isSubmitting}
          onClick={handleClickSaveNewPassword}
        />
      </div>
    </form>
  );
}
