import { model, Schema, Types } from 'mongoose';

export const COMMENT_MAX = 1000;

type Comment = {
  movieId: string;
  userId: Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

const commentSchema = new Schema<Comment>(
  {
    movieId: { type: String, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: COMMENT_MAX },
  },
  { timestamps: true },
);

export const CommentModel = model<Comment>('Comment', commentSchema);
