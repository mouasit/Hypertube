import { NAME_MAX, USERNAME_MAX } from '../../../common/schema/Fields.schema';
import type { Identity } from '../../../common/types/User.types';
import { UserDocument, UserModel } from '../models/User.model';

export type OAuthProfile = {
  providerUserId: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  profilePicture: string | null;
};

export async function findOrCreateOAuthUser(
  provider: Identity['provider'],
  profile: OAuthProfile,
): Promise<UserDocument> {
  const identity = { provider, providerUserId: profile.providerUserId };

  const linkedUser = await UserModel.findOne({ identities: { $elemMatch: identity } });
  if (linkedUser) return linkedUser;

  const sameEmailUser = await UserModel.findOne({ emailLower: profile.email.toLowerCase() });
  if (sameEmailUser) {
    sameEmailUser.identities.push(identity);
    sameEmailUser.emailVerified = true;
    return sameEmailUser.save();
  }

  return UserModel.create({
    username: await findFreeUsername(profile.username),
    email: profile.email,
    firstName: profile.firstName.slice(0, NAME_MAX),
    lastName: profile.lastName.slice(0, NAME_MAX),
    profilePicture: profile.profilePicture,
    emailVerified: true,
    identities: [identity],
  });
}

async function findFreeUsername(wantedUsername: string): Promise<string> {
  const base = wantedUsername.slice(0, USERNAME_MAX - 4);
  let candidate = base;
  let suffix = 1;

  while (await UserModel.exists({ usernameLower: candidate.toLowerCase() })) {
    candidate = `${base}${suffix}`;
    suffix++;
  }
  return candidate;
}
