import prisma from "../config/prisma.js";
import { sendEmail } from "../services/email.service.js";
import { generateInvoicePDF } from "../utils/invoiceGenerator.js";
import { createNotification } from "./notification.controller.js";

/* ================= RAISE TICKET ================= */
export const raiseTicket = async (req, res) => {
  try {
    const { title, description, priority, category, department } = req.body;
    const userId = req.user.id;

    if (!title || !description || !priority || !category) {
      return res.status(400).json({ message: "All fields required" });
    }

    // Store attachment as relative path so it can be served by Express static
    // e.g. file uploaded → uploads/1234567890-photo.png → stored as "1234567890-photo.png"
    // Accessible at: GET /uploads/1234567890-photo.png
    const attachmentPath = req.file?.filename || null;

    // Create ticket without department (department column added via migration,
    // may not be in Prisma client yet — we patch it via raw SQL below)
    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        priority,
        category,
        attachment: attachmentPath || null,  //  FIXED: was sending undefined
        createdById: userId,
        status: "OPEN",
      },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
      },
    });

    //  Patch department via raw SQL (bypasses stale Prisma client)
    if (department) {
      try {
        await prisma.$executeRaw`
          UPDATE "Ticket" SET "department" = ${department} WHERE id = ${ticket.id}
        `;
      } catch (deptErr) {
        console.warn("department column not in DB yet — run migration SQL:", deptErr.message);
      }
    }

    console.log(` Ticket created: ${ticket.title} (ID: ${ticket.id})`);

    // Notify all SUPERADMIN / MANAGER
    const managers = await prisma.user.findMany({
      where: { role: { in: ["SUPERADMIN", "MANAGER"] } },
    });

    for (const manager of managers) {
      try {
        await sendEmail(
          manager.email,
          `[New Ticket] ${ticket.title} — raised by ${ticket.createdBy.username}`,
          `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#1E3A5F;padding:24px;border-radius:8px 8px 0 0;">
              <h2 style="color:white;margin:0;">New Ticket Raised</h2>
            </div>
            <div style="background:#F0F4FF;padding:24px;border-radius:0 0 8px 8px;border:1px solid #DBEAFE;">
              <p><strong>Ticket ID:</strong> TKT-${String(ticket.id).padStart(3, "0")}</p>
              <p><strong>Title:</strong> ${ticket.title}</p>
              <p><strong>Raised By:</strong> ${ticket.createdBy.username} (${ticket.createdBy.email})</p>
              <p><strong>Priority:</strong> ${ticket.priority}</p>
              <p><strong>Category:</strong> ${ticket.category}</p>
              <p><strong>Description:</strong> ${ticket.description}</p>
              <hr style="border:1px solid #DBEAFE;margin:16px 0;"/>
              <p style="color:#6B7280;font-size:13px;">Please assign this ticket to the appropriate engineer.</p>
            </div>
          </div>`
        );

        await createNotification(
          manager.id,
          "New Ticket Raised",
          `TKT-${String(ticket.id).padStart(3, "0")}: "${ticket.title}" raised by ${ticket.createdBy.username}. Please assign it.`,
          "info"
        );
      } catch (err) {
        console.error(`Failed to notify manager ${manager.email}:`, err);
      }
    }

    res.status(201).json(ticket);
  } catch (err) {
    console.error(" Error raising ticket:", err);
    res.status(500).json({ message: "Failed to raise ticket: " + err.message });
  }
};

/* ================= ASSIGN TICKET ================= */
export const assignTicket = async (req, res) => {
  try {
    const { ticketId, assignedToId } = req.body;

    if (!ticketId || !assignedToId) {
      return res.status(400).json({ message: "Ticket ID and assignee ID required" });
    }

    const ticket = await prisma.ticket.update({
      where: { id: Number(ticketId) },
      data: { assignedToId: Number(assignedToId), status: "IN_PROGRESS" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticket.id} assigned to ${ticket.assignedTo.username}`);

    try {
      await sendEmail(
        ticket.assignedTo.email,
        `[Ticket Assigned] TKT-${String(ticket.id).padStart(3, "0")}: ${ticket.title}`,
        `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#1D4ED8;padding:24px;border-radius:8px 8px 0 0;">
            <h2 style="color:white;margin:0;">Ticket Assigned to You</h2>
          </div>
          <div style="background:#EFF6FF;padding:24px;border-radius:0 0 8px 8px;border:1px solid #BFDBFE;">
            <p><strong>Ticket ID:</strong> TKT-${String(ticket.id).padStart(3, "0")}</p>
            <p><strong>Title:</strong> ${ticket.title}</p>
            <p><strong>Priority:</strong> ${ticket.priority}</p>
            <p><strong>Category:</strong> ${ticket.category}</p>
            <p><strong>Description:</strong> ${ticket.description}</p>
            <hr style="border:1px solid #BFDBFE;margin:16px 0;"/>
            <p style="color:#6B7280;font-size:13px;">Please start the timer when you begin work.</p>
          </div>
        </div>`
      );

      await createNotification(
        ticket.assignedTo.id,
        "Ticket Assigned to You",
        `TKT-${String(ticket.id).padStart(3, "0")}: "${ticket.title}" has been assigned to you. Please begin work at your earliest.`,
        "assignment"
      );
    } catch (err) {
      console.error("Failed to notify engineer:", err);
    }

    res.json(ticket);
  } catch (err) {
    console.error(" Error assigning ticket:", err);
    res.status(500).json({ message: "Failed to assign ticket: " + err.message });
  }
};

/* ================= CLAIM TICKET ================= */
export const claimTicket = async (req, res) => {
  try {
    const { ticketId } = req.body;
    const userId = req.user.id;
    if (!ticketId) return res.status(400).json({ message: "Ticket ID required" });

    const ticket = await prisma.ticket.update({
      where: { id: Number(ticketId) },
      data: { assignedToId: userId, status: "IN_PROGRESS" },
      include: {
        createdBy: { select: { email: true, username: true } },
        assignedTo: { select: { email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticket.id} claimed by user ${userId}`);
    res.json(ticket);
  } catch (err) {
    console.error(" Error claiming ticket:", err);
    res.status(500).json({ message: "Failed to claim ticket: " + err.message });
  }
};

/* ================= START/RESUME TIMER ================= */
export const startTimer = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId   = req.user.id;

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId)
      return res.status(403).json({ message: "Not authorized to start this ticket" });
    if (ticket.timerStart) return res.json(ticket);

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { timerStart: new Date(), status: "IN_PROGRESS" },
    });

    console.log(`⏱ Timer started for Ticket #${ticketId}`);
    res.json(updated);
  } catch (err) {
    console.error(" Error starting timer:", err);
    res.status(500).json({ message: "Failed to start timer: " + err.message });
  }
};

