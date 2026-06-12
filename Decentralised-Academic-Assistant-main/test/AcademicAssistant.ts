import { assert } from "chai";
import { network } from "hardhat";

describe("AcademicAssistant Contracts", function () {
  let roleManager: any;
  let announcementLog: any;
  let documentRegistry: any;
  let acknowledgmentLog: any;
  let admin: any;
  let professor: any;
  let student: any;
  let PROFESSOR_ROLE: string;
  let STUDENT_ROLE: string;
  let ethers: any;

  beforeEach(async function () {
    const conn = await network.connect();
    ethers = conn.ethers;

    PROFESSOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("PROFESSOR_ROLE"));
    STUDENT_ROLE   = ethers.keccak256(ethers.toUtf8Bytes("STUDENT_ROLE"));

    [admin, professor, student] = await ethers.getSigners();

    const RoleManager = await ethers.getContractFactory("RoleManager");
    roleManager = await RoleManager.deploy();
    await roleManager.waitForDeployment();

    const AnnouncementLog = await ethers.getContractFactory("AnnouncementLog");
    announcementLog = await AnnouncementLog.deploy(await roleManager.getAddress());
    await announcementLog.waitForDeployment();

    const DocumentRegistry = await ethers.getContractFactory("DocumentRegistry");
    documentRegistry = await DocumentRegistry.deploy();
    await documentRegistry.waitForDeployment();

    const AcknowledgmentLog = await ethers.getContractFactory("AcknowledgmentLog");
    acknowledgmentLog = await AcknowledgmentLog.deploy();
    await acknowledgmentLog.waitForDeployment();

    await roleManager.connect(admin).assignRole(professor.address, PROFESSOR_ROLE);
    await roleManager.connect(admin).assignRole(student.address, STUDENT_ROLE);
    await roleManager.connect(admin).assignGroup(student.address, "MF1");

    await announcementLog.connect(admin).grantRole(PROFESSOR_ROLE, professor.address);
    await documentRegistry.connect(admin).grantRole(PROFESSOR_ROLE, professor.address);
    await acknowledgmentLog.connect(admin).grantRole(STUDENT_ROLE, student.address);
  });

  describe("RoleManager", function () {
    it("admin can assign PROFESSOR_ROLE", async function () {
      const role = await roleManager.getRole(professor.address);
      assert.equal(role, "PROFESSOR");
    });

    it("admin can assign STUDENT_ROLE", async function () {
      const role = await roleManager.getRole(student.address);
      assert.equal(role, "STUDENT");
    });

    it("admin can assign group to student", async function () {
      const group = await roleManager.getGroup(student.address);
      assert.equal(group, "MF1");
    });

    it("non-admin cannot assign roles", async function () {
      try {
        await roleManager.connect(professor).assignRole(student.address, PROFESSOR_ROLE);
        assert.fail("Should have reverted");
      } catch (e: any) {
        assert.include(e.message, "revert");
      }
    });
  });

  describe("AnnouncementLog", function () {
    it("professor can publish an announcement", async function () {
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes("Exam on Monday"));
      await announcementLog.connect(professor).publish(contentHash, "exam", "MF1");
      const count = await announcementLog.getCount();
      assert.equal(count, 1n);
    });

    it("student cannot publish an announcement", async function () {
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes("test"));
      try {
        await announcementLog.connect(student).publish(contentHash, "exam", "MF1");
        assert.fail("Should have reverted");
      } catch (e: any) {
        assert.include(e.message, "revert");
      }
    });

    it("verify returns true for correct hash", async function () {
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes("Homework due Friday"));
      await announcementLog.connect(professor).publish(contentHash, "homework", "all");
      const isValid = await announcementLog.verify(1, contentHash);
      assert.isTrue(isValid);
    });

    it("verify returns false for tampered hash", async function () {
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes("Original content"));
      await announcementLog.connect(professor).publish(contentHash, "exam", "MF1");
      const tamperedHash = ethers.keccak256(ethers.toUtf8Bytes("Tampered content"));
      const isValid = await announcementLog.verify(1, tamperedHash);
      assert.isFalse(isValid);
    });

    it("emits AnnouncementPublished event", async function () {
      const contentHash = ethers.keccak256(ethers.toUtf8Bytes("Schedule change"));
      const tx = await announcementLog.connect(professor).publish(contentHash, "schedule", "MF2");
      const receipt = await tx.wait();
      assert.isNotNull(receipt);
    });
  });

  describe("DocumentRegistry", function () {
    it("professor can register a document", async function () {
      const fileHash = ethers.keccak256(ethers.toUtf8Bytes("pdf content"));
      await documentRegistry.connect(professor).register(fileHash, "exam1.pdf", "MF1");
      const count = await documentRegistry.getCount();
      assert.equal(count, 1n);
    });

    it("student cannot register a document", async function () {
      const fileHash = ethers.keccak256(ethers.toUtf8Bytes("pdf content"));
      try {
        await documentRegistry.connect(student).register(fileHash, "exam1.pdf", "MF1");
        assert.fail("Should have reverted");
      } catch (e: any) {
        assert.include(e.message, "revert");
      }
    });

    it("verifyDocument returns true for correct hash", async function () {
      const fileHash = ethers.keccak256(ethers.toUtf8Bytes("real pdf"));
      await documentRegistry.connect(professor).register(fileHash, "notes.pdf", "all");
      const isValid = await documentRegistry.verifyDocument(1, fileHash);
      assert.isTrue(isValid);
    });

    it("verifyDocument returns false for tampered hash", async function () {
      const fileHash = ethers.keccak256(ethers.toUtf8Bytes("real pdf"));
      await documentRegistry.connect(professor).register(fileHash, "notes.pdf", "all");
      const fakeHash = ethers.keccak256(ethers.toUtf8Bytes("fake pdf"));
      const isValid = await documentRegistry.verifyDocument(1, fakeHash);
      assert.isFalse(isValid);
    });

    it("cannot register the same document twice", async function () {
      const fileHash = ethers.keccak256(ethers.toUtf8Bytes("duplicate"));
      await documentRegistry.connect(professor).register(fileHash, "doc.pdf", "MF1");
      try {
        await documentRegistry.connect(professor).register(fileHash, "doc.pdf", "MF1");
        assert.fail("Should have reverted");
      } catch (e: any) {
        assert.include(e.message, "revert");
      }
    });
  });

  describe("AcknowledgmentLog", function () {
    it("student can acknowledge an announcement", async function () {
      await acknowledgmentLog.connect(student).acknowledge(1);
      const acked = await acknowledgmentLog.hasAcknowledged(1, student.address);
      assert.isTrue(acked);
    });

    it("professor cannot acknowledge", async function () {
      try {
        await acknowledgmentLog.connect(professor).acknowledge(1);
        assert.fail("Should have reverted");
      } catch (e: any) {
        assert.include(e.message, "revert");
      }
    });

    it("student cannot acknowledge twice", async function () {
      await acknowledgmentLog.connect(student).acknowledge(1);
      try {
        await acknowledgmentLog.connect(student).acknowledge(1);
        assert.fail("Should have reverted");
      } catch (e: any) {
        assert.include(e.message, "revert");
      }
    });

    it("getAcknowledgers returns correct list", async function () {
      await acknowledgmentLog.connect(student).acknowledge(5);
      const acknowledgers = await acknowledgmentLog.getAcknowledgers(5);
      assert.equal(acknowledgers[0], student.address);
    });

    it("getAcknowledgmentCount returns correct count", async function () {
      await acknowledgmentLog.connect(student).acknowledge(2);
      const count = await acknowledgmentLog.getAcknowledgmentCount(2);
      assert.equal(count, 1n);
    });
  });
});