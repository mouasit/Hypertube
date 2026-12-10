import { LinkBack } from '@/components/layouts/Links';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toProfilePictureUrl } from '../api/auth';
import { updateProfile } from '../api/users';
import { ButtonPrimary } from '../components/layouts/Buttons';
import { DownloadImage } from '../components/layouts/DownloadImage';
import { Input } from '../components/layouts/Inputs';
import { Toast } from '../components/Toast';
import { AuthContext } from '../context/AuthContextProvider';
import { isValidName, isValidUsername } from '../Helpers';
import type { FieldErrors, PublicUser } from '../../../common/types/Auth.types';

export default function EditProfile() {
  const { user } = useContext(AuthContext);
  if (user) return <EditProfileForm user={user} />;
}

function EditProfileForm({ user }: { user: PublicUser }) {
  const { t } = useTranslation();
  const { setUser } = useContext(AuthContext);
  const currentPictureUrl: string | undefined =
    toProfilePictureUrl(user.profilePicture) ?? undefined;
  const [profileImage, setProfileImage] = useState<string | undefined>(currentPictureUrl);
  const [firstName, setFirstName] = useState<string>(user.firstName);
  const [lastName, setLastName] = useState<string>(user.lastName);
  const [username, setUsername] = useState<string>(user.username);
  const [formTrail, setFormTrail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverFieldErrors, setServerFieldErrors] = useState<FieldErrors>({});
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [toastKey, setToastKey] = useState<number>(0);

  function clearServerFeedback() {
    setServerFieldErrors({});
    setServerErrorMessage(null);
    setIsSaved(false);
  }

  function translateServerError(field: string): string | null {
    const errorKey = serverFieldErrors[field];
    return errorKey ? t(errorKey) : null;
  }

  const errorFirstNameMessage: string | null =
    isValidName(firstName, t) ?? translateServerError('firstName');
  const errorLastNameMessage: string | null =
    isValidName(lastName, t) ?? translateServerError('lastName');
  const errorUsernameMessage: string | null =
    isValidUsername(username, t) ?? translateServerError('username');
  const errorProfilePictureMessage: string | null = translateServerError('profilePicture');

  function handleChangeProfileImage(value: string | undefined) {
    setProfileImage(value ?? currentPictureUrl);
    clearServerFeedback();
  }

  function handleChangeFirstName(value: string) {
    setFirstName(value);
    clearServerFeedback();
  }

  function handleChangeLastName(value: string) {
    setLastName(value);
    clearServerFeedback();
  }

  function handleChangeUsername(value: string) {
    setUsername(value);
    clearServerFeedback();
  }

  async function handleClickSave() {
    setFormTrail(true);
    if (errorFirstNameMessage || errorLastNameMessage || errorUsernameMessage || isSubmitting)
      return;

    setIsSubmitting(true);
    const isNewPicture: boolean = profileImage?.startsWith('data:') ?? false;
    const result = await updateProfile(user.id, {
      firstName,
      lastName,
      username,
      profilePicture: isNewPicture ? profileImage : undefined,
    });
    setIsSubmitting(false);

    if (!result.success) {
      setServerFieldErrors(result.fieldErrors);
      setServerErrorMessage(Object.keys(result.fieldErrors).length > 0 ? null : t(result.message));
      return;
    }
    setUser(result.user);
    setIsSaved(true);
    setToastKey((key) => key + 1);
  }

  function handleCloseToast() {
    setIsSaved(false);
  }

  return (
    <form className="mx-auto my-8 flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl first-letter:uppercase">
          {t('editProfile')}
        </h1>
        <h2 className="text-grayText text-sm first-letter:uppercase">
          {t('updateYourProfileDetails')}
        </h2>
      </div>
      <div className="flex flex-col gap-2">
        <DownloadImage imageBuffer={profileImage} setImageBuffer={handleChangeProfileImage} />
        {errorProfilePictureMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {errorProfilePictureMessage}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-5">
        <Input
          label={t('firstName')}
          placeholder={t('enterYourFirstName')}
          value={firstName}
          setValue={handleChangeFirstName}
          errorMessage={errorFirstNameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('lastName')}
          placeholder={t('enterYourLastName')}
          value={lastName}
          setValue={handleChangeLastName}
          errorMessage={errorLastNameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('username')}
          placeholder={t('enterYourUsername')}
          value={username}
          setValue={handleChangeUsername}
          errorMessage={errorUsernameMessage}
          formTrail={formTrail}
        />
        {serverErrorMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {serverErrorMessage}
          </span>
        ) : null}
        {isSaved ? (
          <Toast key={toastKey} message={t('profileUpdated')} onClose={handleCloseToast} />
        ) : null}
        <ButtonPrimary
          type="submit"
          title={t('saveChanges')}
          isLoading={isSubmitting}
          onClick={handleClickSave}
        />
      </div>
      <div className="mt-9 flex justify-center">
        <LinkBack to="/" title={t('backToWatchingMovies')} />
      </div>
    </form>
  );
}