/* ================= PAUSE TIMER ================= */
export const pauseTimer = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId   = req.user.id;

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId)
      return res.status(403).json({ message: "Not authorized to pause this ticket" });
    if (!ticket.timerStart)
      return res.status(400).json({ message: "Timer is not running" });

    const elapsed = (Date.now() - new Date(ticket.timerStart).getTime()) / 60000;

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { accumulatedTime: { increment: elapsed }, timerStart: null },
    });

    console.log(`⏸ Timer paused for Ticket #${ticketId}, +${elapsed.toFixed(2)} min`);
    res.json(updated);
  } catch (err) {
    console.error(" Error pausing timer:", err);
    res.status(500).json({ message: "Failed to pause timer: " + err.message });
  }
};

/* ================= STOP TIMER / MARK COMPLETED ================= */
export const stopTimer = async (req, res) => {
  try {
    const ticketId    = Number(req.params.id);
    const userId      = req.user.id;
    const { serviceCharge } = req.body;

    if (!serviceCharge || Number(serviceCharge) <= 0 || Number(serviceCharge) % 100 !== 0) {
      return res.status(400).json({
        message: "A valid service charge (multiple of ₹100) is required to mark as completed",
      });
    }

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId)
      return res.status(403).json({ message: "Not authorized to complete this ticket" });

    const now     = new Date();
    const elapsed = ticket.timerStart
      ? (now.getTime() - new Date(ticket.timerStart).getTime()) / 60000
      : 0;

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        accumulatedTime: { increment: elapsed },
        timerEnd:     now,
        timerStart:   null,
        status:       "COMPLETED",
        serviceCharge: Number(serviceCharge),  // ← saved to DB
      },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticketId} COMPLETED — charge: ₹${serviceCharge}`);

    // ── Auto-create Invoice + generate PDF + store pdfUrl in DB ──
    try {
      const existingInvoice = await prisma.invoice.findFirst({ where: { ticketId } });

      if (!existingInvoice) {
        // 1. Create invoice record (no pdfUrl yet)
        const invoice = await prisma.invoice.create({
          data: {
            ticketId,
            baseCharge:  Number(serviceCharge),
            extraCharge: 0,
            totalCharge: Number(serviceCharge),
            description: `Service completed by ${updatedTicket.assignedTo.username}`,
          },
        });

        // 2. Generate PDF — returns { filePath, relativePath }
        let filePath     = null;
        let relativePath = null;
        try {
          const result = await generateInvoicePDF(updatedTicket, invoice);
          filePath     = result.filePath;
          relativePath = result.relativePath;

          // 3. Save relativePath to Invoice.pdfUrl in DB
          await prisma.invoice.update({
            where: { id: invoice.id },
            data:  { pdfUrl: relativePath },
          });

          console.log(`📄 Invoice PDF saved: ${relativePath}`);
        } catch (pdfErr) {
          console.error("PDF generation failed (non-fatal):", pdfErr);
        }

        const invoiceHtml = `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#EA580C;padding:24px;border-radius:8px 8px 0 0;">
              <h2 style="color:white;margin:0;">Invoice Generated</h2>
            </div>
            <div style="background:#FFF7ED;padding:24px;border-radius:0 0 8px 8px;border:1px solid #FED7AA;">
              <p><strong>Ticket:</strong> TKT-${String(ticketId).padStart(3, "0")} — ${updatedTicket.title}</p>
              <p><strong>Service Charge:</strong> ₹${serviceCharge}</p>
              <p><strong>Completed By:</strong> ${updatedTicket.assignedTo.username}</p>
              <p><strong>Completed On:</strong> ${now.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}</p>
              <hr style="border:1px solid #FED7AA;margin:16px 0;"/>
              <p style="color:#6B7280;font-size:13px;">Invoice is attached. Contact support for queries.</p>
            </div>
          </div>`;

        // 4. Email ticket creator with PDF attached
        try {
          await sendEmail(
            updatedTicket.createdBy.email,
            `[Invoice Generated] TKT-${String(ticketId).padStart(3, "0")}: ${updatedTicket.title}`,
            invoiceHtml,
            filePath   // attachment
          );
          await createNotification(
            updatedTicket.createdBy.id,
            "Invoice Generated for Your Ticket",
            `TKT-${String(ticketId).padStart(3, "0")}: "${updatedTicket.title}" completed. Invoice: ₹${serviceCharge}`,
            "invoice"
          );
        } catch (e) {
          console.error("Failed to notify ticket creator:", e);
        }

        // 5. Email all managers with PDF attached
        const managers = await prisma.user.findMany({
          where: { role: { in: ["SUPERADMIN", "MANAGER"] } },
        });
        for (const manager of managers) {
          try {
            await sendEmail(
              manager.email,
              `[Invoice Created] TKT-${String(ticketId).padStart(3, "0")}: ${updatedTicket.title}`,
              invoiceHtml,
              filePath
            );
            await createNotification(
              manager.id,
              "Invoice Created",
              `TKT-${String(ticketId).padStart(3, "0")}: "${updatedTicket.title}" completed by ${updatedTicket.assignedTo.username}. Invoice: ₹${serviceCharge}`,
              "invoice"
            );
          } catch (e) {
            console.error(`Failed to notify manager ${manager.email}:`, e);
          }
        }
      }
    } catch (invErr) {
      console.error("Invoice error (non-fatal):", invErr);
    }

    res.json(updatedTicket);
  } catch (err) {
    console.error(" Error completing ticket:", err);
    res.status(500).json({ message: "Failed to complete ticket: " + err.message });
  }
};

/* ================= UPDATE TICKET STATUS (inline dropdown) ================= */
export const updateTicketStatus = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const { status } = req.body;
    const user = req.user;

    const validStatuses = ["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"];
    if (!validStatuses.includes(status))
      return res.status(400).json({ message: "Invalid status" });

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const isAdminOrManager   = user.role === "SUPERADMIN" || user.role === "MANAGER";
    const isAssignedEngineer =
      (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") &&
      ticket.assignedToId === user.id;

    if (!isAdminOrManager && !isAssignedEngineer)
      return res.status(403).json({ message: "Not authorized to update this ticket status" });

    const data = { status };
    if (status === "CLOSED") data.closedAt = new Date();

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data,
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticketId} status → ${status}`);
    res.json(updated);
  } catch (err) {
    console.error(" Error updating ticket status:", err);
    res.status(500).json({ message: "Failed to update ticket status: " + err.message });
  }
};

