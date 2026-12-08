import { serverUrl } from '../constants';
import type { FieldErrors, PublicUser } from '../../../common/types/Auth.types';
import type { UpdateProfileInput } from '../../../common/types/User.types';

export type UpdateProfileResult =
  | { success: true; user: PublicUser }
  | { success: false; message: string; fieldErrors: FieldErrors };

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<UpdateProfileResult> {
  try {
    const response = await fetch(`${serverUrl}/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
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
    return { success: false, message: 'serverUnreachable', fieldErrors: {} };
  }
}
