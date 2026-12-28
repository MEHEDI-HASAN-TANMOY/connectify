import { Schema, model } from "mongoose";

const schema = new Schema(
  {
    chat: { type: String, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    text: { type: String, required: true, maxlength: 2000 },
  },
  { timestamps: true },
);
schema.index({ chat: 1, createdAt: -1 });

export const Message = model("Message", schema);
