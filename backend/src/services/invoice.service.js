import PDFDocument from "pdfkit";
import fs from "fs";

export const generateInvoice = (ticket) => {
  const doc = new PDFDocument();
  const filePath = `uploads/invoice-${ticket.id}.pdf`;

  doc.pipe(fs.createWriteStream(filePath));

  doc.fontSize(18).text("Service Invoice");
  doc.text(`Ticket ID: ${ticket.id}`);
  doc.text(`Service Charge: ₹${ticket.serviceCharge}`);
  doc.text(`Extra Charge: ₹${ticket.extraCharge}`);
  doc.text(`Total: ₹${ticket.serviceCharge + ticket.extraCharge}`);

  doc.end();

  return filePath;
};
