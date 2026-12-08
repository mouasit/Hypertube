import { serverUrl } from '../constants';

export type ApiCredentials = { clientId: string; clientSecret: string };

export type CreateApiCredentialsResult =
  | { success: true; credentials: ApiCredentials }
  | { success: false; message: string };

export async function createApiCredentials(): Promise<CreateApiCredentialsResult> {
  try {
    const response = await fetch(`${serverUrl}/api/clients`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) return { success: false, message: 'somethingWentWrong' };

    const data = await response.json();
    return {
      success: true,
      credentials: { clientId: data.client_id, clientSecret: data.client_secret },
    };
  } catch {
    return { success: false, message: 'serverUnreachable' };
  }
}
