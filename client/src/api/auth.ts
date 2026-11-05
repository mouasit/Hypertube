import type { FieldErrors, PublicUser, RegisterInput } from '../../../common/types/Auth.types';

// Set VITE_API_URL in client/.env to point at a server that is not the local
// one. The fallback keeps `npm run dev` working with no setup at all.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export type RegisterResult =
  | { success: true; user: PublicUser }
  | { success: false; message: string; fieldErrors: FieldErrors };

/**
 * The server answers with i18n keys rather than sentences, both in `message`
 * and inside `fieldErrors`, so the caller translates them like any other text.
 */
export async function registerUser(input: RegisterInput): Promise<RegisterResult> {
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data?.message ?? 'somethingWentWrong',
        fieldErrors: data?.fieldErrors ?? {},
      };
    }
    return { success: true, user: data.user };
  } catch {
    // fetch only rejects when the request never got an answer — server down,
    // DNS, CORS blocked. Anything the server actually replied is handled above.
    return { success: false, message: 'serverUnreachable', fieldErrors: {} };
  }
}
