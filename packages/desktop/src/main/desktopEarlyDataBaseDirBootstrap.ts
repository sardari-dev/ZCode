import { applyEarlyDataBaseDirBootstrap } from "./desktopDataBaseDirBootstrap.js";
import { applyPendingFaDataRestore } from "./desktopFaRestoreBootstrap.js";

applyEarlyDataBaseDirBootstrap();
// Apply a staged Persian-fork backup restore before any host/DB opens the data root.
applyPendingFaDataRestore((message) => {
  console.info(message);
});
