const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  walletAddress: { type: String, unique: true, lowercase: true, trim: true },
  email: { type: String },
  username: { type: String },
  role: { type: String, enum: ["researcher", "reviewer", "admin"], default: "researcher" },
  profilePicture: { type: String },
  institution: { type: String },
  bio: { type: String },
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date },
  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("User", userSchema);
