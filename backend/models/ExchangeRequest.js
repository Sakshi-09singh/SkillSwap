import mongoose from "mongoose";

const exchangeRequestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    offeringSkill: { type: String, required: true, trim: true, maxlength: 80 },
    wantedSkill: { type: String, required: true, trim: true, maxlength: 80 },
    message: { type: String, trim: true, maxlength: 500, default: "" },
    pendingPairKey: { type: String, select: false },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true }
);

exchangeRequestSchema.index({ requester: 1, recipient: 1, status: 1 });
exchangeRequestSchema.index(
  { pendingPairKey: 1 },
  { unique: true, partialFilterExpression: { pendingPairKey: { $type: "string" } } }
);

export default mongoose.model("ExchangeRequest", exchangeRequestSchema);
