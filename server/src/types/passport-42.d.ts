declare module 'passport-42' {
  import { Strategy as PassportStrategy } from 'passport';

  type FortyTwoStrategyOptions = {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    state: boolean;
  };

  type FortyTwoPassportProfile = {
    _json: unknown; // the raw answer of https://api.intra.42.fr/v2/me
  };

  type VerifyDone = (error: unknown, user?: Express.User | false) => void;

  type FortyTwoVerify = (
    accessToken: string,
    refreshToken: string,
    profile: FortyTwoPassportProfile,
    done: VerifyDone,
  ) => void;

  export class Strategy extends PassportStrategy {
    constructor(options: FortyTwoStrategyOptions, verify: FortyTwoVerify);
  }
}
