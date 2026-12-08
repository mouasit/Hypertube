import { MongoStore } from 'connect-mongo';
import session from 'express-session';
import mongoose from 'mongoose';
import { sessionCookieName, sessionMaxAgeMs, sessionsCollection } from '../constants';
import { env } from './env';

export const sessionMiddleware = session({
  name: sessionCookieName,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  store: MongoStore.create({
    clientPromise: mongoose.connection.asPromise().then((connection) => connection.getClient()),
    collectionName: sessionsCollection,
    ttl: sessionMaxAgeMs / 1000,
  }),
  cookie: {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: sessionMaxAgeMs,
  },
});
