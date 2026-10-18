import { LinkBack } from '@/components/layouts/Links';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ButtonPrimary } from '../components/layouts/Buttons';
import { DownloadImage } from '../components/layouts/DownloadImage';
import { Input } from '../components/layouts/Inputs';
import { isValidName, isValidUsername } from '../Helpers';

export default function EditProfile() {
  const { t } = useTranslation();
  const [profileImageBuffer, setProfileImageBuffer] = useState<string | undefined>();
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);

  const errorFirstNameMessage: string | null = isValidName(firstName, t);
  const errorLastNameMessage: string | null = isValidName(lastName, t);
  const errorUsernameMessage: string | null = isValidUsername(username, t);

  function handleSave() {
    setFormTrail(true);
    if (!errorFirstNameMessage && !errorLastNameMessage && !errorUsernameMessage) {
      console.info('profileImageBuffer:', profileImageBuffer);
      console.info('firstName:', firstName);
      console.info('lastName:', lastName);
      console.info('username:', username);
    }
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
      <DownloadImage imageBuffer={profileImageBuffer} setImageBuffer={setProfileImageBuffer} />
      <div className="flex flex-col gap-5">
        <Input
          label={t('firstName')}
          placeholder={t('enterYourFirstName')}
          setValue={setFirstName}
          errorMessage={errorFirstNameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('lastName')}
          placeholder={t('enterYourLastName')}
          setValue={setLastName}
          errorMessage={errorLastNameMessage}
          formTrail={formTrail}
        />
        <Input
          label={t('username')}
          placeholder={t('enterYourUsername')}
          setValue={setUsername}
          errorMessage={errorUsernameMessage}
          formTrail={formTrail}
        />
        <ButtonPrimary type="submit" title={t('saveChanges')} onClick={handleSave} />
      </div>
      <div className="mt-9 flex justify-center">
        <LinkBack to="/" title={t('backToWatchingMovies')} />
      </div>
    </form>
  );
}
