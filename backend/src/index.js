import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";                          // ← ADDED
import { fileURLToPath } from "url";              // ← ADDED (needed for __dirname in ESM)
import authRoutes         from "./routes/auth.routes.js";
import ticketRoutes       from "./routes/ticket.routes.js";
import userRoutes         from "./routes/user.routes.js";
import invoiceRoutes      from "./routes/invoice.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import cron from "node-cron";
import { autoCloseTickets } from "./Jobs/autoClose.job.js";

dotenv.config();

// __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());

// ── Static file serving ──────────────────────────────────────────
// Using absolute path (process.cwd()/uploads) so it works regardless
// of where Node.js is started from.
//
// Ticket attachments : GET /uploads/<filename>
// Invoice PDFs       : GET /uploads/invoices/<filename>
//
// The uploads/ folder is at the ROOT of the backend project, e.g.:
//   backend/
//     uploads/
//       1234567890-photo.png          ← ticket attachment
//       invoices/
//         invoice_1_ticket_3.pdf      ← generated invoice PDF
//
const uploadsDir = path.join(process.cwd(), "uploads"); // ← FIXED: absolute path
app.use("/uploads", express.static(uploadsDir));

// ── API routes ────────────────────────────────────────────────────
app.use("/api/auth",          authRoutes);
app.use("/api/tickets",       ticketRoutes);
app.use("/api/users",         userRoutes);
app.use("/api/invoices",      invoiceRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/", (req, res) => res.send("IT Service Desk API is running"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Auto-close tickets every hour
cron.schedule("0 * * * *", autoCloseTickets);