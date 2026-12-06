import { env } from '../config/env';

const FORTY_TWO_URL = 'https://api.intra.42.fr';

export function buildAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.FORTY_TWO_CLIENT_ID,
    redirect_uri: env.FORTY_TWO_CALLBACK_URL,
    response_type: 'code',
    scope: 'public',
    state,
  });
  return `${FORTY_TWO_URL}/oauth/authorize?${params}`;
}
