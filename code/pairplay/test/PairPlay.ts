import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("PairPlay", function () {

  async function deployPairPlay() {
    const [admin, creator, viewer, moderator] = await ethers.getSigners();
    const pairplay = await ethers.deployContract("PairPlay");
    await pairplay.waitForDeployment();
    return { pairplay, admin, creator, viewer, moderator };
  }

  // ==================== DEPLOYMENT ====================
  describe("Deployment", function () {
    it("Should set deployer as admin", async function () {
      const { pairplay, admin } = await deployPairPlay();
      expect(await pairplay.roles(admin.address)).to.equal(3n);
    });
  });

  // ==================== CREATOR REGISTRATION ====================
  describe("Creator Registration", function () {
    it("Should register a creator successfully", async function () {
      const { pairplay, creator } = await deployPairPlay();
      await pairplay.connect(creator).registerCreator();
      const profile = await pairplay.creators(creator.address);
      expect(profile.isRegistered).to.equal(true);
    });

    it("Should not allow registering twice", async function () {
      const { pairplay, creator } = await deployPairPlay();
      await pairplay.connect(creator).registerCreator();
      await expect(
        pairplay.connect(creator).registerCreator()
      ).to.be.revertedWith("Already registered");
    });
  });

  // ==================== VIDEO UPLOAD ====================
  describe("Video Upload", function () {
    it("Should upload a video successfully", async function () {
      const { pairplay, creator } = await deployPairPlay();
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("My First Video", "QmHash123");
      const video = await pairplay.getVideoInfo(1);
      expect(video.title).to.equal("My First Video");
      expect(video.ipfsHash).to.equal("QmHash123");
    });

    it("Should reject duplicate content", async function () {
      const { pairplay, creator } = await deployPairPlay();
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("My First Video", "QmHash123");
      await expect(
        pairplay.connect(creator).uploadVideo("Copy Video", "QmHash123")
      ).to.be.revertedWith("Duplicate content detected");
    });

    it("Should not allow unregistered users to upload", async function () {
      const { pairplay, viewer } = await deployPairPlay();
      await expect(
        pairplay.connect(viewer).uploadVideo("Hacked Video", "QmHash999")
      ).to.be.revertedWith("You must be a registered creator");
    });
  });

  // ==================== MODERATION ====================
  describe("Moderation", function () {
    it("Should allow moderator to approve a video", async function () {
      const { pairplay, admin, creator, moderator } = await deployPairPlay();
      await pairplay.connect(admin).assignRole(moderator.address, 2);
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("Test Video", "QmHash456");
      await pairplay.connect(moderator).approveContent(1);
      const video = await pairplay.getVideoInfo(1);
      expect(video.status).to.equal(1n);
    });

    it("Should allow moderator to reject a video", async function () {
      const { pairplay, admin, creator, moderator } = await deployPairPlay();
      await pairplay.connect(admin).assignRole(moderator.address, 2);
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("Bad Video", "QmHash789");
      await pairplay.connect(moderator).rejectContent(1);
      const video = await pairplay.getVideoInfo(1);
      expect(video.status).to.equal(2n);
    });

    it("Should not allow viewer to approve content", async function () {
      const { pairplay, creator, viewer } = await deployPairPlay();
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("Test Video", "QmHash111");
      await expect(
        pairplay.connect(viewer).approveContent(1)
      ).to.be.revertedWith("Only moderator or admin can do this");
    });
  });

  // ==================== TIPPING ====================
  describe("Tipping", function () {
    it("Should allow tipping an approved video", async function () {
      const { pairplay, admin, creator, viewer, moderator } = await deployPairPlay();
      await pairplay.connect(admin).assignRole(moderator.address, 2);
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("Cool Video", "QmHash222");
      await pairplay.connect(moderator).approveContent(1);
      const tipAmount = ethers.parseEther("0.01");
      await pairplay.connect(viewer).tipCreator(1, { value: tipAmount });
      const profile = await pairplay.creators(creator.address);
      expect(profile.totalEarned).to.equal(tipAmount);
    });

    it("Should not allow tipping a pending video", async function () {
      const { pairplay, creator, viewer } = await deployPairPlay();
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("Pending Video", "QmHash333");
      await expect(
        pairplay.connect(viewer).tipCreator(1, { value: ethers.parseEther("0.01") })
      ).to.be.revertedWith("Can only tip approved videos");
    });
  });

  // ==================== REPORTING ====================
  describe("Reporting", function () {
    it("Should allow reporting an approved video", async function () {
      const { pairplay, admin, creator, viewer, moderator } = await deployPairPlay();
      await pairplay.connect(admin).assignRole(moderator.address, 2);
      await pairplay.connect(creator).registerCreator();
      await pairplay.connect(creator).uploadVideo("Reported Video", "QmHash444");
      await pairplay.connect(moderator).approveContent(1);
      await pairplay.connect(viewer).reportVideo(1);
      const video = await pairplay.getVideoInfo(1);
      expect(video.reportCount).to.equal(1n);
    });
  });

  // ==================== ROLE ASSIGNMENT ====================
  describe("Role Assignment", function () {
    it("Should allow admin to assign moderator role", async function () {
      const { pairplay, admin, moderator } = await deployPairPlay();
      await pairplay.connect(admin).assignRole(moderator.address, 2);
      expect(await pairplay.roles(moderator.address)).to.equal(2n);
    });

    it("Should not allow admin to assign admin role", async function () {
      const { pairplay, admin, moderator } = await deployPairPlay();
      await expect(
        pairplay.connect(admin).assignRole(moderator.address, 3)
      ).to.be.revertedWith("Cannot assign admin role");
    });

    it("Should not allow non-admin to assign roles", async function () {
      const { pairplay, creator, moderator } = await deployPairPlay();
      await expect(
        pairplay.connect(creator).assignRole(moderator.address, 2)
      ).to.be.revertedWith("Only admin can do this");
    });
  });
});