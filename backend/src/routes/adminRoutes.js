import express from "express";
import {
  getAdminSession,
  getSpreadsheetIntegration,
  loginAdmin,
  syncSpreadsheetNow
} from "../controllers/adminController.js";
import requireAdminAuth from "../middlewares/requireAdminAuth.js";

const router = express.Router();

router.post("/login", loginAdmin);
router.get("/me", requireAdminAuth, getAdminSession);
router.get("/spreadsheet", requireAdminAuth, getSpreadsheetIntegration);
router.post("/spreadsheet/sync", requireAdminAuth, syncSpreadsheetNow);

export default router;
