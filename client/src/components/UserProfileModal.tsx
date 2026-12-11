import { Dialog } from '@base-ui/react/dialog';
import { useTranslation } from 'react-i18next';
import { toProfilePictureUrl } from '../api/auth';
import { controlBorderRadius } from '../ui.constants';
import { Avatar } from './Avatar';
import { CloseIcon } from './Icons';
import type { MovieComment } from '../api/comments';

type UserProfileModalProps = {
  author: MovieComment | null;
  onClose: () => void;
};

export function UserProfileModal({ author, onClose }: UserProfileModalProps) {
  const { t } = useTranslation();

  return (
    <Dialog.Root
      open={author !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" />
        <Dialog.Popup
          className={`bg-blackLight border-grayBorder fixed top-1/2 left-1/2 z-50 flex w-[min(20rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5 border p-6 ${controlBorderRadius}`}
        >
          <Dialog.Close
            aria-label={t('close')}
            className="text-grayText hover:text-whiteText absolute top-3 right-3 flex size-8 items-center justify-center rounded-full transition-colors hover:bg-white/10"
          >
            <CloseIcon className="size-4 text-inherit" />
          </Dialog.Close>
          {author ? (
            <>
              <Avatar
                pictureUrl={toProfilePictureUrl(author.authorProfilePicture)}
                firstName={author.authorFirstName}
                lastName={author.authorLastName}
                alt={author.author}
                className="size-20 text-2xl"
              />
              <div className="flex flex-col items-center gap-1 text-center">
                <Dialog.Title className="font-bricolageGrotesque text-xl break-all">
                  {author.authorFirstName} {author.authorLastName}
                </Dialog.Title>
                <span className="font-geistMono text-grayText text-sm break-all">
                  @{author.author}
                </span>
              </div>
              <div
                className={`border-grayBorder flex w-full flex-col items-center gap-1 border py-3 ${controlBorderRadius}`}
              >
                <span className="font-geistMono text-orangePrimary text-2xl">
                  {author.authorWatchedMoviesCount}
                </span>
                <span className="font-geistMono text-grayText text-xs uppercase">
                  {t('watchedMovies')}
                </span>
              </div>
            </>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
