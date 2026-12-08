import { NextFunction, Request, Response } from 'express';
import { UserModel } from '../models/User.model';
import { findAuthTokenUserId } from '../services/authToken';

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ message: 'unauthorized' });

  try {
    const user = await UserModel.findById(userId);
    if (!user) return res.status(401).json({ message: 'unauthorized' });

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireApiAuth = async (req: Request, res: Response, next: NextFunction) => {
  const authorizationHeader = req.headers.authorization;
  if (!authorizationHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'invalid_token' });
  }
  const accessToken = authorizationHeader.slice('Bearer '.length);

  try {
    const userId = await findAuthTokenUserId(accessToken, 'apiAccess');
    if (!userId) return res.status(401).json({ error: 'invalid_token' });

    const user = await UserModel.findById(userId);
    if (!user) return res.status(401).json({ error: 'invalid_token' });

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
