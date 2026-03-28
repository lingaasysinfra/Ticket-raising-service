import PDFDocument from "pdfkit";

/**
 * Generates a professional invoice PDF (orange theme).
 * Returns the PDF as a base64 string — stored in DB, NOT written to disk.
 *
 * @param {Object} ticket  - Full ticket object with createdBy + assignedTo
 * @param {Object} invoice - Invoice record from DB
 * @returns {Promise<{ pdfBase64: string, pdfBuffer: Buffer }>}
 */
export const generateInvoicePDF = (ticket, invoice) => {
  return new Promise((resolve, reject) => {
    try {
      const doc    = new PDFDocument({ size: "A4", margin: 0 });
      const chunks = [];

      // Collect chunks into memory buffer (no file system writes)
      doc.on("data",  (chunk) => chunks.push(chunk));
      doc.on("end",   () => {
        const pdfBuffer  = Buffer.concat(chunks);
        const pdfBase64  = pdfBuffer.toString("base64");
        resolve({ pdfBase64, pdfBuffer });
      });
      doc.on("error", reject);

      const W = 595.28, H = 841.89, LM = 57, RM = 57;
      const usable = W - LM - RM;

      // Colours
      const DARK_BG = "#0F172A", ORANGE = "#EA580C", ORANGE_LT = "#FB923C";
      const ORANGE_BG = "#FFF7ED", ORANGE_BRD = "#FED7AA", ORANGE_LBL = "#FFEDD5";
      const AMBER_TXT = "#92400E", SLATE_BG = "#F8FAFC", GRAY = "#6B7280";
      const DARK = "#0F172A", MID = "#374151", SLATE_MID = "#64748B";
      const SLATE_LIGHT = "#94A3B8", WHITE = "#FFFFFF", GREEN = "#16A34A", DIVIDER = "#E2E8F0";

      const drawRect = (x, y, w, h, fill, strokeColor = null) => {
        doc.save();
        if (strokeColor) doc.rect(x, y, w, h).lineWidth(0.5).fillAndStroke(fill, strokeColor);
        else             doc.rect(x, y, w, h).fill(fill);
        doc.restore();
      };

      // 1. Header
      drawRect(0, 0, W, 82, DARK_BG);
      drawRect(0, 82, W, 6, ORANGE);
      doc.font("Helvetica-Bold").fontSize(22).fillColor(WHITE).text("Lingaasys", LM, 18);
      doc.font("Helvetica").fontSize(10).fillColor(SLATE_LIGHT).text("IT Service Desk", LM, 44);
      doc.font("Helvetica-Bold").fontSize(24).fillColor(ORANGE_LT)
        .text("INVOICE", 0, 16, { align: "right", width: W - RM });
      doc.font("Helvetica").fontSize(10).fillColor(SLATE_LIGHT)
        .text(`INV-${String(invoice.id).padStart(4, "0")}`, 0, 44, { align: "right", width: W - RM });

      let y = 88 + 18;
      const boxW = usable / 2 - 8, rx = LM + boxW + 16;

      // 2. Meta boxes
      drawRect(LM, y, boxW, 62, SLATE_BG, DIVIDER);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("INVOICE DETAILS", LM + 10, y + 10);
      doc.font("Helvetica").fontSize(9).fillColor(MID).text("Invoice No:", LM + 10, y + 24);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(ORANGE)
        .text(`INV-${String(invoice.id).padStart(4, "0")}`, LM + 78, y + 24);
      doc.font("Helvetica").fontSize(9).fillColor(MID).text("Date:", LM + 10, y + 40);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(DARK)
        .text(new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }), LM + 78, y + 40);

      drawRect(rx, y, boxW, 62, ORANGE_BG, ORANGE_BRD);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("TICKET REFERENCE", rx + 10, y + 10);
      doc.font("Helvetica").fontSize(9).fillColor(MID).text("Ticket ID:", rx + 10, y + 24);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(ORANGE)
        .text(`TKT-${String(ticket.id).padStart(3, "0")}`, rx + 78, y + 24);
      doc.font("Helvetica").fontSize(9).fillColor(MID).text("Status:", rx + 10, y + 40);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(GREEN).text(ticket.status, rx + 78, y + 40);

      y += 62 + 20;

      // 3. Bill To / Serviced By
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("BILL TO", LM, y);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("SERVICED BY", rx, y);
      y += 14;
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK).text(ticket.createdBy?.username || "—", LM, y);
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK).text(ticket.assignedTo?.username || "—", rx, y);
      y += 15;
      doc.font("Helvetica").fontSize(9).fillColor(GRAY).text(ticket.department || "—", LM, y);
      doc.font("Helvetica").fontSize(9).fillColor(GRAY).text("Support Engineer", rx, y);
      y += 13;
      doc.font("Helvetica").fontSize(9).fillColor(GRAY).text(ticket.createdBy?.email || "—", LM, y);
      doc.font("Helvetica").fontSize(9).fillColor(GRAY).text(ticket.assignedTo?.email || "—", rx, y);
      y += 18;
      doc.moveTo(LM, y).lineTo(W - RM, y).strokeColor(DIVIDER).lineWidth(1).stroke();
      y += 16;

      // 4. Ticket Details
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK).text("Ticket Details", LM, y);
      y += 16;
      const labelW = 110, valueW = usable - labelW;
      const detailRows = [
        ["Title",            ticket.title || "—"],
        ["Category",         ticket.category || "—"],
        ["Priority",         ticket.priority || "—"],
        ["Description",      ticket.description || "—"],
        ["Service Duration", ticket.accumulatedTime ? `${Number(ticket.accumulatedTime).toFixed(1)} minutes` : "—"],
        ["Completed On",     ticket.timerEnd ? new Date(ticket.timerEnd).toLocaleString("en-IN") : new Date().toLocaleString("en-IN")],
      ];

      detailRows.forEach((row, i) => {
        const rowH = row[0] === "Description" ? 34 : 22;
        drawRect(LM,          y, labelW, rowH, ORANGE_LBL, ORANGE_BRD);
        drawRect(LM + labelW, y, valueW, rowH, i % 2 === 0 ? WHITE : ORANGE_BG, ORANGE_BRD);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(AMBER_TXT).text(row[0], LM + 6, y + 7, { width: labelW - 10 });
        doc.font("Helvetica").fontSize(9).fillColor(DARK).text(row[1], LM + labelW + 8, y + 7, { width: valueW - 14 });
        y += rowH;
      });

      y += 16;
      doc.moveTo(LM, y).lineTo(W - RM, y).strokeColor(DIVIDER).lineWidth(1).stroke();
      y += 16;

      // 5. Charges
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK).text("Charges Breakdown", LM, y);
      y += 16;
      drawRect(LM, y, usable, 24, DARK_BG);
      drawRect(LM, y, 8, 24, ORANGE);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(WHITE).text("Description", LM + 18, y + 8);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(WHITE)
        .text("Amount (INR)", 0, y + 8, { align: "right", width: W - RM });
      y += 24;

      [["Base Service Charge", `Rs. ${invoice.baseCharge}`], ["Extra Work Charge", `Rs. ${invoice.extraCharge || 0}`]]
        .forEach((row, i) => {
          drawRect(LM, y, usable, 22, i % 2 === 0 ? WHITE : ORANGE_BG, ORANGE_BRD);
          drawRect(LM, y, 8, 22, ORANGE_LT);
          doc.font("Helvetica").fontSize(9).fillColor(MID).text(row[0], LM + 18, y + 7);
          doc.font("Helvetica").fontSize(9).fillColor(MID).text(row[1], 0, y + 7, { align: "right", width: W - RM });
          y += 22;
        });

      y += 4;
      drawRect(LM, y, usable, 30, ORANGE);
      doc.font("Helvetica-Bold").fontSize(11).fillColor(WHITE).text("TOTAL AMOUNT", LM + 18, y + 9);
      doc.font("Helvetica-Bold").fontSize(13).fillColor(WHITE)
        .text(`Rs. ${invoice.totalCharge}`, 0, y + 9, { align: "right", width: W - RM });
      y += 38;

      // 6. Notes
      if (invoice.description) {
        drawRect(LM, y, usable, 42, ORANGE_BG, ORANGE_BRD);
        doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("NOTES", LM + 10, y + 10);
        doc.font("Helvetica").fontSize(9).fillColor(DARK).text(invoice.description, LM + 10, y + 24, { width: usable - 20 });
      }

      // 7. Footer
      drawRect(0, H - 42, W, 42, DARK_BG);
      drawRect(0, H - 42, W, 4, ORANGE);
      doc.font("Helvetica").fontSize(8).fillColor(SLATE_LIGHT)
        .text("Thank you for using Lingaasys IT Service Desk  ·  support@lingaasys.com  ·  This is a system-generated invoice.",
              0, H - 26, { align: "center", width: W });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};