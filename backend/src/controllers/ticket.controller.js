import prisma from "../config/prisma.js";
import { sendEmail } from "../services/email.service.js";
import { generateInvoice } from "../utils/invoiceGenerator.js";
import { createNotification } from "./notification.controller.js";

/* ================= RAISE TICKET ================= */
export const raiseTicket = async (req, res) => {
  try {
    const { title, description, priority, category } = req.body;
    const userId = req.user.id;

    if (!title || !description || !priority || !category) {
      return res.status(400).json({ message: "All fields required" });
    }

    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        priority,
        category,
        attachment: req.file?.filename,
        createdById: userId,
        status: "OPEN",
      },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket created: ${ticket.title} (ID: ${ticket.id})`);

    // Notify team head (SUPERADMIN or MANAGER)
    const managers = await prisma.user.findMany({
      where: { role: { in: ["SUPERADMIN", "MANAGER"] } },
    });

    for (const manager of managers) {
      try {
        await sendEmail(
          manager.email,
          `New Ticket Raised: ${ticket.title}`,
          `<p>A new ticket <b>${ticket.title}</b> has been raised by <b>${ticket.createdBy.username}</b>.</p>
           <p>Description: ${ticket.description}</p>
           <p>Priority: ${ticket.priority}</p>`
        );

        // Create notification for manager
        await createNotification(
          manager.id,
          "New Ticket Raised",
          `Ticket #${ticket.id}: ${ticket.title} needs assignment`,
          "info"
        );
      } catch (err) {
        console.error(`Failed to notify ${manager.email}:`, err);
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
      data: {
        assignedToId: Number(assignedToId),
        status: "IN_PROGRESS",
      },
      include: {
        createdBy: { select: { email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    console.log(` Ticket #${ticket.id} assigned to user ${assignedToId}`);

    // Notify assigned engineer
    try {
      await sendEmail(
        ticket.assignedTo.email,
        `Ticket Assigned: ${ticket.title}`,
        `<p>You have been assigned <b>Ticket #${ticket.id}: ${ticket.title}</b></p>
         <p>Description: ${ticket.description}</p>
         <p>Priority: ${ticket.priority}</p>
         <p>Start the timer when you begin work.</p>`
      );

      // Create notification for assigned engineer
      await createNotification(
        ticket.assignedTo.id,
        "Ticket Assigned",
        `You have been assigned to Ticket #${ticket.id}: ${ticket.title}`,
        "assignment"
      );
    } catch (err) {
      console.error(`Failed to notify engineer:`, err);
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

    if (!ticketId) {
      return res.status(400).json({ message: "Ticket ID required" });
    }

    const ticket = await prisma.ticket.update({
      where: { id: Number(ticketId) },
      data: {
        assignedToId: userId,
        status: "IN_PROGRESS",
      },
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
    const userId = req.user.id;

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }
    if (ticket.assignedToId !== userId) {
      return res.status(403).json({ message: "Not authorized to start this ticket" });
    }

    // if timer already running, just return the existing record
    if (ticket.timerStart) {
      return res.json(ticket);
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        timerStart: new Date(),
        status: "IN_PROGRESS",
      },
    });

    console.log(` Timer started/resumed for Ticket #${ticketId}`);
    res.json(updatedTicket);
  } catch (err) {
    console.error(" Error starting timer:", err);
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
    if (ticket.assignedToId !== userId) {
      return res.status(403).json({ message: "Not authorized to pause this ticket" });
    }
    if (!ticket.timerStart) {
      return res.status(400).json({ message: "Timer is not running" });
    }

    const now = new Date();
    const elapsedMinutes = (now - new Date(ticket.timerStart)) / (1000 * 60);

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        accumulatedTime: { increment: elapsedMinutes },
        timerStart: null,
      },
    });

    console.log(` Timer paused for Ticket #${ticketId}, added ${elapsedMinutes.toFixed(2)} min`);
    res.json(updatedTicket);
  } catch (err) {
    console.error(" Error pausing timer:", err);
    res.status(500).json({ message: "Failed to pause timer: " + err.message });
  }
};

