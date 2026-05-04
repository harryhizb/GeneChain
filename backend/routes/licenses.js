const express = require("express");
const LicenseRequest = require("../models/LicenseRequest");
const RegistrationLicense = require("../models/RegistrationLicense");
const GeneEdit = require("../models/GeneEdit");
const AuditLog = require("../models/AuditLog");
const { verifyUser } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/registration/my", verifyUser, async (req, res, next) => {
  try {
    const query = { ownerWallet: req.user.walletAddress };
    if (req.query.status) query.status = req.query.status;
    const items = await RegistrationLicense.find(query).sort({ updatedAt: -1 });
    res.json({ items, registrationLicenses: items, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.get("/registration/:geneEditId", verifyUser, async (req, res, next) => {
  try {
    const item = await RegistrationLicense.findOne({ geneEditId: req.params.geneEditId });
    if (!item) return res.status(404).json({ error: "Registration license not found." });
    if (item.ownerWallet !== req.user.walletAddress) return res.status(403).json({ error: "Only the owner can view this registration license." });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

router.post("/request", verifyUser, async (req, res, next) => {
  try {
    const { tokenId, purpose, transactionHash } = req.body;
    const edit = await GeneEdit.findOne({ tokenId: Number(tokenId), status: { $in: ["approved", "flagged"] } });
    if (!edit) return res.status(404).json({ error: "Approved gene edit not found." });
    if (edit.authorWallet === req.user.walletAddress) return res.status(409).json({ error: "Owners cannot request their own license." });
    const request = await LicenseRequest.create({
      tokenId: edit.tokenId,
      geneEditTitle: edit.title,
      ownerWallet: edit.authorWallet,
      requesterWallet: req.user.walletAddress,
      requesterUsername: req.body.requesterUsername,
      purpose,
      transactionHash,
    });
    res.status(201).json({ _id: request._id, status: request.status, licenseRequest: request });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "You already requested a license for this token." });
    next(err);
  }
});

router.get("/incoming", verifyUser, async (req, res, next) => {
  try {
    const query = { ownerWallet: req.user.walletAddress };
    if (req.query.status) query.status = req.query.status;
    const items = await LicenseRequest.find(query).sort({ requestedAt: -1 });
    res.json({ items, licenseRequests: items, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.get("/outgoing", verifyUser, async (req, res, next) => {
  try {
    const query = { requesterWallet: req.user.walletAddress };
    if (req.query.status) query.status = req.query.status;
    const items = await LicenseRequest.find(query).sort({ requestedAt: -1 });
    res.json({ items, licenseRequests: items, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/approve", verifyUser, async (req, res, next) => {
  try {
    const request = await LicenseRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "License request not found." });
    if (request.ownerWallet !== req.user.walletAddress) return res.status(403).json({ error: "Only token owner can approve this request." });
    request.status = "approved";
    request.transactionHash = req.body.transactionHash;
    request.resolvedAt = new Date();
    await request.save();
    await AuditLog.create({ action: "license_granted", actorWallet: req.user.walletAddress, actorRole: "researcher", targetTokenId: request.tokenId, note: `Approved license for ${request.requesterWallet}` });
    res.json({ status: "approved", transactionHash: request.transactionHash, licenseRequest: request });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/reject", verifyUser, async (req, res, next) => {
  try {
    const request = await LicenseRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "License request not found." });
    if (request.ownerWallet !== req.user.walletAddress) return res.status(403).json({ error: "Only token owner can reject this request." });
    request.status = "rejected";
    request.resolvedAt = new Date();
    await request.save();
    res.json({ status: "rejected", licenseRequest: request });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
