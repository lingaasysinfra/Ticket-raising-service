import nodemailer from "nodemailer";

// Support for multiple email providers: Gmail, Outlook, Zimbra, Custom SMTP
export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp-mail.outlook.com",
  port: process.env.SMTP_PORT || 587,
  secure: process.env.SMTP_SECURE === "true" || false, // Set to true for port 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // Optional: Additional options for Zimbra/Outlook
  tls: {
    rejectUnauthorized: process.env.REJECT_UNAUTH === "true" || true,
  },
});

console.log(`📧 Email Service Configured - Host: ${process.env.SMTP_HOST || "smtp-mail.outlook.com"}, Port: ${process.env.SMTP_PORT || 587}`);
