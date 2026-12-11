import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import z from 'zod';
import { COMMENT_MAX, CommentModel } from '../models/Comment.model';
import { toFieldErrors } from '../utils/user';

const LATEST_COMMENTS_LIMIT = 50;
const commentAuthorFields = 'username firstName lastName profilePicture watchedMovies';

const commentField = z
  .string({ error: 'fieldRequired' })
  .trim()
  .min(1, 'fieldRequired')
  .max(COMMENT_MAX, 'fieldTooLong');

const CreateCommentSchema = z.object({
  comment: commentField,
  movie_id: z.string().regex(/^tt\d+$/, 'invalidMovieId'),
});

const UpdateCommentSchema = z.object({
  comment: commentField,
});

type CommentAuthor = {
  _id: unknown;
  username: string;
  firstName: string;
  lastName: string;
  profilePicture: string | null;
  watchedMovies: string[];
};

type CommentWithAuthor = {
  _id: unknown;
  movieId: string;
  content: string;
  createdAt: Date;
  userId: CommentAuthor;
};

function toApiComment(comment: CommentWithAuthor) {
  return {
    id: comment._id,
    movieId: comment.movieId,
    authorId: String(comment.userId._id),
    author: comment.userId.username,
    authorFirstName: comment.userId.firstName,
    authorLastName: comment.userId.lastName,
    authorProfilePicture: comment.userId.profilePicture,
    authorWatchedMoviesCount: comment.userId.watchedMovies.length,
    date: comment.createdAt,
    content: comment.content,
  };
}

function hasAuthor<T extends { userId: CommentAuthor | null }>(
  comment: T,
): comment is T & { userId: CommentAuthor } {
  return comment.userId !== null;
}

export async function getLatestComments(_req: Request, res: Response) {
  try {
    const comments = await CommentModel.find()
      .sort({ createdAt: -1 })
      .limit(LATEST_COMMENTS_LIMIT)
      .populate<{ userId: CommentAuthor | null }>('userId', commentAuthorFields);
    return res.status(200).json(comments.filter(hasAuthor).map(toApiComment));
  } catch (error) {
    console.error('get latest comments failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function getMovieComments(req: Request, res: Response) {
  try {
    const comments = await CommentModel.find({ movieId: String(req.params.id) })
      .sort({ createdAt: -1 })
      .populate<{ userId: CommentAuthor | null }>('userId', commentAuthorFields);
    return res.status(200).json(comments.filter(hasAuthor).map(toApiComment));
  } catch (error) {
    console.error('get movie comments failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function getComment(req: Request, res: Response) {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return res.status(404).json({ message: 'commentNotFound' });

  try {
    const comment = await CommentModel.findById(id).populate<{ userId: CommentAuthor | null }>(
      'userId',
      commentAuthorFields,
    );
    if (!comment || !hasAuthor(comment))
      return res.status(404).json({ message: 'commentNotFound' });

    return res.status(200).json(toApiComment(comment));
  } catch (error) {
    console.error('get comment failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function createComment(req: Request, res: Response) {
  const parsedBody = CreateCommentSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  try {
    const comment = await CommentModel.create({
      movieId: parsedBody.data.movie_id,
      userId: req.user!._id,
      content: parsedBody.data.comment,
    });
    return res.status(201).json(
      toApiComment({
        ...comment.toObject(),
        userId: {
          _id: req.user!._id,
          username: req.user!.username,
          firstName: req.user!.firstName,
          lastName: req.user!.lastName,
          profilePicture: req.user!.profilePicture,
          watchedMovies: req.user!.watchedMovies,
        },
      }),
    );
  } catch (error) {
    console.error('create comment failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function updateComment(req: Request, res: Response) {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return res.status(404).json({ message: 'commentNotFound' });

  const parsedBody = UpdateCommentSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  try {
    const comment = await CommentModel.findById(id);
    if (!comment) return res.status(404).json({ message: 'commentNotFound' });
    if (!comment.userId.equals(req.user!._id)) {
      return res.status(403).json({ message: 'forbidden' });
    }

    comment.content = parsedBody.data.comment;
    await comment.save();
    return res.status(200).json(
      toApiComment({
        ...comment.toObject(),
        userId: {
          _id: req.user!._id,
          username: req.user!.username,
          firstName: req.user!.firstName,
          lastName: req.user!.lastName,
          profilePicture: req.user!.profilePicture,
          watchedMovies: req.user!.watchedMovies,
        },
      }),
    );
  } catch (error) {
    console.error('update comment failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function deleteComment(req: Request, res: Response) {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return res.status(404).json({ message: 'commentNotFound' });

  try {
    const comment = await CommentModel.findById(id);
    if (!comment) return res.status(404).json({ message: 'commentNotFound' });
    if (!comment.userId.equals(req.user!._id)) {
      return res.status(403).json({ message: 'forbidden' });
    }

    await comment.deleteOne();
    return res.status(204).end();
  } catch (error) {
    console.error('delete comment failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}
