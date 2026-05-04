const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { ethers } = require("ethers");
const Admin = require("../models/Admin");
const User = require("../models/User");
const { verifyAny, verifyUser } = require("../middleware/authMiddleware");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "genechain_super_secret_jwt_2024";

function sign(payload, expiresIn) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

router.post("/admin/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
    const admin = await Admin.findOne({ email: String(email).toLowerCase() });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({ error: "Invalid credentials." });
    }
    admin.lastLogin = new Date();
    await admin.save();
    const token = sign({ role: "admin", email: admin.email, name: admin.name }, "24h");
    res.json({ token, role: "admin", email: admin.email, name: admin.name });
  } catch (err) {
    next(err);
  }
});

router.post("/user/login", async (req, res, next) => {
  try {
    const { walletAddress, signature, message } = req.body;
    if (!walletAddress || !signature || !message) {
      return res.status(400).json({ error: "walletAddress, signature, and message are required." });
    }
    const recovered = ethers.verifyMessage(message, signature);
    if (recovered.toLowerCase() !== walletAddress.toLowerCase()) {
      return res.status(401).json({ error: "Signature does not match wallet address." });
    }
    const address = walletAddress.toLowerCase();
    const username = `Researcher ${walletAddress.slice(0, 6)}`;
    const user = await User.findOneAndUpdate(
      { walletAddress: address },
      { $setOnInsert: { walletAddress: address, username }, $set: { lastLogin: new Date() } },
      { new: true, upsert: true }
    );
    const token = sign({ role: "researcher", walletAddress: user.walletAddress }, "7d");
    res.json({ token, role: "researcher", walletAddress: user.walletAddress, username: user.username });
  } catch (err) {
    next(err);
  }
});

router.get("/me", verifyAny, async (req, res, next) => {
  try {
    if (req.actor.role === "admin") {
      const admin = await Admin.findOne({ email: req.actor.email }).select("-passwordHash");
      return res.json({ role: "admin", ...admin?.toObject(), email: req.actor.email });
    }
    const user = await User.findOne({ walletAddress: req.actor.walletAddress });
    res.json({ role: "researcher", ...user?.toObject() });
  } catch (err) {
    next(err);
  }
});

router.patch("/profile", verifyUser, async (req, res, next) => {
  try {
    const allowed = (({ username, institution, bio }) => ({ username, institution, bio }))(req.body);
    const user = await User.findOneAndUpdate(
      { walletAddress: req.user.walletAddress },
      { $set: allowed },
      { new: true }
    );
    res.json(user);
  } catch (err) {
    next(err);
  }
});

router.post("/verify", (req, res) => {
  try {
    const decoded = jwt.verify(req.body.token, JWT_SECRET);
    res.json({ valid: true, ...decoded });
  } catch {
    res.json({ valid: false });
  }
});

module.exports = router;
