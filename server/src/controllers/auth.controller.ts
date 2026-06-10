import { Request, Response } from 'express';

export const login = (req: Request, res: Response) => {
  const { email, password } = req.body;

  return res.json({
    message: 'Login success',
    email,
  });
};

export const register = (req: Request, res: Response) => {
  return res.json({ message: 'Register success' });
};
