import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    type: {
      type: String,
      enum: [
        "request_received",
        "request_accepted",
        "request_rejected",
        "message_received",
        "session_scheduled",
        "session_cancelled",
        "session_completed",
        "session_reminder",
        "review_received",
      ],
      required: true,
    },
    message: { type: String, required: true, maxlength: 240 },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