/* ================= SIGN TICKET ================= */
export const signTicket = async (req, res) => {
  try {
    const { signature } = req.body;
    const ticketId = Number(req.params.id);
    if (!signature) return res.status(400).json({ message: "Signature required" });

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { signed: true, signedAt: new Date(), closedAt: new Date(), status: "CLOSED" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticketId} signed and closed`);
    res.json(updated);
  } catch (err) {
    console.error(" Error signing ticket:", err);
    res.status(500).json({ message: "Failed to sign ticket: " + err.message });
  }
};

/* ================= CLOSE TICKET ================= */
export const closeTicket = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);

    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: "CLOSED", closedAt: new Date() },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticketId} closed`);
    res.json({ message: "Ticket closed successfully", ticket });
  } catch (err) {
    console.error(" Error closing ticket:", err);
    res.status(500).json({ message: "Failed to close ticket: " + err.message });
  }
};

/* ================= GET ALL TICKETS ================= */
export const getAllTickets = async (req, res) => {
  try {
    const user = req.user;
    let where  = {};
    if (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER")
      where = { assignedToId: user.id };
    else if (user.role === "USER")
      where = { createdById: user.id };

    const tickets = await prisma.ticket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    res.json(tickets);
  } catch (err) {
    console.error(" Error fetching tickets:", err);
    res.status(500).json({ message: "Failed to fetch tickets" });
  }
};

/* ================= GET TICKET BY ID ================= */
export const getTicketById = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const ticket   = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    res.json(ticket);
  } catch (err) {
    console.error(" Error fetching ticket:", err);
    res.status(500).json({ message: "Failed to fetch ticket" });
  }
};

/* ================= GET TICKETS BY STATUS ================= */
export const getTicketsByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const valid = ["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"];
    if (!valid.includes(status))
      return res.status(400).json({ message: "Invalid status" });

    const tickets = await prisma.ticket.findMany({
      where: { status },
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    res.json(tickets);
  } catch (err) {
    console.error(" Error fetching tickets by status:", err);
    res.status(500).json({ message: "Failed to fetch tickets" });
  }
};