/* ================= STOP TIMER (COMPLETE) ================= */
export const stopTimer = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);
    const userId = req.user.id;

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (ticket.assignedToId !== userId) {
      return res.status(403).json({ message: "Not authorized to stop this ticket" });
    }

    const now = new Date();
    let elapsedMinutes = 0;
    if (ticket.timerStart) {
      elapsedMinutes = (now - new Date(ticket.timerStart)) / (1000 * 60);
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        accumulatedTime: { increment: elapsedMinutes },
        timerEnd: now,
        status: "COMPLETED",
        timerStart: null,
      },
    });

    console.log(` Timer stopped/completed for Ticket #${ticketId}, added ${elapsedMinutes.toFixed(2)} min`);
    res.json(updatedTicket);
  } catch (err) {
    console.error(" Error stopping timer:", err);
    res.status(500).json({ message: "Failed to stop timer: " + err.message });
  }
};

/* ================= SIGN TICKET ================= */
export const signTicket = async (req, res) => {
  try {
    const { signature } = req.body;
    const ticketId = Number(req.params.id);

    if (!signature) {
      return res.status(400).json({ message: "Signature required" });
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        signed: true,
        signedAt: new Date(),
        closedAt: new Date(),
        status: "CLOSED",
      },
      include: {
        createdBy: { select: { email: true, username: true } },
        assignedTo: { select: { email: true, username: true } },
      },
    });

    console.log(`Ticket #${ticketId} signed and closed`);

    // Generate Invoice
    try {
      const invoicePath = await generateInvoice(updatedTicket);

      // Send emails
      await sendEmail(
        updatedTicket.createdBy.email,
        `Ticket Closed: ${updatedTicket.title}`,
        `<p>Your ticket has been completed and signed.</p>
         <p>Invoice is attached.</p>`
      );

      if (updatedTicket.assignedTo) {
        await sendEmail(
          updatedTicket.assignedTo.email,
          `Ticket Closed: ${updatedTicket.title}`,
          `<p>Ticket #${ticketId} has been closed and signed by the customer.</p>`
        );
      }
    } catch (err) {
      console.error("Failed to send emails:", err);
    }

    res.json(updatedTicket);
  } catch (err) {
    console.error(" Error signing ticket:", err);
    res.status(500).json({ message: "Failed to sign ticket: " + err.message });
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

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.json(ticket);
  } catch (err) {
    console.error(" Error fetching ticket:", err);
    res.status(500).json({ message: "Failed to fetch ticket" });
  }
};

/* ================= GET ALL TICKETS ================= */
export const getAllTickets = async (req, res) => {
  try {
    const tickets = await prisma.ticket.findMany({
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

/* ================= GET TICKETS BY STATUS ================= */
export const getTicketsByStatus = async (req, res) => {
  try {
    const { status } = req.params;

    const validStatuses = ["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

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

/* ================= CLOSE TICKET ================= */
export const closeTicket = async (req, res) => {
  try {
    const ticketId = Number(req.params.id);

    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: "CLOSED",
        closedAt: new Date(),
      },
      include: {
        createdBy: { select: { email: true, username: true } },
        assignedTo: { select: { email: true, username: true } },
      },
    });

    console.log(`Ticket #${ticketId} closed`);

    try {
      // Generate Invoice PDF
      const invoicePath = await generateInvoice(ticket);

      // Send emails
      await sendEmail(
        ticket.createdBy.email,
        `Ticket Closed: ${ticket.title}`,
        `<p>Your ticket has been completed. Invoice attached.</p>`
      );

      if (ticket.assignedTo) {
        await sendEmail(
          ticket.assignedTo.email,
          `Ticket Closed: ${ticket.title}`,
          `<p>Ticket #${ticketId} has been closed.</p>`
        );
      }
    } catch (err) {
      console.error("Failed to send emails:", err);
    }

    res.json({ message: "Ticket closed successfully", ticket });
  } catch (err) {
    console.error(" Error closing ticket:", err);
    res.status(500).json({ message: "Failed to close ticket: " + err.message });
  }
};
