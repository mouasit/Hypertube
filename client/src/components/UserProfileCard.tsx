import { Popover } from '@base-ui/react/popover';
import { toProfilePictureUrl } from '../api/auth';
import { commentAvatarSizePx } from '../constants';
import { controlBorderRadius } from '../ui.constants';
import { Avatar } from './Avatar';
import type { MovieComment } from '../api/comments';

export const userProfileCardHandle = Popover.createHandle<MovieComment>();

export function UserProfileCard() {
  return (
    <Popover.Root handle={userProfileCardHandle}>
      {({ payload: author }) => (
        <Popover.Portal>
          <Popover.Positioner
            side="right"
            align="start"
            sideOffset={8}
            alignOffset={({ positioner }) => (commentAvatarSizePx - positioner.height) / 2}
            collisionPadding={16}
            collisionAvoidance={{ side: 'none', align: 'shift' }}
            className="z-30"
          >
            <Popover.Popup
              className={`bg-blackDark border-grayBorder flex w-max max-w-[calc(100vw-2rem)] items-center gap-3 border px-3 py-2.5 shadow-2xl transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 ${controlBorderRadius}`}
            >
              {author ? (
                <>
                  <Avatar
                    pictureUrl={toProfilePictureUrl(author.authorProfilePicture)}
                    firstName={author.authorFirstName}
                    lastName={author.authorLastName}
                    alt={author.author}
                    variant="plain"
                    className="size-10 text-sm"
                  />
                  <div className="flex min-w-0 flex-col">
                    <Popover.Title className="font-bricolageGrotesque truncate text-sm font-semibold capitalize">
                      {author.authorFirstName} {author.authorLastName}
                    </Popover.Title>
                    <span className="font-geistMono text-grayText truncate text-xs">
                      @{author.author}
                    </span>
                  </div>
                </>
              ) : null}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      )}
    </Popover.Root>
  );
}
