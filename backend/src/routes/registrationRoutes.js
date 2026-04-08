import express from "express";
import {
  createRegistration,
  deleteRegistration,
  listRegistrations,
  updateRegistrationStatus
} from "../controllers/registrationController.js";
import requireAdminAuth from "../middlewares/requireAdminAuth.js";

const router = express.Router();

router.get("/", requireAdminAuth, listRegistrations);
router.patch("/:id/status", requireAdminAuth, updateRegistrationStatus);
router.delete("/:id", requireAdminAuth, deleteRegistration);
router.post("/", createRegistration);

export default router;
