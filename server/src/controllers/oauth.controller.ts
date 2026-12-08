import crypto from 'crypto';
import { Request, Response } from 'express';
import z from 'zod';
import { ApiClientModel } from '../models/ApiClient.model';
import { createAuthToken, hashToken } from '../services/authToken';

const ACCESS_TOKEN_LIFETIME_SECONDS = 60 * 60;

const TokenRequestSchema = z.object({
  grant_type: z.literal('client_credentials'),
  client_id: z.string().min(1),
  client_secret: z.string().min(1),
});

export async function createApiClient(req: Request, res: Response) {
  const clientId = crypto.randomBytes(16).toString('hex');
  const clientSecret = crypto.randomBytes(32).toString('hex');

  try {
    await ApiClientModel.findOneAndUpdate(
      { userId: req.user!._id },
      { clientId, clientSecretHash: hashToken(clientSecret) },
      { upsert: true },
    );
    return res.status(201).json({ client_id: clientId, client_secret: clientSecret });
  } catch (error) {
    console.error('create api client failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function createAccessToken(req: Request, res: Response) {
  const parsedBody = TokenRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ error: 'invalid_request' });
  }

  const { client_id, client_secret } = parsedBody.data;

  try {
    const apiClient = await ApiClientModel.findOne({
      clientId: client_id,
      clientSecretHash: hashToken(client_secret),
    });
    if (!apiClient) return res.status(401).json({ error: 'invalid_client' });

    const accessToken = await createAuthToken(
      apiClient.userId,
      'apiAccess',
      ACCESS_TOKEN_LIFETIME_SECONDS * 1000,
    );
    return res.status(200).json({
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_LIFETIME_SECONDS,
    });
  } catch (error) {
    console.error('create access token failed:', error);
    return res.status(500).json({ error: 'server_error' });
  }
}
