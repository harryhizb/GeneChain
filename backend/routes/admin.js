const express = require("express");
const GeneEdit = require("../models/GeneEdit");
const RegistrationLicense = require("../models/RegistrationLicense");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { verifyAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/gene-edits", verifyAdmin, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(parseInt(req.query.limit || "20", 10), 100);
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.license) query.licenseType = req.query.license;
    const [items, total] = await Promise.all([
      GeneEdit.find(query).sort({ submittedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      GeneEdit.countDocuments(query),
    ]);
    res.json({ items, geneEdits: items, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    next(err);
  }
});

router.patch("/gene-edits/:id/approve", verifyAdmin, async (req, res, next) => {
  try {
    const edit = await GeneEdit.findById(req.params.id);
    if (!edit) return res.status(404).json({ error: "Gene edit not found." });
    if (edit.status !== "pending_review") return res.status(409).json({ error: "Only pending submissions can be approved." });
    if (!edit.tokenId || !edit.transactionHash) {
      return res.status(409).json({
        error: "This submission has not been minted by the researcher yet. Ask the researcher to resubmit so MetaMask can create the Sepolia transaction before admin approval.",
      });
    }
    edit.status = "approved";
    edit.contractAddress = edit.contractAddress || process.env.CONTRACT_ADDRESS;
    edit.reviewedBy = req.admin.email;
    edit.reviewedAt = new Date();
    await edit.save();
    const registrationLicense = await RegistrationLicense.findOneAndUpdate(
      { geneEditId: edit._id },
      {
        $set: {
          tokenId: edit.tokenId,
          transactionHash: edit.transactionHash,
          contractAddress: edit.contractAddress,
          title: edit.title,
          ownerWallet: edit.authorWallet,
          ownerUsername: edit.authorUsername,
          licenseType: edit.licenseType,
          customLicenseText: edit.customLicenseText,
          status: "verified",
          verificationNote: req.body.note || "Approved by admin.",
          verifiedBy: req.admin.email,
          verifiedAt: new Date(),
          certificateNumber: `GC-${new Date().getFullYear()}-${String(edit.tokenId || edit._id).slice(-8).toUpperCase()}`,
        },
        $setOnInsert: { geneEditId: edit._id },
        $push: {
          provenance: {
            action: "license_verified",
            actor: req.admin.email,
            actorRole: "admin",
            note: req.body.note || "Registration license verified after admin approval.",
            transactionHash: edit.transactionHash,
            timestamp: new Date(),
          },
        },
      },
      { new: true, upsert: true }
    );
    await AuditLog.create({
      action: "approved",
      actorWallet: req.admin.email,
      actorRole: "admin",
      targetTokenId: edit.tokenId,
      targetGeneEditId: edit._id.toString(),
      note: req.body.note || "Approved by admin after researcher-paid Sepolia mint",
    });
    console.log(`[notification] Gene edit approved: ${edit.title} token=${edit.tokenId}`);
    res.json({ tokenId: edit.tokenId, transactionHash: edit.transactionHash, status: "approved", geneEdit: edit, registrationLicense });
  } catch (err) {
    next(err);
  }
});

router.patch("/gene-edits/:id/reject", verifyAdmin, async (req, res, next) => {
  try {
    const edit = await GeneEdit.findById(req.params.id);
    if (!edit) return res.status(404).json({ error: "Gene edit not found." });
    edit.status = "rejected";
    edit.adminReviewNote = req.body.reason || "Rejected by admin.";
    edit.reviewedBy = req.admin.email;
    edit.reviewedAt = new Date();
    await edit.save();
    const registrationLicense = await RegistrationLicense.findOneAndUpdate(
      { geneEditId: edit._id },
      {
        $set: {
          title: edit.title,
          ownerWallet: edit.authorWallet,
          ownerUsername: edit.authorUsername,
          licenseType: edit.licenseType,
          customLicenseText: edit.customLicenseText,
          tokenId: edit.tokenId,
          transactionHash: edit.transactionHash,
          contractAddress: edit.contractAddress,
          status: "rejected",
          verificationNote: edit.adminReviewNote,
          rejectedBy: req.admin.email,
          rejectedAt: new Date(),
        },
        $setOnInsert: { geneEditId: edit._id },
        $push: {
          provenance: {
            action: "license_rejected",
            actor: req.admin.email,
            actorRole: "admin",
            note: edit.adminReviewNote,
            transactionHash: edit.transactionHash,
            timestamp: new Date(),
          },
        },
      },
      { new: true, upsert: true }
    );
    await AuditLog.create({ action: "rejected", actorWallet: req.admin.email, actorRole: "admin", targetGeneEditId: edit._id.toString(), note: edit.adminReviewNote });
    res.json({ status: "rejected", geneEdit: edit, registrationLicense });
  } catch (err) {
    next(err);
  }
});

router.patch("/gene-edits/:id/flag", verifyAdmin, async (req, res, next) => {
  try {
    const edit = await GeneEdit.findById(req.params.id);
    if (!edit) return res.status(404).json({ error: "Gene edit not found." });
    const flag = req.body.isFlagged ?? !edit.isFlagged;
    edit.isFlagged = flag;
    edit.status = flag ? "flagged" : "approved";
    edit.flagReason = flag ? (req.body.reason || "Flagged by admin.") : undefined;
    edit.flaggedBy = flag ? req.admin.email : undefined;
    await edit.save();
    await RegistrationLicense.findOneAndUpdate(
      { geneEditId: edit._id },
      {
        $set: { status: flag ? "flagged" : "verified", verificationNote: flag ? edit.flagReason : "Flag removed by admin." },
        $push: {
          provenance: {
            action: flag ? "license_flagged" : "license_unflagged",
            actor: req.admin.email,
            actorRole: "admin",
            note: flag ? edit.flagReason : "Flag removed by admin.",
            timestamp: new Date(),
          },
        },
      }
    );
    await AuditLog.create({ action: flag ? "flagged" : "unflagged", actorWallet: req.admin.email, actorRole: "admin", targetTokenId: edit.tokenId, targetGeneEditId: edit._id.toString(), note: edit.flagReason });
    res.json(edit);
  } catch (err) {
    next(err);
  }
});

router.get("/stats", verifyAdmin, async (_req, res, next) => {
  try {
    const [totalRegistrations, pendingReview, rejected, flagged, totalUsers, licenseRows, perDay] = await Promise.all([
      GeneEdit.countDocuments({ status: "approved" }),
      GeneEdit.countDocuments({ status: "pending_review" }),
      GeneEdit.countDocuments({ status: "rejected" }),
      GeneEdit.countDocuments({ isFlagged: true }),
      User.countDocuments({ isActive: true }),
      GeneEdit.aggregate([{ $match: { status: "approved" } }, { $group: { _id: "$licenseType", count: { $sum: 1 } } }]),
      GeneEdit.aggregate([
        { $match: { status: "approved", createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);
    const licenseBreakdown = Object.fromEntries(licenseRows.map((row) => [row._id || "Unknown", row.count]));
    res.json({
      totalRegistrations,
      pendingReview,
      rejected,
      flagged,
      totalUsers,
      licenseBreakdown,
      registrationsPerDay: perDay.map((row) => ({ date: row._id, count: row.count })),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/audit-logs", verifyAdmin, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(parseInt(req.query.limit || "50", 10), 100);
    const [items, total] = await Promise.all([
      AuditLog.find().sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit),
      AuditLog.countDocuments(),
    ]);
    res.json({ items, auditLogs: items, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
