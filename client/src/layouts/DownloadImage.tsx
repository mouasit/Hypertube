import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CameraIcon, PlusIcon } from '../components/Icons';

export function DownloadImage({
  imageBuffer,
  setImageBuffer,
}: {
  imageBuffer: string | undefined;
  setImageBuffer: React.Dispatch<React.SetStateAction<string | undefined>>;
}) {
  const { t } = useTranslation();
  const [errorImageMessage, setErrorImageMessage] = useState<string | null>(null);
  const inputFileRef = useRef<HTMLInputElement | null>(null);

  const KB = 1024;
  const MB = KB * 1024;
  const maxSize = 6 * MB;
  const extensionsAllowed: string[] = ['jpeg', 'jpg', 'png', 'webp'];

  function handleClickUploadImage() {
    inputFileRef?.current?.click();
  }

  const handleChangeFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > maxSize) {
        setErrorImageMessage(
          t('fileSizeExceedsLimit', { size: (file.size / MB).toFixed(2), max: maxSize / MB }),
        );
        setImageBuffer(undefined);
        return;
      }
      const extension = file.name.split('.').pop();
      if (!extension || !extensionsAllowed.includes(extension)) {
        setErrorImageMessage(t('extensionNotAllowed', { extension }));
        setImageBuffer(undefined);
        return;
      }

      const reader = new FileReader();

      reader.onloadend = () => {
        const bufferImage = String(reader.result);
        setImageBuffer(String(bufferImage));
        setErrorImageMessage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <input
        ref={inputFileRef}
        type="file"
        accept=".jpeg,.jpg,.png,.webp"
        className="hidden"
        onChange={handleChangeFile}
      />
      <div className="relative">
        <button
          type="button"
          className={`bg-blackLight hover:border-orangePrimary flex size-20 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dotted ${errorImageMessage ? 'border-redPrimary' : 'border-grayBorder'}`}
          onClick={handleClickUploadImage}
        >
          {imageBuffer ? (
            <img
              src={imageBuffer}
              alt="profile image"
              className="size-20 rounded-full object-cover"
            />
          ) : (
            <CameraIcon />
          )}
        </button>
        <div className="bg-orangePrimary absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full">
          <PlusIcon className="text-blackDark size-3" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <span className="first-letter:uppercase">{t('profilePicture')}</span>
        <span className="text-grayText text-xs first-letter:uppercase">
          {t('profilePictureHint')}
        </span>
        {errorImageMessage ? (
          <span className="text-redPrimary text-xs first-letter:uppercase">
            {errorImageMessage}
          </span>
        ) : null}
      </div>
    </div>
  );
}
