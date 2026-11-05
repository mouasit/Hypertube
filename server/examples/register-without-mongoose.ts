/**
 * `register`, written against the raw MongoDB driver instead of mongoose.
 *
 * This is a learning exercise, not part of the app — nothing imports it and no
 * route points at it. Compare it side by side with the real handler in
 * `src/controllers/auth.controller.ts`. Every block marked "MONGOOSE DID THIS"
 * is work the model was doing for you; everything else is identical in both
 * versions, which is the actual point: most of what looks like mongoose
 * ceremony is really MongoDB, zod, or your own design.
 *
 * Run it with:  npx tsx examples/register-without-mongoose.ts
 * (needs the Atlas IP whitelist sorted first, same as the server)
 */

import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { Collection, Db, MongoClient } from 'mongodb';
import { RegisterSchema } from '../../common/schema/Auth.schema';
import { FieldErrors, PublicUser } from '../../common/types/Auth.types';
import { User } from '../../common/types/User.types';
import { env } from '../src/config/env';

/**
 * The zod-inferred `User` still works here — the source of truth is the schema
 * in `common/`, not mongoose. The driver only adds `_id`, and the timestamps
 * that `{ timestamps: true }` used to add for us are now ours to declare.
 */
type UserDocument = User & {
  createdAt: Date;
  updatedAt: Date;
};

// ---------------------------------------------------------------------------
// Unchanged from the real controller — this is zod and your own design,
// nothing to do with which driver is underneath.
// ---------------------------------------------------------------------------

function toFieldErrors(error: import('zod').ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return fieldErrors;
}

/**
 * Byte for byte the same function as in the real controller. Code 11000 comes
 * from the MongoDB server itself, so dropping mongoose changes nothing here —
 * this was never mongoose's doing.
 */
function toDuplicateFieldErrors(error: unknown): FieldErrors | null {
  const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoError?.code !== 11000 || !mongoError.keyPattern) return null;

  const fieldErrors: FieldErrors = {};
  if ('usernameLower' in mongoError.keyPattern) fieldErrors.username = 'usernameAlreadyTaken';
  if ('emailLower' in mongoError.keyPattern) fieldErrors.email = 'emailAlreadyUsed';
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
}

// ---------------------------------------------------------------------------
// MONGOOSE DID THIS: `connectDB()` + `syncIndexes()`.
// Indexes only exist if something creates them. Mongoose read them off the
// schema; here you list them again, by hand, in a second place — and if this
// never runs, `unique` is not enforced and duplicate accounts get in silently.
// ---------------------------------------------------------------------------

async function ensureIndexes(users: Collection<UserDocument>): Promise<void> {
  await users.createIndex({ usernameLower: 1 }, { unique: true });
  await users.createIndex({ emailLower: 1 }, { unique: true });
  await users.createIndex(
    { 'identities.provider': 1, 'identities.providerUserId': 1 },
    { unique: true, partialFilterExpression: { 'identities.0': { $exists: true } } },
  );
}

// ---------------------------------------------------------------------------
// MONGOOSE DID THIS: the `toJSON` transform + `select: false`.
// The hash is a normal field now, returned by every query that does not
// exclude it, so keeping it out of responses is a rule you have to remember at
// every call site rather than a property of the model.
// ---------------------------------------------------------------------------

function toPublicUser(user: UserDocument & { _id: { toString(): string } }): PublicUser {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    emailVerified: user.emailVerified,
    profilePicture: user.profilePicture,
  };
}

export function makeRegisterHandler(db: Db) {
  const users = db.collection<UserDocument>('users');

  return async function register(req: Request, res: Response) {
    // Identical to the real controller: zod is the edge, always.
    const parsedBody = RegisterSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({
        message: 'validationFailed',
        fieldErrors: toFieldErrors(parsedBody.error),
      });
    }

    const { firstName, lastName, username, email, password } = parsedBody.data;

    try {
      // ---------------------------------------------------------------
      // MONGOOSE DID THIS: `pre('save')` hashing.
      // Forget this line in any one handler — register, password reset,
      // an admin tool — and that user's password is stored in plaintext.
      // The hook made it impossible to forget; here it is a habit.
      // ---------------------------------------------------------------
      const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

      // ---------------------------------------------------------------
      // MONGOOSE DID THIS: `pre('validate')` + `trim: true` + `default:`
      // + `{ timestamps: true }`. Four separate schema features collapse
      // into "remember to write these eight lines correctly, every time
      // you insert a user anywhere in the codebase".
      //
      // Also gone: `required`, `maxlength` and the `enum` on identities.
      // Zod covers the request path, but nothing now guards writes that
      // do not come from a request — the 42 OAuth flow, a seed script, a
      // migration. Mongoose validated those too.
      // ---------------------------------------------------------------
      const now = new Date();
      const document: UserDocument = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        usernameLower: username.trim().toLowerCase(),
        email: email.trim(),
        emailLower: email.trim().toLowerCase(),
        password: passwordHash,
        emailVerified: false,
        profilePicture: null,
        identities: [],
        createdAt: now,
        updatedAt: now,
      };

      // Same bet as the real controller: let the unique index be the
      // referee instead of a `findOne` check, because two simultaneous
      // registrations would both pass a check and both insert.
      const result = await users.insertOne(document);

      return res.status(201).json({
        user: toPublicUser({ ...document, _id: result.insertedId }),
      });
    } catch (error) {
      const duplicateFieldErrors = toDuplicateFieldErrors(error);
      if (duplicateFieldErrors) {
        return res.status(409).json({
          message: 'validationFailed',
          fieldErrors: duplicateFieldErrors,
        });
      }

      console.error('register failed:', error);
      return res.status(500).json({ message: 'somethingWentWrong' });
    }
  };
}

// ---------------------------------------------------------------------------
// A tiny harness so the file actually runs: it fakes one express request and
// prints what the handler answered. Register the same user twice to watch the
// 11000 path turn into a 409.
// ---------------------------------------------------------------------------

async function demo(): Promise<void> {
  const client = new MongoClient(env.MONGODB_URI);
  await client.connect();
  const db = client.db();
  console.log('🍃 connected to', db.databaseName, '(raw driver, no mongoose)');

  const users = db.collection<UserDocument>('users');
  await ensureIndexes(users);

  const register = makeRegisterHandler(db);

  const suffix = Date.now();
  const req = {
    body: {
      firstName: 'Ayoub',
      lastName: 'Afdel',
      username: `rawuser${suffix}`,
      email: `rawuser${suffix}@example.com`,
      password: 'secret1',
      confirmedPassword: 'secret1',
    },
  } as unknown as Request;

  // Minimal express `res` stand-in: enough to capture status + body.
  const makeRes = () => {
    let statusCode = 200;
    return {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(body: unknown) {
        console.log(`→ ${statusCode}`, JSON.stringify(body, null, 2));
        return this;
      },
    } as unknown as Response;
  };

  console.log('\nfirst insert:');
  await register(req, makeRes());

  console.log('\nsame username again (unique index fires):');
  await register(req, makeRes());

  await users.deleteMany({ usernameLower: `rawuser${suffix}` });
  console.log('\ncleaned up the demo user');
  await client.close();
}

if (require.main === module) {
  demo().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
