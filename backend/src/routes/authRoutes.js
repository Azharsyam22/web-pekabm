import express from "express";
import {
  getUserSession,
  loginUser,
  registerUser,
  loginWithGoogle
} from "../controllers/authController.js";
import requireUserAuth from "../middlewares/requireUserAuth.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", loginWithGoogle);
router.get("/me", requireUserAuth, getUserSession);

export default router;
