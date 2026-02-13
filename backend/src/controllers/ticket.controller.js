import prisma from "../config/db.js";
import { sendEmail } from "../services/email.service.js";
// import prisma from "../config/prisma.js";
import { generateInvoice } from "../utils/invoiceGenerator.js";

export const raiseTicket = async (req, res) => {
  const { title, description, priority, category } = req.body;

  const ticket = await prisma.ticket.create({
    data: {
      title,
      description,
      priority,
      category,
      attachment: req.file?.filename,
      raisedById: req.user.id
    }
  });

  // Notify team head (Manager)
  const managers = await prisma.user.findMany({
    where: { role: "MANAGER" }
  });

  for (const manager of managers) {
    await sendEmail(
      manager.email,
      "New Ticket Raised",
      `<p>A new ticket <b>${ticket.title}</b> has been raised.</p>`
    );
  }

  res.status(201).json(ticket);
};

export const assignTicket = async (req, res) => {
  const { ticketId, engineerId } = req.body;

  const ticket = await prisma.ticket.update({
    where: { id: ticketId },
    data: {
      assignedToId: engineerId,
      status: "ASSIGNED"
    }
  });

  const engineer = await prisma.user.findUnique({
    where: { id: engineerId }
  });

  await sendEmail(
    engineer.email,
    "Ticket Assigned",
    `<p>You have been assigned Ticket #${ticket.id}</p>`
  );

  res.json(ticket);
};


export const startTimer = async (req, res) => {
  try {
    const ticket = await prisma.ticket.update({
      where: { id: Number(req.params.id) },
      data: {
        timerStart: new Date(),
        status: "IN_PROGRESS"
      }
    });

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const stopTimer = async (req, res) => {
  try {
    const ticket = await prisma.ticket.update({
      where: { id: Number(req.params.id) },
      data: {
        timerEnd: new Date(),
        status: "COMPLETED"
      }
    });

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const signTicket = async (req, res) => {
  const { sign } = req.body;

  const ticket = await prisma.ticket.update({
    where: { id: Number(req.params.id) },
    data: {
      digitalSign: sign,
      signedAt: new Date(),
      closedAt: new Date(),
      status: "CLOSED"
    }
  });

  res.json(ticket);
};


export const closeTicket = async (req, res) => {
  const { id } = req.params;

  const ticket = await prisma.ticket.update({
    where: { id: Number(id) },
    data: {
      status: "CLOSED",
      timerEnd: new Date()
    },
    include: {
      createdBy: true,
      assignedTo: true
    }
  });

  // Generate Invoice PDF
  const invoicePath = await generateInvoice(ticket);

  // Send Email to Finance
  await sendEmail(
    "saswathnandhu07@gmail.com",
    "Ticket Closed & Invoice",
    `<p>Invoice attached for Ticket #${ticket.id}</p>`,
    invoicePath
  );

  //  Send Email to Manager
  await sendEmail(
    "lingaasysinfra@gmail.com",
    "Ticket Closed",
    `<p>Ticket #${ticket.id} has been closed.</p>`,
    invoicePath
  );

  // Send Email to End User
  await sendEmail(
    ticket.createdBy.email,
    "Your Ticket is Closed",
    `<p>Your ticket has been completed. Invoice attached.</p>`,
    invoicePath
  );

  res.json({ message: "Ticket closed successfully" });
};
