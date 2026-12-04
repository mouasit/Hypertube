import type {
  FieldErrors,
  ForgotPasswordInput,
  LoginInput,
  PublicUser,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from '../../../common/types/Auth.types';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Uploaded pictures are stored as a path on the server (`/uploads/...`), so they need the server's address.
export function toProfilePictureUrl(profilePicture: string | null): string | null {
  if (!profilePicture) return null;
  return profilePicture.startsWith('/') ? `${API_URL}${profilePicture}` : profilePicture;
}

export type RegisterResult =
  | { success: true; user: PublicUser }
  | { success: false; message: string; fieldErrors: FieldErrors };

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
    return { success: false, message: 'serverUnreachable', fieldErrors: {} };
  }
}

export type LoginResult =
  | { success: true; user: PublicUser }
  | { success: false; message: string; fieldErrors: FieldErrors };

export async function loginUser(input: LoginInput): Promise<LoginResult> {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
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

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const response = await fetch(`${API_URL}/auth/me`, { credentials: 'include' });
    if (!response.ok) return null;
    const data = await response.json();
    return data.user;
  } catch {
    return null;
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch(`${API_URL}/auth/logout`, { method: 'POST', credentials: 'include' });
  } catch {}
}

export type VerifyEmailResult = { success: true } | { success: false; message: string };

export async function verifyEmail(input: VerifyEmailInput): Promise<VerifyEmailResult> {
  try {
    const response = await fetch(`${API_URL}/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (response.ok) return { success: true };
    const data = await response.json();
    return { success: false, message: data?.message ?? 'somethingWentWrong' };
  } catch {
    return { success: false, message: 'serverUnreachable' };
  }
}

export type ResendVerificationResult = { success: true } | { success: false; message: string };

export async function resendVerificationEmail(
  input: ResendVerificationInput,
): Promise<ResendVerificationResult> {
  try {
    const response = await fetch(`${API_URL}/auth/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (response.ok) return { success: true };
    const data = await response.json();
    return { success: false, message: data?.message ?? 'somethingWentWrong' };
  } catch {
    return { success: false, message: 'serverUnreachable' };
  }
}

export type ForgotPasswordResult = { success: true } | { success: false; message: string };

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<ForgotPasswordResult> {
  try {
    const response = await fetch(`${API_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (response.ok) return { success: true };
    const data = await response.json();
    return { success: false, message: data?.message ?? 'somethingWentWrong' };
  } catch {
    return { success: false, message: 'serverUnreachable' };
  }
}

export type ResetPasswordResult =
  | { success: true }
  | { success: false; message: string; fieldErrors: FieldErrors };

export async function resetPassword(input: ResetPasswordInput): Promise<ResetPasswordResult> {
  try {
    const response = await fetch(`${API_URL}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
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
