import prisma from "../config/prisma.js";
import { sendEmail, sendEmailWithAttachment } from "../services/email.service.js";
import { generateInvoicePDF } from "../utils/invoiceGenerator.js";
import { createNotification } from "./notification.controller.js";

/* ─── Raw patch helper for columns not in Prisma client ─── */
const rawPatch = async (table, id, patches) => {
  for (const [col, val] of Object.entries(patches)) {
    if (val === undefined || val === null) continue;
    await prisma.$executeRawUnsafe(`UPDATE "${table}" SET "${col}" = $1 WHERE id = $2`, val, id);
  }
};

/* ─── Email HTML helper ─── */
const emailHtml = (heading, color, rows, footer = "") =>
  `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
    <div style="background:${color};padding:24px;border-radius:8px 8px 0 0;">
      <h2 style="color:white;margin:0;">${heading}</h2>
    </div>
    <div style="background:#F9FAFB;padding:24px;border-radius:0 0 8px 8px;border:1px solid #E5E7EB;">
      ${rows.map(([k, v]) => `<p style="color:#374151;margin:6px 0;"><strong>${k}:</strong> ${v}</p>`).join("")}
      ${footer ? `<hr style="border:1px solid #E5E7EB;margin:16px 0;"/><p style="color:#6B7280;font-size:13px;">${footer}</p>` : ""}
    </div>
  </div>`;

/* ================= RAISE TICKET ================= */
export const raiseTicket = async (req, res) => {
  try {
    const { title, description, priority, category, department } = req.body;
    const userId = req.user.id;
    if (!title || !description || !priority || !category)
      return res.status(400).json({ message: "All fields required" });

    const ticket = await prisma.ticket.create({
      data: {
        title, description, priority, category,
        attachment: req.file?.filename || null,
        createdById: userId, status: "OPEN",
      },
      include: { createdBy: { select: { id: true, email: true, username: true } } },
    });

    if (department) await rawPatch("Ticket", ticket.id, { department });

    const managers = await prisma.user.findMany({ where: { role: { in: ["SUPERADMIN", "MANAGER"] } } });
    for (const m of managers) {
      try {
        await sendEmail(m.email,
          `[New Ticket] ${ticket.title} — raised by ${ticket.createdBy.username}`,
          emailHtml("New Ticket Raised", "#1E3A5F", [
            ["Ticket ID", `TKT-${String(ticket.id).padStart(3, "0")}`],
            ["Title", ticket.title],
            ["Raised By", `${ticket.createdBy.username} (${ticket.createdBy.email})`],
            ["Priority", ticket.priority], ["Category", ticket.category],
            ["Description", ticket.description],
          ], "Please assign this ticket to the appropriate engineer."));
        await createNotification(m.id, "New Ticket Raised",
          `TKT-${String(ticket.id).padStart(3, "0")}: "${ticket.title}" raised by ${ticket.createdBy.username}. Please assign it.`, "info",
          `/tickets/${ticket.id}`);
      } catch (e) { console.error(`Notify manager failed:`, e); }
    }

    res.status(201).json(ticket);
  } catch (err) {
    console.error("❌ raiseTicket:", err);
    res.status(500).json({ message: "Failed to raise ticket: " + err.message });
  }
};

/* ================= ASSIGN TICKET ================= */
export const assignTicket = async (req, res) => {
  try {
    const { ticketId, assignedToId } = req.body;
    if (!ticketId || !assignedToId)
      return res.status(400).json({ message: "Ticket ID and assignee ID required" });

    const ticket = await prisma.ticket.update({
      where: { id: Number(ticketId) },
      data: { assignedToId: Number(assignedToId), status: "OPEN" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    const fields = [
      ["Ticket ID", `TKT-${String(ticket.id).padStart(3, "0")}`],
      ["Title", ticket.title], ["Priority", ticket.priority],
      ["Category", ticket.category], ["Description", ticket.description],
    ];

    // Notify engineer
    try {
      await sendEmail(ticket.assignedTo.email,
        `[Ticket Assigned] TKT-${String(ticket.id).padStart(3, "0")}: ${ticket.title}`,
        emailHtml("Ticket Assigned to You", "#1D4ED8", fields, "Start the timer when you begin work."));
      await createNotification(ticket.assignedTo.id, "Ticket Assigned to You",
        `TKT-${String(ticket.id).padStart(3, "0")}: "${ticket.title}" has been assigned to you.`, "assignment");
    } catch (e) { console.error("Notify engineer failed:", e); }

    // Notify ticket creator (user)
    try {
      await createNotification(ticket.createdBy.id, "Your Ticket Has Been Assigned",
        `TKT-${String(ticket.id).padStart(3, "0")}: "${ticket.title}" has been assigned to ${ticket.assignedTo.username}.`, "info",
        `/tickets/${ticket.id}`);
    } catch (e) { console.error("Notify user failed:", e); }

    // Notify all managers/superadmins (assignment confirmation)
    try {
      const managers = await prisma.user.findMany({ where: { role: { in: ["SUPERADMIN", "MANAGER"] } } });
      for (const m of managers) {
        await createNotification(m.id, "Ticket Assigned",
          `TKT-${String(ticket.id).padStart(3, "0")}: "${ticket.title}" assigned to ${ticket.assignedTo.username}.`, "assignment",
          `/tickets/${ticket.id}`);
      }
    } catch (e) { console.error("Notify managers failed:", e); }

    res.json(ticket);
  } catch (err) {
    console.error("❌ assignTicket:", err);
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
      data: { assignedToId: userId, status: "OPEN" },
      include: {
        createdBy: { select: { email: true, username: true } },
        assignedTo: { select: { email: true, username: true } },
      },
    });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: "Failed to claim ticket: " + err.message });
  }
};

