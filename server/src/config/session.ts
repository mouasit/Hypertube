import { MongoStore } from 'connect-mongo';
import session from 'express-session';
import mongoose from 'mongoose';
import { env } from './env';

export const SESSION_COOKIE_NAME = 'hypertube.sid';
export const SESSIONS_COLLECTION = 'sessions';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  store: MongoStore.create({
    clientPromise: mongoose.connection.asPromise().then((connection) => connection.getClient()),
    collectionName: SESSIONS_COLLECTION,
    ttl: SESSION_MAX_AGE_MS / 1000,
  }),
  cookie: {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE_MS,
  },
});
