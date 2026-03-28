import prisma from "../config/prisma.js";
import { generateInvoicePDF } from "../utils/invoiceGenerator.js";
import { sendEmail } from "../services/email.service.js";
import { createNotification } from "./notification.controller.js";

/* ── safe number helper ── */
const num = (v, fallback = 0) => (isNaN(Number(v)) ? fallback : Number(v));

/* ── safe pdfUrl read — column may not exist in old Prisma clients ── */
const safePdfUrl = (inv) => {
  try { return inv.pdfUrl ?? null; } catch { return null; }
};

/* ================= GET INVOICES (role-filtered) ================= */
export const getInvoices = async (req, res) => {
  try {
    const user = req.user;
    let where = {};

    if (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") {
      where = { ticket: { assignedToId: user.id } };
    } else if (user.role === "USER") {
      where = { ticket: { createdById: user.id } };
    }

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, username: true, email: true } },
            assignedTo: { select: { id: true, username: true, email: true } },
          },
        },
      },
    });

    // Attach pdfBase64 existence flag via raw SQL (avoid sending full base64 in list — too heavy)
    const ids = invoices.map((i) => i.id);
    let pdfMap = {};
    if (ids.length > 0) {
      try {
        const rows = await prisma.$queryRawUnsafe(
          `SELECT id,
                  CASE WHEN "pdfBase64" IS NOT NULL THEN TRUE ELSE FALSE END as "hasPdf",
                  "pdfUrl"
           FROM "Invoice" WHERE id = ANY($1::int[])`, ids
        );
        rows.forEach((r) => { pdfMap[r.id] = { hasPdf: r.hasPdf, pdfUrl: r.pdfUrl }; });
      } catch (e) {
        console.warn("PDF columns not yet in DB — run migration_v2.sql");
      }
    }

    // Merge into invoices — send hasPdf flag (not raw base64 for list view)
    const result = invoices.map((inv) => ({
      ...inv,
      pdfBase64: pdfMap[inv.id]?.hasPdf ? "EXISTS" : null,  // frontend checks truthy only
      pdfUrl:    pdfMap[inv.id]?.pdfUrl ?? null,
    }));

    res.json(result);
  } catch (err) {
    console.error(" Error fetching invoices:", err);
    res.status(500).json({ message: "Failed to fetch invoices: " + err.message });
  }
};

/* ================= GET INVOICE BY ID ================= */
export const getInvoiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const invoice = await prisma.invoice.findUnique({
      where: { id: num(id) },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, username: true, email: true } },
            assignedTo: { select: { id: true, username: true, email: true } },
          },
        },
      },
    });

    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    if (user.role === "USER" && invoice.ticket.createdById !== user.id)
      return res.status(403).json({ message: "Access denied" });

    if (
      (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") &&
      invoice.ticket.assignedToId !== user.id
    )
      return res.status(403).json({ message: "Access denied" });

    // Fetch pdfUrl via raw SQL
    let pdfUrl = safePdfUrl(invoice);
    try {
      const rows = await prisma.$queryRaw`
        SELECT "pdfUrl" FROM "Invoice" WHERE id = ${num(id)}
      `;
      if (rows.length > 0) pdfUrl = rows[0].pdfUrl;
    } catch (e) {
      console.warn("pdfUrl column not available");
    }

    res.json({ ...invoice, pdfUrl });
  } catch (err) {
    console.error(" Error fetching invoice:", err);
    res.status(500).json({ message: "Failed to fetch invoice: " + err.message });
  }
};

/* ================= CREATE INVOICE ================= */
export const createInvoice = async (req, res) => {
  try {
    const { ticketId, baseCharge, description } = req.body;
    if (!ticketId) return res.status(400).json({ message: "Ticket ID required" });

    const ticket = await prisma.ticket.findUnique({
      where: { id: num(ticketId) },
      include: {
        createdBy: { select: { id: true, email: true, username: true } },
        assignedTo: { select: { id: true, email: true, username: true } },
      },
    });

    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const existing = await prisma.invoice.findFirst({ where: { ticketId: num(ticketId) } });
    if (existing) return res.status(400).json({ message: "Invoice already exists for this ticket" });

    const base = num(baseCharge, ticket.serviceCharge || 100);

    const invoice = await prisma.invoice.create({
      data: {
        ticketId: num(ticketId),
        baseCharge: base,
        extraCharge: 0,
        totalCharge: base,
        description: description || null,
      },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, username: true, email: true } },
            assignedTo: { select: { id: true, username: true, email: true } },
          },
        },
      },
    });

    res.status(201).json(invoice);
  } catch (err) {
    console.error(" Error creating invoice:", err);
    res.status(500).json({ message: "Failed to create invoice: " + err.message });
  }
};

