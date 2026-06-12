import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Deploys all 4 contracts in the correct order.
 * RoleManager first — its address is passed to AnnouncementLog.
 * DocumentRegistry and AcknowledgmentLog are independent.
 */
export default buildModule("AcademicAssistant", (m) => {
  // 1. Deploy RoleManager first
  const roleManager = m.contract("RoleManager");

  // 2. Deploy AnnouncementLog with RoleManager address
  const announcementLog = m.contract("AnnouncementLog", [roleManager]);

  // 3. Deploy DocumentRegistry (standalone)
  const documentRegistry = m.contract("DocumentRegistry");

  // 4. Deploy AcknowledgmentLog (standalone)
  const acknowledgmentLog = m.contract("AcknowledgmentLog");

  return {
    roleManager,
    announcementLog,
    documentRegistry,
    acknowledgmentLog,
  };
});