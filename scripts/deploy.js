const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function updateEnvFile(filePath, key, value) {
  try {
    let content = "";
    if (fs.existsSync(filePath)) {
      content = fs.readFileSync(filePath, "utf8");
    }

    const regex = new RegExp(`^${key}=.*$`, "m");
    if (regex.test(content)) {
      content = content.replace(regex, `${key}=${value}`);
    } else {
      content = content + `\n${key}=${value}`;
    }

    fs.writeFileSync(filePath, content, "utf8");
    console.log(`  ✓ Updated ${key} in ${filePath}`);
  } catch (err) {
    console.warn(`  ⚠ Could not update ${filePath}: ${err.message}`);
  }
}

async function main() {
  console.log("\n══════════════════════════════════════════");
  console.log("  GeneEditRegistry Deployment");
  console.log("══════════════════════════════════════════");
  console.log(`  Network: ${network.name}`);
  console.log(`  Chain ID: ${network.config.chainId}`);

  const [deployer] = await ethers.getSigners();
  console.log(`  Deployer: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`  Balance: ${ethers.formatEther(balance)} ETH`);
  console.log("──────────────────────────────────────────");

  console.log("\n  Deploying GeneEditRegistry...");
  const GeneEditRegistry = await ethers.getContractFactory("GeneEditRegistry");
  const contract = await GeneEditRegistry.deploy();
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log(`  ✓ Deployed at: ${contractAddress}`);

  // Get the ABI from compiled artifacts
  const artifactPath = path.join(
    __dirname,
    "../frontend/src/artifacts/contracts/GeneEditRegistry.sol/GeneEditRegistry.json"
  );

  let abi = [];
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    abi = artifact.abi;
    console.log(`  ✓ ABI loaded (${abi.length} entries)`);
  } else {
    console.warn("  ⚠ Artifact not found — ABI will be empty. Run 'npm run compile' first.");
  }

  // Write deployment info
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const deploymentData = {
    network: network.name,
    chainId: network.config.chainId,
    address: contractAddress,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    abi: abi,
  };

  const networkName = network.name === "hardhat" ? "localhost" : network.name;
  const deploymentFile = path.join(deploymentsDir, `${networkName}.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentData, null, 2), "utf8");
  console.log(`\n  ✓ Deployment saved to: deployments/${networkName}.json`);

  // Also copy to frontend/src/deployments/ so Vite can resolve static imports
  const frontendDeploymentsDir = path.join(__dirname, "../frontend/src/deployments");
  if (!fs.existsSync(frontendDeploymentsDir)) {
    fs.mkdirSync(frontendDeploymentsDir, { recursive: true });
  }
  const frontendDeploymentFile = path.join(frontendDeploymentsDir, `${networkName}.json`);
  fs.writeFileSync(frontendDeploymentFile, JSON.stringify(deploymentData, null, 2), "utf8");
  console.log(`  ✓ Deployment copied to: frontend/src/deployments/${networkName}.json`);

  // Auto-update frontend/.env
  const frontendEnvPath = path.join(__dirname, "../frontend/.env");
  console.log("\n  Updating environment files...");
  await updateEnvFile(frontendEnvPath, "VITE_CONTRACT_ADDRESS", contractAddress);
  await updateEnvFile(
    frontendEnvPath,
    "VITE_NETWORK_ID",
    network.config.chainId === 31337 ? "31337" : "11155111"
  );
  await updateEnvFile(frontendEnvPath, "VITE_LOCAL_NETWORK_ID", "31337");

  // Auto-update backend/.env
  const backendEnvPath = path.join(__dirname, "../backend/.env");
  await updateEnvFile(backendEnvPath, "CONTRACT_ADDRESS", contractAddress);
  await updateEnvFile(
    backendEnvPath,
    "NETWORK",
    networkName
  );

  console.log("\n══════════════════════════════════════════");
  console.log("  Deployment Complete!");
  console.log(`  Contract: ${contractAddress}`);
  if (network.name === "sepolia") {
    console.log(`  Etherscan: https://sepolia.etherscan.io/address/${contractAddress}`);
  } else {
    console.log("  Local node: http://127.0.0.1:8545");
  }
  console.log("══════════════════════════════════════════\n");

  return contractAddress;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n  ✗ Deployment failed:", error);
    process.exit(1);
  });