/* ================= START TIMER ================= */
export const startTimer = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId = req.user.id;
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId) return res.status(403).json({ message: "Not authorized" });
    if (ticket.timerStart) return res.json(ticket);
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { timerStart: new Date(), status: "IN_PROGRESS" },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Failed to start timer: " + err.message });
  }
};

/* ================= PAUSE TIMER ================= */
export const pauseTimer = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId = req.user.id;
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId) return res.status(403).json({ message: "Not authorized" });
    if (!ticket.timerStart) return res.status(400).json({ message: "Timer not running" });
    const elapsed = (Date.now() - new Date(ticket.timerStart).getTime()) / 60000;
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { accumulatedTime: { increment: elapsed }, timerStart: null },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Failed to pause timer: " + err.message });
  }
};

/* ================= SEND SIGNATURE REQUEST (engineer → user) ================= */
export const sendSignatureRequest = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId = req.user.id;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId) return res.status(403).json({ message: "Not authorized" });

    await rawPatch("Ticket", ticketId, { signatureRequested: true });

    const signUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/tickets/${ticketId}?sign=1`;

    // Email to user
    try {
      await sendEmail(
        ticket.createdBy.email,
        `[Signature Required] ${ticket.title} — Ticket Closure Request`,
        `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#EA580C;padding:24px;border-radius:8px 8px 0 0;">
            <h2 style="color:white;margin:0;">✍️ Your Signature Required</h2>
            <p style="color:#FED7AA;margin:6px 0 0;">Subject: ${ticket.title} — Signature for closing the ticket</p>
          </div>
          <div style="background:#FFF7ED;padding:24px;border-radius:0 0 8px 8px;border:1px solid #FED7AA;">
            <p>Dear <strong>${ticket.createdBy.username}</strong>,</p>
            <p>Your ticket <strong>TKT-${String(ticketId).padStart(3, "0")}: ${ticket.title}</strong> has been resolved by engineer <strong>${ticket.assignedTo?.username}</strong>.</p>
            <p>We need your signature for closing the ticket and generating the invoice.</p>
            <p><strong>Click the button below to open the signature pad:</strong></p>
            <div style="text-align:center;margin:28px 0;">
              <a href="${signUrl}"
                 style="background:#EA580C;color:white;padding:14px 32px;border-radius:8px;
                        text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">
                ✍️ Click Here to Sign &amp; Close Ticket
              </a>
            </div>
            <hr style="border:1px solid #FED7AA;margin:16px 0;"/>
            <p style="color:#6B7280;font-size:13px;">
              ⏱️ If you do not sign within 48 hours, the ticket will be automatically closed and invoice generated.
            </p>
          </div>
        </div>`
      );
    } catch (e) { console.error("Email failed:", e); }

    // In-app notification to user
    await createNotification(
      ticket.createdBy.id,
      `Signature Required — ${ticket.title}`,
      `TKT-${String(ticketId).padStart(3, "0")}: Your signature is needed for closing the ticket and generating the invoice. Click to open the signature pad.`,
      "info",
      `/tickets/${ticketId}?sign=1`
    );

    res.json({ message: "Signature request sent" });
  } catch (err) {
    console.error("❌ sendSignatureRequest:", err);
    res.status(500).json({ message: "Failed to send signature request: " + err.message });
  }
};

/* ================= SUBMIT USER SIGNATURE ================= */
export const submitSignature = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const { signatureData } = req.body;
    const userId = req.user.id;

    if (!signatureData) return res.status(400).json({ message: "Signature data required" });

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.createdById !== userId) return res.status(403).json({ message: "Only ticket creator can sign" });

    await prisma.ticket.update({
      where: { id: ticketId },
      data: { signed: true, signedAt: new Date() },
    });
    await rawPatch("Ticket", ticketId, { signatureData });

    // Notify engineer
    if (ticket.assignedTo) {
      await createNotification(
        ticket.assignedTo.id,
        "✅ User Signature Received",
        `TKT-${String(ticketId).padStart(3, "0")}: "${ticket.title}" signed by ${ticket.createdBy.username}. You can now mark it as completed and generate the invoice.`,
        "info"
      );
    }

    // Notify user (confirmation)
    await createNotification(
      ticket.createdBy.id,
      "Signature Submitted",
      `Your signature for TKT-${String(ticketId).padStart(3, "0")}: "${ticket.title}" has been recorded.`,
      "info"
    );

    const updated = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    res.json(updated);
  } catch (err) {
    console.error("❌ submitSignature:", err);
    res.status(500).json({ message: "Failed to submit signature: " + err.message });
  }
};

/* ================= STOP TIMER / MARK COMPLETED + GENERATE INVOICE ================= */
export const stopTimer = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId = req.user.id;
    const { serviceCharge } = req.body;

    if (!serviceCharge || Number(serviceCharge) <= 0 || Number(serviceCharge) % 100 !== 0)
      return res.status(400).json({ message: "A valid service charge (multiple of ₹100) is required" });

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId) return res.status(403).json({ message: "Not authorized" });

    if (!ticket.signed) {
      return res.status(400).json({
        message: "User signature required before generating invoice. Send a signature request first.",
        requiresSignature: true,
      });
    }

    const now = new Date();
    const elapsed = ticket.timerStart ? (now.getTime() - new Date(ticket.timerStart).getTime()) / 60000 : 0;

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        accumulatedTime: { increment: elapsed },
        timerEnd: now, timerStart: null,
        status: "COMPLETED", closedAt: now,
      },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    await rawPatch("Ticket", ticketId, { serviceCharge: Number(serviceCharge) });

    // Create invoice + PDF
    try {
      const existing = await prisma.invoice.findFirst({ where: { ticketId } });
      if (!existing) {
        const invoice = await prisma.invoice.create({
          data: {
            ticketId, baseCharge: Number(serviceCharge),
            extraCharge: 0, totalCharge: Number(serviceCharge),
            description: `Service completed by ${updatedTicket.assignedTo.username}`,
          },
        });

        let pdfBuffer = null;
        try {
          const r = await generateInvoicePDF(updatedTicket, invoice);
          // Store PDF as base64 in DB — no files written to disk
          await prisma.$executeRawUnsafe(
            `UPDATE "Invoice" SET "pdfBase64" = $1 WHERE id = $2`,
            r.pdfBase64, invoice.id
          );
          pdfBuffer = r.pdfBuffer;
          console.log(`✅ Invoice PDF stored in DB for Invoice #${invoice.id}`);
        } catch (e) { console.error("PDF generation failed:", e); }

        const invoiceHtml = emailHtml("Invoice Generated", "#EA580C", [
          ["Ticket", `TKT-${String(ticketId).padStart(3, "0")} — ${updatedTicket.title}`],
          ["Service Charge", `₹${serviceCharge}`],
          ["Completed By", updatedTicket.assignedTo.username],
          ["Date", now.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })],
        ], "Invoice is attached to this email.");

        const ticketLink = `/tickets/${ticketId}`;

        // Notify user — attach PDF buffer directly to email
        try {
          const attachments = pdfBuffer ? [{ filename: `invoice_${invoice.id}.pdf`, content: pdfBuffer }] : [];
          await sendEmailWithAttachment(updatedTicket.createdBy.email,
            `[Invoice Generated] TKT-${String(ticketId).padStart(3, "0")}: ${updatedTicket.title}`,
            invoiceHtml, attachments);
          await createNotification(updatedTicket.createdBy.id, "Invoice Generated",
            `TKT-${String(ticketId).padStart(3, "0")}: "${updatedTicket.title}" — Invoice: ₹${serviceCharge}`, "invoice", ticketLink);
        } catch (e) { console.error("Notify user failed:", e); }

        // Notify engineer
        await createNotification(updatedTicket.assignedTo.id, "Invoice Generated",
          `Invoice for TKT-${String(ticketId).padStart(3, "0")} generated. Amount: ₹${serviceCharge}`, "invoice", ticketLink);

        // Notify managers
        const managers = await prisma.user.findMany({ where: { role: { in: ["SUPERADMIN", "MANAGER"] } } });
        for (const m of managers) {
          try {
            const attachments = pdfBuffer ? [{ filename: `invoice_${invoice.id}.pdf`, content: pdfBuffer }] : [];
            await sendEmailWithAttachment(m.email,
              `[Invoice Created] TKT-${String(ticketId).padStart(3, "0")}: ${updatedTicket.title}`,
              invoiceHtml, attachments);
            await createNotification(m.id, "Invoice Created",
              `TKT-${String(ticketId).padStart(3, "0")}: "${updatedTicket.title}" by ${updatedTicket.assignedTo.username}. ₹${serviceCharge}`, "invoice", ticketLink);
          } catch (e) { console.error(`Notify manager failed:`, e); }
        }
      }
    } catch (e) { console.error("Invoice error:", e); }

    res.json(updatedTicket);
  } catch (err) {
    console.error("❌ stopTimer:", err);
    res.status(500).json({ message: "Failed to complete ticket: " + err.message });
  }
};

