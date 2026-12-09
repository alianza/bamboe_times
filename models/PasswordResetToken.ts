import { model, models, Schema, type Model } from 'mongoose';

export interface IPasswordResetToken {
  userId: string;
  /** SHA-256 of the token in the reset link */
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

const PasswordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    // MongoDB removes expired tokens automatically (TTL index)
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default (models?.PasswordResetToken as Model<IPasswordResetToken>) ||
  model<IPasswordResetToken>('PasswordResetToken', PasswordResetTokenSchema);
