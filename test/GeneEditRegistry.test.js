const { expect } = require("chai");
const { ethers } = require("hardhat");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("GeneEditRegistry", function () {
  let contract;
  let owner;
  let addr1;
  let addr2;
  let addr3;

  const SAMPLE_CID = "QmTestCID123456789abcdef";
  const SAMPLE_HASH = ethers.keccak256(ethers.toUtf8Bytes("ATGCGATCGATCGATCG"));
  const SAMPLE_HASH_2 = ethers.keccak256(ethers.toUtf8Bytes("GCTAGCTAGCTAGCTAG"));
  const SAMPLE_LICENSE = "CC-BY";
  const SAMPLE_METADATA = JSON.stringify({
    title: "Test Gene Edit",
    description: "A test gene edit for diabetes research",
    organism: "Homo sapiens",
    loci: "BRCA1",
  });

  beforeEach(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    const GeneEditRegistry = await ethers.getContractFactory("GeneEditRegistry");
    contract = await GeneEditRegistry.deploy();
    await contract.waitForDeployment();
  });

  // ─── registerEdit ────────────────────────────────────────────────────────
  describe("registerEdit", function () {
    it("should successfully register a new gene edit and mint NFT", async function () {
      const tx = await contract
        .connect(addr1)
        .registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      const receipt = await tx.wait();

      expect(await contract.ownerOf(1)).to.equal(addr1.address);
      expect(await contract.getTotalRegistrations()).to.equal(1);
    });

    it("should emit EditRegistered event on successful registration", async function () {
      await expect(
        contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA)
      )
        .to.emit(contract, "EditRegistered")
        .withArgs(1, addr1.address, SAMPLE_HASH, SAMPLE_LICENSE, anyValue);
    });

    it("should store correct gene edit data", async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);

      const edit = await contract.getEditDetails(1);
      expect(edit.ipfsCID).to.equal(SAMPLE_CID);
      expect(edit.sequenceHash).to.equal(SAMPLE_HASH);
      expect(edit.licenseType).to.equal(SAMPLE_LICENSE);
      expect(edit.metadata).to.equal(SAMPLE_METADATA);
      expect(edit.author).to.equal(addr1.address);
      expect(edit.isActive).to.be.true;
    });

    it("should reject duplicate sequence hash", async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);

      await expect(
        contract.connect(addr2).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA)
      ).to.be.revertedWith("Duplicate sequence: hash already registered");
    });

    it("should reject empty IPFS CID", async function () {
      await expect(
        contract.connect(addr1).registerEdit("", SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA)
      ).to.be.revertedWith("IPFS CID cannot be empty");
    });

    it("should reject empty license type", async function () {
      await expect(
        contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, "", SAMPLE_METADATA)
      ).to.be.revertedWith("License type cannot be empty");
    });

    it("should correctly track user token IDs", async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH_2, "CC-BY-NC", SAMPLE_METADATA);

      const tokenIds = await contract.getUserTokenIds(addr1.address);
      expect(tokenIds.length).to.equal(2);
      expect(tokenIds[0]).to.equal(1);
      expect(tokenIds[1]).to.equal(2);
    });

    it("should return correct token URI with IPFS prefix", async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      expect(await contract.tokenURI(1)).to.equal(`ipfs://${SAMPLE_CID}`);
    });
  });

  // ─── requestLicense ───────────────────────────────────────────────────────
  describe("requestLicense", function () {
    beforeEach(async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
    });

    it("should allow a non-owner to request a license", async function () {
      await expect(contract.connect(addr2).requestLicense(1, "Research purposes"))
        .to.emit(contract, "LicenseRequested")
        .withArgs(1, addr2.address, "Research purposes");
    });

    it("should store the license request correctly", async function () {
      await contract.connect(addr2).requestLicense(1, "Research purposes");

      const pending = await contract.getPendingRequests(1);
      expect(pending.length).to.equal(1);
      expect(pending[0].requester).to.equal(addr2.address);
      expect(pending[0].purpose).to.equal("Research purposes");
      expect(pending[0].isPending).to.be.true;
    });

    it("should NOT allow owner to request license for their own token", async function () {
      await expect(
        contract.connect(addr1).requestLicense(1, "Self request")
      ).to.be.revertedWith("Owner cannot request license for own token");
    });

    it("should reject request for non-existent token", async function () {
      await expect(
        contract.connect(addr2).requestLicense(999, "Research")
      ).to.be.revertedWith("Token does not exist");
    });

    it("should reject request for inactive edit", async function () {
      await contract.connect(addr1).deactivateEdit(1);
      await expect(
        contract.connect(addr2).requestLicense(1, "Research")
      ).to.be.revertedWith("Gene edit is not active");
    });

    it("should reject empty purpose", async function () {
      await expect(
        contract.connect(addr2).requestLicense(1, "")
      ).to.be.revertedWith("Purpose cannot be empty");
    });
  });

  // ─── approveLicense ───────────────────────────────────────────────────────
  describe("approveLicense", function () {
    beforeEach(async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      await contract.connect(addr2).requestLicense(1, "Clinical research");
    });

    it("should allow token owner to approve a license request", async function () {
      await expect(contract.connect(addr1).approveLicense(1, addr2.address))
        .to.emit(contract, "LicenseApproved")
        .withArgs(1, addr2.address);
    });

    it("should add requester to approved licensees", async function () {
      await contract.connect(addr1).approveLicense(1, addr2.address);

      const licensed = await contract.isLicensed(1, addr2.address);
      expect(licensed).to.be.true;
    });

    it("should NOT allow non-owner to approve license", async function () {
      await expect(
        contract.connect(addr3).approveLicense(1, addr2.address)
      ).to.be.revertedWith("Only token owner can approve licenses");
    });

    it("should remove from pending after approval", async function () {
      await contract.connect(addr1).approveLicense(1, addr2.address);

      const pending = await contract.getPendingRequests(1);
      expect(pending.length).to.equal(0);
    });

    it("should fail if no pending request exists", async function () {
      await expect(
        contract.connect(addr1).approveLicense(1, addr3.address)
      ).to.be.revertedWith("No pending request found for this requester");
    });
  });

  // ─── rejectLicense ────────────────────────────────────────────────────────
  describe("rejectLicense", function () {
    beforeEach(async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      await contract.connect(addr2).requestLicense(1, "Commercial use");
    });

    it("should allow token owner to reject a license request", async function () {
      await expect(contract.connect(addr1).rejectLicense(1, addr2.address))
        .to.emit(contract, "LicenseRejected")
        .withArgs(1, addr2.address);
    });

    it("should NOT add requester to approved licensees after rejection", async function () {
      await contract.connect(addr1).rejectLicense(1, addr2.address);

      const licensed = await contract.isLicensed(1, addr2.address);
      expect(licensed).to.be.false;
    });

    it("should NOT allow non-owner to reject license", async function () {
      await expect(
        contract.connect(addr3).rejectLicense(1, addr2.address)
      ).to.be.revertedWith("Only token owner can reject licenses");
    });

    it("should remove from pending after rejection", async function () {
      await contract.connect(addr1).rejectLicense(1, addr2.address);

      const pending = await contract.getPendingRequests(1);
      expect(pending.length).to.equal(0);
    });
  });

  // ─── isLicensed ───────────────────────────────────────────────────────────
  describe("isLicensed", function () {
    beforeEach(async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
    });

    it("should return true for the token owner", async function () {
      expect(await contract.isLicensed(1, addr1.address)).to.be.true;
    });

    it("should return true for approved licensee", async function () {
      await contract.connect(addr2).requestLicense(1, "Research");
      await contract.connect(addr1).approveLicense(1, addr2.address);

      expect(await contract.isLicensed(1, addr2.address)).to.be.true;
    });

    it("should return false for user with no license", async function () {
      expect(await contract.isLicensed(1, addr2.address)).to.be.false;
    });

    it("should return false for user with pending (not yet approved) request", async function () {
      await contract.connect(addr2).requestLicense(1, "Research");
      expect(await contract.isLicensed(1, addr2.address)).to.be.false;
    });

    it("should return false for rejected requester", async function () {
      await contract.connect(addr2).requestLicense(1, "Research");
      await contract.connect(addr1).rejectLicense(1, addr2.address);

      expect(await contract.isLicensed(1, addr2.address)).to.be.false;
    });
  });

  // ─── getAllTokenIds ────────────────────────────────────────────────────────
  describe("getAllTokenIds", function () {
    it("should return empty array when no edits registered", async function () {
      const ids = await contract.getAllTokenIds();
      expect(ids.length).to.equal(0);
    });

    it("should return correct array after multiple registrations", async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      await contract.connect(addr2).registerEdit(SAMPLE_CID, SAMPLE_HASH_2, "CC-BY-NC", SAMPLE_METADATA);

      const ids = await contract.getAllTokenIds();
      expect(ids.length).to.equal(2);
      expect(ids[0]).to.equal(1);
      expect(ids[1]).to.equal(2);
    });

    it("should return correct total registrations count", async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
      await contract.connect(addr2).registerEdit(SAMPLE_CID, SAMPLE_HASH_2, "CC-BY-NC", SAMPLE_METADATA);

      expect(await contract.getTotalRegistrations()).to.equal(2);
    });
  });

  // ─── deactivateEdit ───────────────────────────────────────────────────────
  describe("deactivateEdit", function () {
    beforeEach(async function () {
      await contract.connect(addr1).registerEdit(SAMPLE_CID, SAMPLE_HASH, SAMPLE_LICENSE, SAMPLE_METADATA);
    });

    it("should allow token owner to deactivate their edit", async function () {
      await expect(contract.connect(addr1).deactivateEdit(1))
        .to.emit(contract, "EditDeactivated")
        .withArgs(1);

      const edit = await contract.getEditDetails(1);
      expect(edit.isActive).to.be.false;
    });

    it("should NOT allow non-owner to deactivate edit", async function () {
      await expect(
        contract.connect(addr2).deactivateEdit(1)
      ).to.be.revertedWith("Only token owner can deactivate");
    });

    it("should NOT allow deactivating an already inactive edit", async function () {
      await contract.connect(addr1).deactivateEdit(1);
      await expect(
        contract.connect(addr1).deactivateEdit(1)
      ).to.be.revertedWith("Edit already deactivated");
    });

    it("should prevent license requests on deactivated edits", async function () {
      await contract.connect(addr1).deactivateEdit(1);
      await expect(
        contract.connect(addr2).requestLicense(1, "Research")
      ).to.be.revertedWith("Gene edit is not active");
    });
  });

  // ─── Helper ───────────────────────────────────────────────────────────────
  async function getBlockTimestamp() {
    const block = await ethers.provider.getBlock("latest");
    return block.timestamp;
  }
});
