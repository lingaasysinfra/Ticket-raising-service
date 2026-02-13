import express from "express";
import { raiseTicket,
  startTimer,
  stopTimer,
  assignTicket,
  signTicket } from "../controllers/ticket.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { upload } from "../utils/multer.js";

const router = express.Router();

router.post(
  "/",
  authenticate,
  upload.single("attachment"),
  raiseTicket
);

router.post(
  "/assign",
  authenticate,
  authorize("SUPERADMIN", "MANAGER"),
  assignTicket
);

router.post("/:id/start", authenticate, authorize("ENGINEER"), startTimer);
router.post("/:id/stop", authenticate, authorize("ENGINEER"), stopTimer);

router.post("/:id/sign", authenticate, signTicket);

export default router;
