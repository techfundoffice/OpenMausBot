import { app } from "electron";
import { legacyUserDataDir } from "./data-dir.mjs";

// Imported before any module that reads app.getPath("userData").
const legacy = legacyUserDataDir(app.getPath("appData"), app.getName());
if (legacy) app.setPath("userData", legacy);
