require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const similarityRouter = require("./routes/similarity");
const uploadRouter = require("./routes/upload");
const registrationsRouter = require("./routes/registrations");

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"], credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/similarity", similarityRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/registrations", registrationsRouter);

// Health check
app.get("/api/health", (req, res) => {
  const network = process.env.NETWORK || "localhost";
  const contractAddress = process.env.CONTRACT_ADDRESS || null;

  // Try to load deployment info
  let deploymentInfo = null;
  try {
    const deployPath = path.join(__dirname, `../deployments/${network}.json`);
    deploymentInfo = require(deployPath);
  } catch {
    // deployment not found yet
  }

  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    network,
    contractAddress: contractAddress || deploymentInfo?.address || null,
    pinataConfigured: Boolean(process.env.PINATA_JWT && process.env.PINATA_JWT !== "your_pinata_jwt_here"),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found", path: req.path });
});

// Error handler
app.use((err, req, res, _next) => {
  console.error("[ERROR]", err.message);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("\n══════════════════════════════════════════");
  console.log("  GeneChain Backend API");
  console.log("══════════════════════════════════════════");
  console.log(`  Listening on: http://localhost:${PORT}`);
  console.log(`  Network: ${process.env.NETWORK || "localhost"}`);
  console.log(`  Contract: ${process.env.CONTRACT_ADDRESS || "(not set — deploy first)"}`);
  console.log(`  Pinata: ${process.env.PINATA_JWT && process.env.PINATA_JWT !== "your_pinata_jwt_here" ? "configured ✓" : "not configured ✗"}`);
  console.log("══════════════════════════════════════════\n");
});

module.exports = app;
