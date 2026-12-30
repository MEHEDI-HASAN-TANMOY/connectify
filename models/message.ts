
import { Schema, model } from "mongoose";

const schema = new Schema(
  {
    chat: { type: String, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    text: { type: String, required: true, maxlength: 2000 },

    // Message delivery and read status
    deliveredAt: { type: Date, default: null },
    seenAt: { type: Date, default: null },
  },
  { timestamps: true },
);

schema.index({ chat: 1, createdAt: -1 });

export const Message = model("Message", schema);
