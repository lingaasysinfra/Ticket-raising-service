import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

/**
 * Generates a professional invoice PDF (orange theme, corrected layout).
 * PDFKit uses top-down coordinates: y=0 is TOP of page.
 *
 * @param {Object} ticket  - Full ticket object with createdBy + assignedTo
 * @param {Object} invoice - Invoice record from DB
 * @returns {Promise<{ filePath: string, relativePath: string }>}
 */
export const generateInvoicePDF = (ticket, invoice) => {
  return new Promise((resolve, reject) => {
    try {
      const invoicesDir = path.join("uploads", "invoices");
      if (!fs.existsSync(invoicesDir)) {
        fs.mkdirSync(invoicesDir, { recursive: true });
      }

      const fileName     = `invoice_${invoice.id}_ticket_${ticket.id}.pdf`;
      const filePath     = path.join(invoicesDir, fileName);
      const relativePath = `invoices/${fileName}`;

      // margin: 0 so we control all positioning manually
      const doc = new PDFDocument({ size: "A4", margin: 0 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // ── Page dimensions ──
      const W      = 595.28;   // A4 width  in points
      // const H   = 841.89;   // A4 height — not needed; we go top-down from y=0
      const LM     = 57;       // left  margin (~20mm)
      const RM     = 57;       // right margin (~20mm)
      const usable = W - LM - RM;

      // ── Colour palette ──
      const DARK_BG     = "#0F172A";
      const ORANGE      = "#EA580C";
      const ORANGE_LT   = "#FB923C";
      const ORANGE_BG   = "#FFF7ED";
      const ORANGE_BRD  = "#FED7AA";
      const ORANGE_LBL  = "#FFEDD5";
      const AMBER_TXT   = "#92400E";
      const SLATE_BG    = "#F8FAFC";
      const GRAY        = "#6B7280";
      const DARK        = "#0F172A";
      const MID         = "#374151";
      const SLATE_MID   = "#64748B";
      const SLATE_LIGHT = "#94A3B8";
      const WHITE       = "#FFFFFF";
      const GREEN       = "#16A34A";
      const DIVIDER     = "#E2E8F0";

      // ── Helpers ──
      // drawRect: x,y = top-left corner of rectangle (PDFKit top-down)
      const drawRect = (x, y, w, h, fill, strokeColor = null) => {
        doc.save();
        doc.rect(x, y, w, h);
        if (strokeColor) {
          doc.lineWidth(0.5).fillAndStroke(fill, strokeColor);
        } else {
          doc.fill(fill);
        }
        doc.restore();
      };

      // ─────────────────────────────────────────────
      // 1. HEADER  (top of page, y starts at 0)
      // ─────────────────────────────────────────────
      const HEADER_H = 82;
      const ACCENT_H = 6;

      drawRect(0, 0, W, HEADER_H, DARK_BG);               // dark banner
      drawRect(0, HEADER_H, W, ACCENT_H, ORANGE);          // orange accent stripe below banner

      // Company name — top-left of header
      doc.font("Helvetica-Bold").fontSize(22).fillColor(WHITE)
        .text("Lingaasys", LM, 18);                        // ✅ FIXED: y=18 from top (was H-95 = bottom)
      doc.font("Helvetica").fontSize(10).fillColor(SLATE_LIGHT)
        .text("IT Service Desk", LM, 44);                  // ✅ FIXED: y=44 from top (was H-70 = bottom)

      // Invoice label — top-right
      doc.font("Helvetica-Bold").fontSize(24).fillColor(ORANGE_LT)
        .text("INVOICE", 0, 16, { align: "right", width: W - RM });
      doc.font("Helvetica").fontSize(10).fillColor(SLATE_LIGHT)
        .text(`INV-${String(invoice.id).padStart(4, "0")}`, 0, 44, { align: "right", width: W - RM });

      let y = HEADER_H + ACCENT_H + 18; // current y cursor, just below accent bar

      // ─────────────────────────────────────────────
      // 2. META BOXES
      // ─────────────────────────────────────────────
      const BOX_H = 62;
      const boxW  = usable / 2 - 8;
      const rx    = LM + boxW + 16;

      // Left box — Invoice details
      drawRect(LM, y, boxW, BOX_H, SLATE_BG, DIVIDER);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID)
        .text("INVOICE DETAILS", LM + 10, y + 10);
      doc.font("Helvetica").fontSize(9).fillColor(MID)
        .text("Invoice No:", LM + 10, y + 24);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(ORANGE)
        .text(`INV-${String(invoice.id).padStart(4, "0")}`, LM + 78, y + 24);
      doc.font("Helvetica").fontSize(9).fillColor(MID)
        .text("Date:", LM + 10, y + 40);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(DARK)
        .text(
          new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          LM + 78, y + 40
        );

      // Right box — Ticket reference
      drawRect(rx, y, boxW, BOX_H, ORANGE_BG, ORANGE_BRD);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID)
        .text("TICKET REFERENCE", rx + 10, y + 10);
      doc.font("Helvetica").fontSize(9).fillColor(MID)
        .text("Ticket ID:", rx + 10, y + 24);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(ORANGE)
        .text(`TKT-${String(ticket.id).padStart(3, "0")}`, rx + 78, y + 24);
      doc.font("Helvetica").fontSize(9).fillColor(MID)
        .text("Status:", rx + 10, y + 40);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(GREEN)
        .text(ticket.status, rx + 78, y + 40);

      y += BOX_H + 20;

      // ─────────────────────────────────────────────
      // 3. BILL TO / SERVICED BY
      // ─────────────────────────────────────────────
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("BILL TO", LM, y);
      doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID).text("SERVICED BY", rx, y);

      y += 14;
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK)
        .text(ticket.createdBy?.username || "—", LM, y);
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK)
        .text(ticket.assignedTo?.username || "—", rx, y);

      y += 15;
      doc.font("Helvetica").fontSize(9).fillColor(GRAY)
        .text(ticket.department || "—", LM, y);
      doc.font("Helvetica").fontSize(9).fillColor(GRAY)
        .text("Support Engineer", rx, y);

      y += 13;
      doc.font("Helvetica").fontSize(9).fillColor(GRAY)
        .text(ticket.createdBy?.email || "—", LM, y);
      doc.font("Helvetica").fontSize(9).fillColor(GRAY)
        .text(ticket.assignedTo?.email || "—", rx, y);

      y += 18;
      doc.moveTo(LM, y).lineTo(W - RM, y).strokeColor(DIVIDER).lineWidth(1).stroke();
      y += 16;

      // ─────────────────────────────────────────────
      // 4. TICKET DETAILS
      // ─────────────────────────────────────────────
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK).text("Ticket Details", LM, y);
      y += 16;

      const labelW = 110;
      const valueW = usable - labelW;

      const detailRows = [
        ["Title",            ticket.title || "—"],
        ["Category",         ticket.category || "—"],
        ["Priority",         ticket.priority || "—"],
        ["Description",      ticket.description || "—"],
        ["Service Duration",
          ticket.accumulatedTime
            ? `${Number(ticket.accumulatedTime).toFixed(1)} minutes`
            : "—"],
        ["Completed On",
          ticket.timerEnd
            ? new Date(ticket.timerEnd).toLocaleString("en-IN")
            : new Date().toLocaleString("en-IN")],
      ];

      detailRows.forEach((row, i) => {
        const rowH    = row[0] === "Description" ? 34 : 22;
        const valueBg = i % 2 === 0 ? WHITE : ORANGE_BG;

        drawRect(LM,          y, labelW, rowH, ORANGE_LBL, ORANGE_BRD);
        drawRect(LM + labelW, y, valueW, rowH, valueBg,    ORANGE_BRD);

        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(AMBER_TXT)
          .text(row[0], LM + 6, y + 7, { width: labelW - 10 });
        doc.font("Helvetica").fontSize(9).fillColor(DARK)
          .text(row[1], LM + labelW + 8, y + 7, { width: valueW - 14 });

        y += rowH;
      });

      y += 16;
      doc.moveTo(LM, y).lineTo(W - RM, y).strokeColor(DIVIDER).lineWidth(1).stroke();
      y += 16;

      // ─────────────────────────────────────────────
      // 5. CHARGES TABLE
      // ─────────────────────────────────────────────
      doc.font("Helvetica-Bold").fontSize(12).fillColor(DARK).text("Charges Breakdown", LM, y);
      y += 16;

      // Header row
      drawRect(LM, y, usable, 24, DARK_BG);
      drawRect(LM, y, 8, 24, ORANGE);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(WHITE)
        .text("Description", LM + 18, y + 8);
      doc.font("Helvetica-Bold").fontSize(9).fillColor(WHITE)
        .text("Amount (INR)", 0, y + 8, { align: "right", width: W - RM });
      y += 24;

      const chargeRows = [
        ["Base Service Charge", `Rs. ${invoice.baseCharge}`],
        ["Extra Work Charge",   `Rs. ${invoice.extraCharge || 0}`],
      ];

      chargeRows.forEach((row, i) => {
        const bg = i % 2 === 0 ? WHITE : ORANGE_BG;
        drawRect(LM, y, usable, 22, bg, ORANGE_BRD);
        drawRect(LM, y, 8, 22, ORANGE_LT);
        doc.font("Helvetica").fontSize(9).fillColor(MID)
          .text(row[0], LM + 18, y + 7);
        doc.font("Helvetica").fontSize(9).fillColor(MID)
          .text(row[1], 0, y + 7, { align: "right", width: W - RM });
        y += 22;
      });

      y += 4;

      // Total row
      drawRect(LM, y, usable, 30, ORANGE);
      doc.font("Helvetica-Bold").fontSize(11).fillColor(WHITE)
        .text("TOTAL AMOUNT", LM + 18, y + 9);
      doc.font("Helvetica-Bold").fontSize(13).fillColor(WHITE)
        .text(`Rs. ${invoice.totalCharge}`, 0, y + 9, { align: "right", width: W - RM });
      y += 38;

      // ─────────────────────────────────────────────
      // 6. NOTES (optional)
      // ─────────────────────────────────────────────
      if (invoice.description) {
        drawRect(LM, y, usable, 42, ORANGE_BG, ORANGE_BRD);
        doc.font("Helvetica-Bold").fontSize(8).fillColor(SLATE_MID)
          .text("NOTES", LM + 10, y + 10);
        doc.font("Helvetica").fontSize(9).fillColor(DARK)
          .text(invoice.description, LM + 10, y + 24, { width: usable - 20 });
        y += 52;
      }

      // ─────────────────────────────────────────────
      // 7. FOOTER  (anchored to very bottom of page)
      // ─────────────────────────────────────────────
      const PAGE_H  = 841.89;
      const FOOT_H  = 42;
      drawRect(0, PAGE_H - FOOT_H, W, FOOT_H, DARK_BG);
      drawRect(0, PAGE_H - FOOT_H, W, 4, ORANGE);          // orange top-line on footer

      doc.font("Helvetica").fontSize(8).fillColor(SLATE_LIGHT)
        .text(
          "Thank you for using Lingaasys IT Service Desk  ·  support@lingaasys.com  ·  This is a system-generated invoice.",
          0,
          PAGE_H - FOOT_H + 16,
          { align: "center", width: W }
        );

      doc.end();
      stream.on("finish", () => resolve({ filePath, relativePath }));
      stream.on("error", reject);
    } catch (error) {
      reject(error);
    }
  });
};