import express from "express";
import {
  createRegistration,
  deleteRegistration,
  listRegistrations,
  updateRegistrationStatus
} from "../controllers/registrationController.js";
import requireAdminAuth from "../middlewares/requireAdminAuth.js";
import requireUserAuth from "../middlewares/requireUserAuth.js";

const router = express.Router();

router.get("/", requireAdminAuth, listRegistrations);
router.patch("/:id/status", requireAdminAuth, updateRegistrationStatus);
router.delete("/:id", requireAdminAuth, deleteRegistration);
router.post("/", requireUserAuth, createRegistration);

export default router;
