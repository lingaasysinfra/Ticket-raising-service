import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

export const generateInvoice = (ticket) => {
  return new Promise((resolve, reject) => {
    try {
      // Ensure invoices folder exists
      const invoicesDir = path.join("src", "invoices");
      if (!fs.existsSync(invoicesDir)) {
        fs.mkdirSync(invoicesDir, { recursive: true });
      }

      const filePath = path.join(
        invoicesDir,
        `invoice_ticket_${ticket.id}.pdf`
      );

      const doc = new PDFDocument();
      const stream = fs.createWriteStream(filePath);

      doc.pipe(stream);

      // ===== Invoice Design =====
      doc.fontSize(22).text("IT Service Desk Invoice", { align: "center" });
      doc.moveDown();

      doc.fontSize(14).text(`Invoice Date: ${new Date().toLocaleDateString()}`);
      doc.moveDown();

      doc.text(`Ticket ID: ${ticket.id}`);
      doc.text(`Title: ${ticket.title}`);
      doc.text(`Description: ${ticket.description}`);
      doc.text(`Priority: ${ticket.priority}`);
      doc.text(`Category: ${ticket.category}`);
      doc.text(`Status: ${ticket.status}`);
      doc.moveDown();

      doc.text(`Service Charge: ₹${ticket.serviceCharge}`);
      doc.moveDown();

      // if accumulatedTime is provided, use that value; otherwise
      // fall back to difference between start and end timestamps
      if (ticket.accumulatedTime && ticket.accumulatedTime > 0) {
        doc.text(`Service Duration: ${ticket.accumulatedTime.toFixed(2)} minutes`);
        doc.moveDown();
      } else if (ticket.timerStart && ticket.timerEnd) {
        const duration =
          (new Date(ticket.timerEnd) - new Date(ticket.timerStart)) /
          (1000 * 60);

        doc.text(`Service Duration: ${duration.toFixed(2)} minutes`);
        doc.moveDown();
      }

      doc.text("Thank you for choosing our IT Support.", {
        align: "center",
      });

      doc.end();

      stream.on("finish", () => {
        resolve(filePath);
      });

      stream.on("error", reject);
    } catch (error) {
      reject(error);
    }
  });
};
