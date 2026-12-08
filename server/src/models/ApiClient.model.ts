import { model, Schema, Types } from 'mongoose';

type ApiClient = {
  userId: Types.ObjectId;
  clientId: string;
  clientSecretHash: string;
};

const apiClientSchema = new Schema<ApiClient>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  clientId: { type: String, required: true, unique: true },
  clientSecretHash: { type: String, required: true },
});

export const ApiClientModel = model<ApiClient>('ApiClient', apiClientSchema);
