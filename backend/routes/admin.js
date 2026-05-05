const express = require("express");
const GeneEdit = require("../models/GeneEdit");
const RegistrationLicense = require("../models/RegistrationLicense");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const Institution = require("../models/Institution");
const LicenseRequest = require("../models/LicenseRequest");
const LicenseAgreement = require("../models/LicenseAgreement");
const ContactMessage = require("../models/ContactMessage");
const { verifyAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/gene-edits", verifyAdmin, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(parseInt(req.query.limit || "20", 10), 100);
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.license) query.licenseType = req.query.license;
    const [itemsRaw, total] = await Promise.all([
      GeneEdit.find(query).sort({ submittedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      GeneEdit.countDocuments(query),
    ]);
    const wallets = [...new Set(itemsRaw.map((item) => item.authorWallet).filter(Boolean))];
    const users = await User.find({ walletAddress: { $in: wallets } }).lean();
    const userMap = Object.fromEntries(users.map((user) => [user.walletAddress, user]));
    const items = itemsRaw.map((item) => {
      const row = item.toObject();
      const profile = userMap[row.authorWallet];
      row.authorUsername = profile?.displayName || profile?.username || row.authorUsername;
      row.authorInstitution = profile?.institution;
      row.authorProfile = profile ? {
        displayName: profile.displayName || profile.username,
        institution: profile.institution,
        title: profile.title,
        verifiedResearcher: profile.verifiedResearcher,
      } : null;
      return row;
    });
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

router.get("/registration-licenses", verifyAdmin, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    const items = await RegistrationLicense.find(query).sort({ updatedAt: -1 }).limit(200).lean();
    const geneIds = items.map((item) => item.geneEditId).filter(Boolean);
    const edits = await GeneEdit.find({ _id: { $in: geneIds } }).lean();
    const editMap = Object.fromEntries(edits.map((edit) => [String(edit._id), edit]));
    res.json({
      items: items.map((item) => ({ ...item, geneEdit: editMap[String(item.geneEditId)] || null })),
      registrationLicenses: items,
      total: items.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/license-agreements", verifyAdmin, async (req, res, next) => {
  try {
    const agreements = await LicenseAgreement.find().sort({ issuedAt: -1 }).limit(200).lean();
    const requestIds = agreements.map((item) => item.licenseRequestId).filter(Boolean);
    const geneIds = agreements.map((item) => item.geneEditId).filter(Boolean);
    const [requests, edits] = await Promise.all([
      LicenseRequest.find({ _id: { $in: requestIds } }).lean(),
      GeneEdit.find({ _id: { $in: geneIds } }).lean(),
    ]);
    const requestMap = Object.fromEntries(requests.map((item) => [String(item._id), item]));
    const editMap = Object.fromEntries(edits.map((item) => [String(item._id), item]));
    const items = agreements.map((item) => ({
      ...item,
      request: requestMap[String(item.licenseRequestId)] || null,
      geneEdit: editMap[String(item.geneEditId)] || null,
    }));
    res.json({ items, licenseAgreements: items, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.get("/contact-messages", verifyAdmin, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    const items = await ContactMessage.find(query).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ items, contactMessages: items, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.patch("/contact-messages/:id", verifyAdmin, async (req, res, next) => {
  try {
    const item = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { $set: { status: req.body.status || "answered", adminReply: req.body.adminReply, repliedBy: req.admin.email, repliedAt: new Date() } },
      { new: true }
    );
    if (!item) return res.status(404).json({ error: "Message not found." });
    res.json({ message: item });
  } catch (err) {
    next(err);
  }
});

router.post("/institutions", verifyAdmin, async (req, res, next) => {
  try {
    const item = await Institution.create({
      name: req.body.name,
      type: req.body.type || "Other",
      country: req.body.country,
      website: req.body.website,
      verifiedInstitution: Boolean(req.body.verifiedInstitution),
    });
    res.status(201).json({ institution: item });
  } catch (err) {
    next(err);
  }
});

router.patch("/institutions/:id/verify", verifyAdmin, async (req, res, next) => {
  try {
    const item = await Institution.findByIdAndUpdate(
      req.params.id,
      { $set: { verifiedInstitution: req.body.verifiedInstitution ?? true } },
      { new: true }
    );
    if (!item) return res.status(404).json({ error: "Institution not found." });
    await AuditLog.create({
      action: "institution_verified",
      actor: req.admin.email,
      actorWallet: req.admin.email,
      actorRole: "admin",
      targetType: "institution",
      targetId: String(item._id),
      details: { name: item.name, verifiedInstitution: item.verifiedInstitution },
    });
    res.json({ institution: item });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
