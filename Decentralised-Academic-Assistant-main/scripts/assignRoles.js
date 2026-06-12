import { network } from "hardhat";

async function main() {
  const { ethers } = await network.connect();

  const roleManager = await ethers.getContractAt(
    "RoleManager",
    "0x85fc66D050a5556584e2d4C09BF7c7331fcE1A58"
  );

  const announcementLog = await ethers.getContractAt(
    "AnnouncementLog",
    "0xB27df0f2d462C7574940cC8fFeBCa5A9Dd235398"
  );

  const documentRegistry = await ethers.getContractAt(
    "DocumentRegistry",
    "0x343bE40B3847406330d2C84943092A91b94d5ce4"
  );

  const acknowledgmentLog = await ethers.getContractAt(
    "AcknowledgmentLog",
    "0x6b87cf9794e8dCd272F00C955a59509B8302CEE6"
  );

  const PROFESSOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("PROFESSOR_ROLE"));
  const STUDENT_ROLE   = ethers.keccak256(ethers.toUtf8Bytes("STUDENT_ROLE"));
  const YOUR_ADDRESS   = "0xA64F83668e6fe9BcE11B23c10B0A3C17AD724176";

  console.log("Assigning PROFESSOR_ROLE on RoleManager...");
  const tx1 = await roleManager.assignRole(YOUR_ADDRESS, PROFESSOR_ROLE);
  await tx1.wait();
  console.log("Done:", tx1.hash);

  console.log("Granting PROFESSOR_ROLE on AnnouncementLog...");
  const tx2 = await announcementLog.grantRole(PROFESSOR_ROLE, YOUR_ADDRESS);
  await tx2.wait();
  console.log("Done:", tx2.hash);

  console.log("Granting PROFESSOR_ROLE on DocumentRegistry...");
  const tx3 = await documentRegistry.grantRole(PROFESSOR_ROLE, YOUR_ADDRESS);
  await tx3.wait();
  console.log("Done:", tx3.hash);

  console.log("Granting STUDENT_ROLE on AcknowledgmentLog...");
  const tx4 = await acknowledgmentLog.grantRole(STUDENT_ROLE, YOUR_ADDRESS);
  await tx4.wait();
  console.log("Done:", tx4.hash);

  console.log("All roles assigned successfully!");
}

main().catch(console.error);