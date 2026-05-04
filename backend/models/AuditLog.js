const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  action: { type: String },
  actorWallet: { type: String },
  actorRole: { type: String },
  targetTokenId: { type: Number },
  targetGeneEditId: { type: String },
  note: { type: String },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model("AuditLog", auditLogSchema);
