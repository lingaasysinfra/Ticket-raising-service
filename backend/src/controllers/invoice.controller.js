import prisma from "../config/prisma.js";

/* ================= GET INVOICES ================= */
export const getInvoices = async (req, res) => {
  try {
    const invoices = await prisma.invoice.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        ticket: {
          select: { id: true, title: true, status: true, createdById: true, assignedToId: true },
          include: {
            createdBy: { select: { username: true, email: true } },
            assignedTo: { select: { username: true, email: true } },
          },
        },
      },
    });
    res.json(invoices);
  } catch (err) {
    console.error("❌ Error fetching invoices:", err);
    res.status(500).json({ message: "Failed to fetch invoices" });
  }
};

/* ================= GET INVOICE BY ID ================= */
export const getInvoiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = await prisma.invoice.findUnique({
      where: { id: Number(id) },
      include: {
        ticket: {
          select: { id: true, title: true, status: true, createdById: true, assignedToId: true },
          include: {
            createdBy: { select: { username: true, email: true } },
            assignedTo: { select: { username: true, email: true } },
          },
        },
      },
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json(invoice);
  } catch (err) {
    console.error("❌ Error fetching invoice:", err);
    res.status(500).json({ message: "Failed to fetch invoice" });
  }
};

/* ================= CREATE INVOICE FOR TICKET ================= */
export const createInvoice = async (req, res) => {
  try {
    const { ticketId, baseCharge, description } = req.body;

    if (!ticketId) {
      return res.status(400).json({ message: "Ticket ID required" });
    }

    // Check if ticket exists
    const ticket = await prisma.ticket.findUnique({
      where: { id: Number(ticketId) },
    });

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // Check if invoice already exists
    const existingInvoice = await prisma.invoice.findFirst({
      where: { ticketId: Number(ticketId) },
    });

    if (existingInvoice) {
      return res.status(400).json({ message: "Invoice already exists for this ticket" });
    }

    const base = baseCharge || ticket.serviceCharge || 100;
    const invoice = await prisma.invoice.create({
      data: {
        ticketId: Number(ticketId),
        baseCharge: base,
        totalCharge: base,
        description,
      },
      include: {
        ticket: { select: { title: true, status: true } },
      },
    });

    console.log(`✅ Invoice created for Ticket #${ticketId}`);

    res.status(201).json(invoice);
  } catch (err) {
    console.error("❌ Error creating invoice:", err);
    res.status(500).json({ message: "Failed to create invoice: " + err.message });
  }
};

/* ================= UPDATE INVOICE (ADD EXTRA CHARGE) ================= */
export const updateInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const { extraCharge, description } = req.body;

    if (extraCharge === undefined && !description) {
      return res.status(400).json({ message: "Provide extra charge or description" });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: Number(id) },
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    const extra = extraCharge !== undefined ? extraCharge : invoice.extraCharge;
    const totalCharge = invoice.baseCharge + extra;

    const updatedInvoice = await prisma.invoice.update({
      where: { id: Number(id) },
      data: {
        extraCharge: extra,
        totalCharge,
        description: description || invoice.description,
      },
      include: {
        ticket: { select: { title: true, status: true } },
      },
    });

    console.log(`✅ Invoice #${id} updated: Extra charge ₹${extra}`);

    res.json(updatedInvoice);
  } catch (err) {
    console.error("❌ Error updating invoice:", err);
    res.status(500).json({ message: "Failed to update invoice: " + err.message });
  }
};

/* ================= GET INVOICES BY TICKET ================= */
export const getInvoicesByTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const invoices = await prisma.invoice.findMany({
      where: { ticketId: Number(ticketId) },
      orderBy: { createdAt: "desc" },
      include: {
        ticket: { select: { title: true, status: true } },
      },
    });

    res.json(invoices);
  } catch (err) {
    console.error("❌ Error fetching invoices:", err);
    res.status(500).json({ message: "Failed to fetch invoices" });
  }
};
