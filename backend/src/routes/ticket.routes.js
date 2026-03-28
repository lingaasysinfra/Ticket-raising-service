import express from "express";
import {
  raiseTicket, startTimer, pauseTimer, stopTimer,
  assignTicket, claimTicket, signTicket, getAllTickets,
  getTicketById, getTicketsByStatus, closeTicket,
  updateTicketStatus, sendSignatureRequest, submitSignature,
} from "../controllers/ticket.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { upload } from "../utils/multer.js";

const router = express.Router();

router.get("/",               authenticate, getAllTickets);
router.get("/status/:status", authenticate, getTicketsByStatus);
router.get("/:id",            authenticate, getTicketById);

router.post("/raise",  authenticate, upload.single("attachment"), raiseTicket);
router.post("/assign", authenticate, authorize("SUPERADMIN", "MANAGER"), assignTicket);
router.post("/claim",  authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), claimTicket);

router.post("/:id/start", authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), startTimer);
router.post("/:id/pause", authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), pauseTimer);
router.post("/:id/stop",  authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), stopTimer);

// Send signature request email to user (engineer only)
router.post("/:id/request-signature", authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), sendSignatureRequest);

// User submits their signature
router.post("/:id/submit-signature", authenticate, submitSignature);

// Inline status dropdown update
router.patch("/:id/status", authenticate, updateTicketStatus);

router.post("/:id/sign",  authenticate, signTicket);
router.post("/:id/close", authenticate, closeTicket);

export default router;