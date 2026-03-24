import express from "express";
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  getInvoicesByTicket,
  regenerateInvoicePDF,
} from "../controllers/invoice.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Get all invoices (role-filtered in controller)
router.get("/", authenticate, getInvoices);

// Get invoices by ticket
router.get("/ticket/:ticketId", authenticate, getInvoicesByTicket);

// Get invoice by ID
router.get("/:id", authenticate, getInvoiceById);

// Create invoice (SUPERADMIN/MANAGER)
router.post("/", authenticate, authorize("SUPERADMIN", "MANAGER"), createInvoice);

// Update invoice / add extra charge (SUPERADMIN/MANAGER)
router.put("/:id", authenticate, authorize("SUPERADMIN", "MANAGER"), updateInvoice);

// Regenerate PDF for an existing invoice (all authenticated users can trigger for their own invoices)
router.post("/:id/regenerate-pdf", authenticate, regenerateInvoicePDF);

export default router;