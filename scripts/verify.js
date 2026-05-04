const { run, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const networkName = network.name;

  if (networkName === "localhost" || networkName === "hardhat") {
    console.log("⚠ Verification is only supported on public networks (e.g. Sepolia).");
    process.exit(0);
  }

  const deploymentFile = path.join(__dirname, `../deployments/${networkName}.json`);
  if (!fs.existsSync(deploymentFile)) {
    console.error(`✗ No deployment found for network: ${networkName}`);
    console.error(`  Run 'npm run deploy:${networkName}' first.`);
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
  const contractAddress = deployment.address;

  console.log("\n══════════════════════════════════════════");
  console.log("  Etherscan Verification");
  console.log("══════════════════════════════════════════");
  console.log(`  Network: ${networkName}`);
  console.log(`  Contract: ${contractAddress}`);
  console.log("──────────────────────────────────────────");

  try {
    await run("verify:verify", {
      address: contractAddress,
      constructorArguments: [],
    });
    console.log("\n  ✓ Contract verified on Etherscan!");
    console.log(`  https://sepolia.etherscan.io/address/${contractAddress}#code`);
  } catch (error) {
    if (error.message.includes("Already Verified")) {
      console.log("\n  ✓ Contract is already verified on Etherscan.");
    } else {
      console.error("\n  ✗ Verification failed:", error.message);
      process.exit(1);
    }
  }

  console.log("══════════════════════════════════════════\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
