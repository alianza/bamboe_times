import 'server-only';
import type { ObjectId } from 'mongodb';
import dbConnect from './dbConnect';

/** A user in the "users" collection, managed by the Auth.js MongoDB adapter */
export type UserDoc = {
  _id: ObjectId;
  email: string;
  name?: string | null;
  image?: string | null;
  emailVerified?: Date | null;
  /** Only for users that sign in with email & password */
  passwordHash?: string;
};

export async function getUsersCollection() {
  return (await dbConnect()).connection.db!.collection<UserDoc>('users');
}

export const normalizeEmail = (email: unknown) =>
  String(email ?? '')
    .trim()
    .toLowerCase();
