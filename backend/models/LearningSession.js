import mongoose from "mongoose";

const learningSessionSchema = new mongoose.Schema(
  {
    exchange: { type: mongoose.Schema.Types.ObjectId, ref: "ExchangeRequest", required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    startsAt: { type: Date, required: true },
    durationMinutes: { type: Number, enum: [30, 45, 60, 90], default: 60 },
    status: { type: String, enum: ["scheduled", "cancelled", "completed"], default: "scheduled" },
    reminderSentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

learningSessionSchema.index({ participants: 1, startsAt: 1, status: 1 });

export default mongoose.model("LearningSession", learningSessionSchema);
