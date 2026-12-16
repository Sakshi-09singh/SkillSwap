import mongoose from "mongoose";

const userReportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: {
      type: String,
      enum: ["harassment", "spam", "inappropriate-content", "impersonation", "other"],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 1000, default: "" },
    status: { type: String, enum: ["pending", "reviewed", "resolved"], default: "pending" },
    moderationNote: { type: String, trim: true, maxlength: 1000, default: "" },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    moderatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userReportSchema.index({ reporter: 1, reportedUser: 1, status: 1 });

export default mongoose.model("UserReport", userReportSchema);
