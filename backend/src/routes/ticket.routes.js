import express from "express";
import { 
  raiseTicket,
  startTimer,
  stopTimer,
  assignTicket,
  claimTicket,
  signTicket,
  getAllTickets,
  getTicketsByStatus,
  closeTicket
} from "../controllers/ticket.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { upload } from "../utils/multer.js";

const router = express.Router();

// Get all tickets
router.get("/", authenticate, getAllTickets);

// Get tickets by status
router.get("/status/:status", authenticate, getTicketsByStatus);

// Create new ticket
router.post(
  "/raise",
  authenticate,
  upload.single("attachment"),
  raiseTicket
);

// Assign ticket (by SUPERADMIN/MANAGER)
router.post(
  "/assign",
  authenticate,
  authorize("SUPERADMIN", "MANAGER"),
  assignTicket
);

// Claim ticket (by Support / Network Engineers)
router.post(
  "/claim",
  authenticate,
  authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"),
  claimTicket
);

// Start timer (engineers)
router.post("/:id/start", authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), startTimer);

// Stop timer (engineers)
router.post("/:id/stop", authenticate, authorize("SUPPORT_ENGINEER", "NETWORK_ENGINEER"), stopTimer);

// Sign ticket
router.post("/:id/sign", authenticate, signTicket);

// Close ticket
router.post("/:id/close", authenticate, closeTicket);

export default router;
