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

export function authorization42(req: Request, res: Response) {
  console.log('I got the request...');
  res.send('Done from backend ');

  // res.redirect(
  //   'https://api.intra.42.fr/oauth/authorize?client_id=u-s4t2ud-e56608c277aaf06137eb1761a9876bfd45f3e72b683c3671dcbc0b0820317f56&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Fauth%2Fcallback&response_type=code',
  // );
}

export function authorizated42(req: Request, res: Response) {
  const { code } = req.query;
  console.log('code:', code);
  // res.send('Authorization code received');
}