/* ================= UPDATE INVOICE (add/edit extra charge) ================= */
export const updateInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const { extraCharge, description } = req.body;

    if (extraCharge === undefined && !description)
      return res.status(400).json({ message: "Provide extraCharge or description" });

    const invoice = await prisma.invoice.findUnique({
      where: { id: num(id) },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, email: true, username: true } },
            assignedTo: { select: { id: true, email: true, username: true } },
          },
        },
      },
    });

    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const extra       = extraCharge !== undefined ? num(extraCharge) : invoice.extraCharge;
    const totalCharge = invoice.baseCharge + extra;

    const updated = await prisma.invoice.update({
      where: { id: num(id) },
      data: {
        extraCharge: extra,
        totalCharge,
        description: description || invoice.description,
      },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, email: true, username: true } },
            assignedTo: { select: { id: true, email: true, username: true } },
          },
        },
      },
    });

    try {
      if (invoice.ticket?.createdBy?.email) {
        await sendEmail(
          invoice.ticket.createdBy.email,
          `[Invoice Updated] TKT-${String(invoice.ticket.id).padStart(3, "0")}: ${invoice.ticket.title}`,
          `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#92400E;padding:24px;border-radius:8px 8px 0 0;">
              <h2 style="color:white;margin:0;">Invoice Updated</h2>
            </div>
            <div style="background:#FFFBEB;padding:24px;border-radius:0 0 8px 8px;border:1px solid #FDE68A;">
              <p><strong>Ticket:</strong> TKT-${String(invoice.ticket.id).padStart(3, "0")} — ${invoice.ticket.title}</p>
              <p><strong>Base Charge:</strong> ₹${invoice.baseCharge}</p>
              <p><strong>Additional Charge:</strong> ₹${extra}</p>
              <p><strong>Total Amount:</strong> ₹${totalCharge}</p>
            </div>
          </div>`
        );
        await createNotification(
          invoice.ticket.createdBy.id,
          "Invoice Updated",
          `Invoice for TKT-${String(invoice.ticket.id).padStart(3, "0")}: "${invoice.ticket.title}" updated. New total: ₹${totalCharge}`,
          "invoice"
        );
      }
    } catch (notifyErr) {
      console.error("Notification error (non-fatal):", notifyErr);
    }

    res.json(updated);
  } catch (err) {
    console.error(" Error updating invoice:", err);
    res.status(500).json({ message: "Failed to update invoice: " + err.message });
  }
};

/* ================= REGENERATE PDF ================= */
export const regenerateInvoicePDF = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch invoice with ticket details
    const invoice = await prisma.invoice.findUnique({
      where: { id: num(id) },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, email: true, username: true } },
            assignedTo: { select: { id: true, email: true, username: true } },
          },
        },
      },
    });

    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    // Generate the PDF
    const { filePath, relativePath } = await generateInvoicePDF(invoice.ticket, invoice);

    // ── Save pdfUrl using raw SQL to bypass stale Prisma client ──
    // This works even if `npx prisma generate` hasn't been re-run after migration
    await prisma.$executeRaw`
      UPDATE "Invoice"
      SET "pdfUrl" = ${relativePath}
      WHERE id = ${num(id)}
    `;

    console.log(` PDF regenerated for Invoice #${id}: ${relativePath}`);

    res.json({
      message: "PDF generated successfully",
      pdfUrl: relativePath,
    });
  } catch (err) {
    console.error(" Error regenerating PDF:", err);
    res.status(500).json({ message: "Failed to regenerate PDF: " + err.message });
  }
};

/* ================= GET INVOICES BY TICKET ================= */
export const getInvoicesByTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const invoices = await prisma.invoice.findMany({
      where: { ticketId: num(ticketId) },
      orderBy: { createdAt: "desc" },
      include: {
        ticket: {
          include: {
            createdBy: { select: { id: true, username: true, email: true } },
            assignedTo: { select: { id: true, username: true, email: true } },
          },
        },
      },
    });

    // Attach pdfUrl via raw SQL
    const ids = invoices.map((i) => i.id);
    let pdfMap = {};
    if (ids.length > 0) {
      try {
        const rows = await prisma.$queryRaw`
          SELECT id, "pdfUrl" FROM "Invoice" WHERE id = ANY(${ids}::int[])
        `;
        rows.forEach((r) => { pdfMap[r.id] = r.pdfUrl; });
      } catch (e) {
        console.warn("pdfUrl column not available");
      }
    }

    const result = invoices.map((inv) => ({
      ...inv,
      pdfUrl: pdfMap[inv.id] ?? safePdfUrl(inv) ?? null,
    }));

    res.json(result);
  } catch (err) {
    console.error(" Error fetching invoices by ticket:", err);
    res.status(500).json({ message: "Failed to fetch invoices: " + err.message });
  }
};

/* ================= DOWNLOAD INVOICE PDF (from DB base64) ================= */
export const downloadInvoicePDF = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    // Fetch pdfBase64 via raw SQL
    const rows = await prisma.$queryRawUnsafe(
      `SELECT i.id, i."pdfBase64", i."ticketId",
              t."createdById", t."assignedToId"
       FROM "Invoice" i JOIN "Ticket" t ON t.id = i."ticketId"
       WHERE i.id = $1`, Number(id)
    );

    if (!rows.length) return res.status(404).json({ message: "Invoice not found" });
    const row = rows[0];

    // Access control
    if (user.role === "USER" && row.createdById !== user.id)
      return res.status(403).json({ message: "Access denied" });
    if ((user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") && row.assignedToId !== user.id)
      return res.status(403).json({ message: "Access denied" });

    if (!row.pdfBase64)
      return res.status(404).json({ message: "PDF not yet generated for this invoice" });

    const pdfBuffer = Buffer.from(row.pdfBase64, "base64");
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice_${id}.pdf"`,
      "Content-Length": pdfBuffer.length,
    });
    res.send(pdfBuffer);
  } catch (err) {
    console.error(" Error downloading invoice PDF:", err);
    res.status(500).json({ message: "Failed to download PDF: " + err.message });
  }
};