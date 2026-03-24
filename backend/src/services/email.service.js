import { transporter } from "../config/mail.js";

/**
 * Send an email with optional attachment.
 * @param {string} to             - Recipient email address
 * @param {string} subject        - Email subject
 * @param {string} html           - HTML body content
 * @param {string|null} attachmentPath - Optional path to a file attachment (e.g. invoice PDF)
 */
export const sendEmail = async (to, subject, html, attachmentPath = null) => {
  const mailOptions = {
    from: `"Lingaasys IT Service Desk" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  };

  if (attachmentPath) {
    mailOptions.attachments = [{ path: attachmentPath }];
  }

  await transporter.sendMail(mailOptions);
};