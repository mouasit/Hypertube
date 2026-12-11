import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toProfilePictureUrl } from '../api/auth';
import { getMovieComments, postMovieComment } from '../api/comments';
import { AuthContext } from '../context/AuthContextProvider';
import { controlBorderRadius } from '../ui.constants';
import { Avatar } from './Avatar';
import { ArrowRightIcon } from './Icons';
import { ButtonWithIconPrimary } from './layouts/Buttons';
import { UserProfileModal } from './UserProfileModal';
import type { MovieComment } from '../api/comments';
import type { ChangeEvent } from 'react';

type MovieCommentsProps = {
  movieId: string;
};

export function MovieComments({ movieId }: MovieCommentsProps) {
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();
  const [comments, setComments] = useState<MovieComment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState<boolean>(true);
  const [newComment, setNewComment] = useState<string>('');
  const [isPostingComment, setIsPostingComment] = useState<boolean>(false);
  const [selectedAuthor, setSelectedAuthor] = useState<MovieComment | null>(null);

  const isNewCommentEmpty: boolean = newComment.trim() === '';

  function handleChangeNewComment(event: ChangeEvent<HTMLTextAreaElement>) {
    setNewComment(event.target.value);
  }

  function handleCloseUserProfile() {
    setSelectedAuthor(null);
  }

  async function handleClickPostComment() {
    if (isNewCommentEmpty || isPostingComment) return;
    setIsPostingComment(true);
    try {
      const savedComment: MovieComment = await postMovieComment(movieId, newComment);
      setComments((currentComments) => [savedComment, ...currentComments]);
      setNewComment('');
    } catch (error) {
      console.error(error);
    } finally {
      setIsPostingComment(false);
    }
  }

  useEffect(() => {
    let isCurrentMovie: boolean = true;
    setIsLoadingComments(true);
    getMovieComments(movieId)
      .then((movieComments) => {
        if (isCurrentMovie) setComments(movieComments);
      })
      .catch((error) => {
        console.error(error);
        if (isCurrentMovie) setComments([]);
      })
      .finally(() => {
        if (isCurrentMovie) setIsLoadingComments(false);
      });
    return () => {
      isCurrentMovie = false;
    };
  }, [movieId]);

  return (
    <section className="flex w-full flex-col gap-6 pb-6 min-[120rem]:w-1/2">
      <h2 className="font-geistMono text-grayText text-sm uppercase">
        {t('comments')}
        {isLoadingComments ? null : ` · ${comments.length}`}
      </h2>
      {isLoadingComments ? (
        <CommentsSkeleton />
      ) : (
        <>
          {user ? (
            <div className="flex gap-4">
              <Avatar
                pictureUrl={toProfilePictureUrl(user.profilePicture)}
                firstName={user.firstName}
                lastName={user.lastName}
                alt={user.username}
                className="size-10 text-sm"
              />
              <div className="flex flex-1 flex-col items-end gap-3">
                <textarea
                  value={newComment}
                  onChange={handleChangeNewComment}
                  maxLength={1000}
                  rows={3}
                  placeholder={t('shareYourThoughts')}
                  className={`placeholder:text-grayDark bg-blackLight border-grayBorder w-full resize-none border px-4 py-3 text-sm outline-none placeholder:text-sm ${controlBorderRadius}`}
                />
                <ButtonWithIconPrimary
                  title={t('post')}
                  icon={<ArrowRightIcon className="text-blackText size-4" />}
                  disabled={isNewCommentEmpty || isPostingComment}
                  className="h-10 w-fit px-5 text-sm"
                  onClick={handleClickPostComment}
                />
              </div>
            </div>
          ) : null}
          <ul className="flex flex-col gap-6">
            {comments.map((comment) => (
              <li key={comment.id} className="flex gap-4">
                {comment.authorId === user?.id ? (
                  <Avatar
                    pictureUrl={toProfilePictureUrl(comment.authorProfilePicture)}
                    firstName={comment.authorFirstName}
                    lastName={comment.authorLastName}
                    alt={comment.author}
                    className="size-10 text-sm"
                  />
                ) : (
                  <button
                    type="button"
                    aria-label={comment.author}
                    className="h-fit shrink-0 rounded-full"
                    onClick={() => setSelectedAuthor(comment)}
                  >
                    <Avatar
                      pictureUrl={toProfilePictureUrl(comment.authorProfilePicture)}
                      firstName={comment.authorFirstName}
                      lastName={comment.authorLastName}
                      alt={comment.author}
                      className="size-10 text-sm"
                    />
                  </button>
                )}
                <div className="flex min-w-0 flex-col items-start gap-1">
                  {comment.authorId === user?.id ? (
                    <span className="text-whiteText text-sm font-semibold">{comment.author}</span>
                  ) : (
                    <button
                      type="button"
                      className="text-whiteText hover:text-orangePrimary text-sm font-semibold transition-colors"
                      onClick={() => setSelectedAuthor(comment)}
                    >
                      {comment.author}
                    </button>
                  )}
                  <p className="text-whiteText/80 text-sm break-words whitespace-pre-line">
                    {comment.content}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <UserProfileModal author={selectedAuthor} onClose={handleCloseUserProfile} />
    </section>
  );
}

function CommentsSkeleton() {
  const rows = Array.from({ length: 3 });
  return (
    <div className="flex flex-col gap-6">
      {rows.map((_, index) => (
        <div key={index} className="flex gap-4">
          <div className="size-10 shrink-0 animate-pulse rounded-full bg-gray-600" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-3 w-32 animate-pulse rounded-full bg-gray-600" />
            <div className="h-3 w-full animate-pulse rounded-full bg-gray-600" />
            <div className="h-3 w-2/3 animate-pulse rounded-full bg-gray-600" />
          </div>
        </div>
      ))}
    </div>
  );
}
