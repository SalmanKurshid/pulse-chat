import { Schema, model, type InferSchemaType } from 'mongoose';

const messageSchema = new Schema(
  {
    channel: {
      type: Schema.Types.ObjectId,
      ref: 'Channel',
      required: true,
      index: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  { timestamps: true }
);

// Efficient pagination of a channel's history, newest first.
messageSchema.index({ channel: 1, createdAt: -1 });

messageSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret: Record<string, unknown>) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export type MessageAttrs = InferSchemaType<typeof messageSchema>;

export const Message = model('Message', messageSchema);
