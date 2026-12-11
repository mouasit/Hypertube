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

export type PostMovieCommentResult =
  | { success: true; comment: MovieComment }
  | { success: false; message: string };

export async function postMovieComment(
  movieId: string,
  comment: string,
): Promise<PostMovieCommentResult> {
  try {
    const response = await fetch(`${serverUrl}/comments`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment, movie_id: movieId }),
    });
    const data = await response.json();

    if (!response.ok) {
      return { success: false, message: data?.fieldErrors?.comment ?? 'somethingWentWrong' };
    }
    return { success: true, comment: MovieCommentSchema.parse(data) };
  } catch {
    return { success: false, message: 'somethingWentWrong' };
  }
}
