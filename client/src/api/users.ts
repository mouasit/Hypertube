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

export type RequestEmailChangeResult =
  | { success: true }
  | { success: false; message: string; fieldErrors: FieldErrors };

export async function requestEmailChange(email: string): Promise<RequestEmailChangeResult> {
  try {
    const response = await fetch(`${serverUrl}/users/me/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    });
    if (response.ok) return { success: true };
    const data = await response.json();
    return {
      success: false,
      message: data?.message ?? 'somethingWentWrong',
      fieldErrors: data?.fieldErrors ?? {},
    };
  } catch {
    return { success: false, message: 'serverUnreachable', fieldErrors: {} };
  }
}

export type ConfirmEmailChangeResult = { success: true } | { success: false; message: string };

export async function confirmEmailChange(token: string): Promise<ConfirmEmailChangeResult> {
  try {
    const response = await fetch(`${serverUrl}/users/email/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token }),
    });
    if (response.ok) return { success: true };
    const data = await response.json();
    return {
      success: false,
      message: data?.fieldErrors?.email ?? data?.message ?? 'somethingWentWrong',
    };
  } catch {
    return { success: false, message: 'serverUnreachable' };
  }
}
