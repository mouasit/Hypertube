import z from 'zod';
import { serverUrl } from '../constants';

const MovieCommentSchema = z.object({
  id: z.string(),
  movieId: z.string(),
  authorId: z.string(),
  author: z.string(),
  authorFirstName: z.string(),
  authorLastName: z.string(),
  authorProfilePicture: z.string().nullable(),
  authorWatchedMoviesCount: z.number(),
  date: z.string(),
  content: z.string(),
});

export type MovieComment = z.infer<typeof MovieCommentSchema>;

export async function getMovieComments(movieId: string): Promise<MovieComment[]> {
  const response = await fetch(`${serverUrl}/movies/${movieId}/comments`, {
    credentials: 'include',
  });
  if (!response.ok) throw new Error(`get comments failed: ${response.status}`);

  const comments = z.array(MovieCommentSchema).parse(await response.json());
  return comments;
}

export async function postMovieComment(movieId: string, comment: string): Promise<MovieComment> {
  const response = await fetch(`${serverUrl}/comments`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comment, movie_id: movieId }),
  });
  if (!response.ok) throw new Error(`post comment failed: ${response.status}`);

  const savedComment = MovieCommentSchema.parse(await response.json());
  return savedComment;
}
