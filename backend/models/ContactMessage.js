const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema({
  senderWallet: { type: String, lowercase: true },
  senderEmail: { type: String },
  senderName: { type: String },
  subject: { type: String },
  message: { type: String, required: true },
  type: { type: String, enum: ["ai_question", "admin_contact"], default: "admin_contact" },
  ruleResponse: { type: String },
  adminReply: { type: String },
  repliedBy: { type: String },
  repliedAt: { type: Date },
  status: { type: String, enum: ["open", "answered", "closed"], default: "open" },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("ContactMessage", contactMessageSchema);
