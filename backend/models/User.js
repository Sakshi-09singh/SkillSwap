import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      select: false,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    education: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "",
    },
    profession: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "",
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    skillsToTeach: {
      type: [{
        name: { type: String, required: true, trim: true, maxlength: 80 },
        category: { type: String, required: true, trim: true },
        level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
      }],
      default: [],
    },
    skillsToLearn: {
      type: [{
        name: { type: String, required: true, trim: true, maxlength: 80 },
        category: { type: String, required: true, trim: true },
        level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
      }],
      default: [],
    },
    availability: {
      type: [{
        day: { type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], required: true },
        startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
        endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
      }],
      default: [],
    },
    learningPreferences: {
      format: { type: String, enum: ["online", "in-person", "either"], default: "either" },
      languages: { type: [String], default: [] },
      sessionDurationMinutes: { type: Number, enum: [30, 45, 60, 90], default: 60 },
      timeZone: { type: String, trim: true, maxlength: 60, default: "UTC" },
    },
    notificationPreferences: {
      exchangeUpdates: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      sessions: { type: Boolean, default: true },
      reviews: { type: Boolean, default: true },
    },
    sessionVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword() {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
