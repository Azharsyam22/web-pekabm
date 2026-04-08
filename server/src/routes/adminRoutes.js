import express from "express";
import {
  getAdminSession,
  loginAdmin
} from "../controllers/adminController.js";
import requireAdminAuth from "../middlewares/requireAdminAuth.js";

const router = express.Router();

router.post("/login", loginAdmin);
router.get("/me", requireAdminAuth, getAdminSession);

export default router;