/* ================= UPDATE TICKET STATUS ================= */
export const updateTicketStatus = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const { status } = req.body;
    const user = req.user;
    const valid = ["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"];
    if (!valid.includes(status)) return res.status(400).json({ message: "Invalid status" });

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const isAdmin = user.role === "SUPERADMIN" || user.role === "MANAGER";
    const isEngineer = (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") && ticket.assignedToId === user.id;
    if (!isAdmin && !isEngineer) return res.status(403).json({ message: "Not authorized" });

    const data = { status };
    if (status === "CLOSED") data.closedAt = new Date();

    const updated = await prisma.ticket.update({
      where: { id: ticketId }, data,
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    if (status === "CLOSED") {
      const allIds = [updated.createdBy?.id, updated.assignedTo?.id].filter(Boolean);
      const managers = await prisma.user.findMany({ where: { role: { in: ["SUPERADMIN", "MANAGER"] } } });
      managers.forEach((m) => { if (!allIds.includes(m.id)) allIds.push(m.id); });
      for (const uid of allIds) {
        await createNotification(uid, "Ticket Closed",
          `TKT-${String(ticketId).padStart(3, "0")}: "${updated.title}" has been closed.`, "info");
      }
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Failed to update status: " + err.message });
  }
};

/* ================= SIGN TICKET (legacy) ================= */
export const signTicket = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const { signature } = req.body;
    if (!signature) return res.status(400).json({ message: "Signature required" });
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { signed: true, signedAt: new Date(), closedAt: new Date(), status: "CLOSED" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    res.json(updated);
  } catch (err) {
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

    const allIds = [ticket.createdBy?.id, ticket.assignedTo?.id].filter(Boolean);
    const managers = await prisma.user.findMany({ where: { role: { in: ["SUPERADMIN", "MANAGER"] } } });
    managers.forEach((m) => { if (!allIds.includes(m.id)) allIds.push(m.id); });
    for (const uid of allIds) {
      await createNotification(uid, "Ticket Closed",
        `TKT-${String(ticketId).padStart(3, "0")}: "${ticket.title}" has been closed.`, "info");
    }

    res.json({ message: "Ticket closed", ticket });
  } catch (err) {
    res.status(500).json({ message: "Failed to close ticket: " + err.message });
  }
};

/* ================= GET ALL TICKETS ================= */
export const getAllTickets = async (req, res) => {
  try {
    const user = req.user;
    let where = {};
    if (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") where = { assignedToId: user.id };
    else if (user.role === "USER") where = { createdById: user.id };

    const tickets = await prisma.ticket.findMany({
      where, orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    if (tickets.length > 0) {
      try {
        const ids = tickets.map((t) => t.id);
        const rows = await prisma.$queryRawUnsafe(
          `SELECT id, "department", "serviceCharge", "signatureRequested", "signatureData" FROM "Ticket" WHERE id = ANY($1::int[])`, ids
        );
        const map = Object.fromEntries(rows.map((r) => [r.id, r]));
        tickets.forEach((t) => Object.assign(t, map[t.id] || {}));
      } catch (e) { /* columns may not exist yet */ }
    }

    res.json(tickets);
  } catch (err) {
    console.error("❌ getAllTickets:", err);
    res.status(500).json({ message: "Failed to fetch tickets" });
  }
};

/* ================= GET TICKET BY ID ================= */
export const getTicketById = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    try {
      const rows = await prisma.$queryRawUnsafe(
        `SELECT "department", "serviceCharge", "signatureRequested", "signatureData" FROM "Ticket" WHERE id = $1`, ticketId
      );
      if (rows.length > 0) Object.assign(ticket, rows[0]);
    } catch (e) { /* columns may not exist yet */ }

    res.json(ticket);
  } catch (err) {
    console.error("❌ getTicketById:", err);
    res.status(500).json({ message: "Failed to fetch ticket" });
  }
};

/* ================= GET TICKETS BY STATUS ================= */
export const getTicketsByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    if (!["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"].includes(status))
      return res.status(400).json({ message: "Invalid status" });

    const tickets = await prisma.ticket.findMany({
      where: { status }, orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch tickets" });
  }
};