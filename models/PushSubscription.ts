import { model, models, Schema, type Model } from 'mongoose';

interface IPushSubscription {
  _id: string;
  userId: string;
  endpoint: string;
  keys: { auth: string; p256dh: string };
}

const schema = new Schema<IPushSubscription>({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  endpoint: { type: String, required: true },
  keys: {
    auth: { type: String, required: true },
    p256dh: { type: String, required: true },
  },
});

export default (models.PushSubscription as Model<IPushSubscription> | undefined) ??
  model<IPushSubscription>('PushSubscription', schema);
