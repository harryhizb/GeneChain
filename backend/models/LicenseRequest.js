const mongoose = require("mongoose");

const licenseRequestSchema = new mongoose.Schema({
  tokenId: { type: Number, required: true },
  geneEditTitle: { type: String },
  ownerWallet: { type: String, lowercase: true },
  requesterWallet: { type: String, required: true, lowercase: true },
  requesterUsername: { type: String },
  purpose: { type: String, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  transactionHash: { type: String },
  requestedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date },
});

licenseRequestSchema.index({ tokenId: 1, requesterWallet: 1 }, { unique: true });

module.exports = mongoose.model("LicenseRequest", licenseRequestSchema);
