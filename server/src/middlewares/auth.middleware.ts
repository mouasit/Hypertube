import { NextFunction, Request, Response } from 'express';
import { UserModel } from '../models/User.model';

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
