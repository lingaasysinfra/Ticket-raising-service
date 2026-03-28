import { transporter } from "../config/mail.js";

/**
 * Send a simple email (optionally with a file path attachment — legacy).
 */
export const sendEmail = async (to, subject, html, attachmentPath = null) => {
  const mailOptions = {
    from: `"Lingaasys IT Service Desk" <${process.env.EMAIL_USER}>`,
    to, subject, html,
  };
  if (attachmentPath) {
    mailOptions.attachments = [{ path: attachmentPath }];
  }
  await transporter.sendMail(mailOptions);
};

/**
 * Send an email with buffer attachments (used for in-memory PDF — no file saved to disk).
 * @param {string}   to          - Recipient email
 * @param {string}   subject     - Subject line
 * @param {string}   html        - HTML body
 * @param {Array}    attachments - Array of { filename, content (Buffer) }
 */
export const sendEmailWithAttachment = async (to, subject, html, attachments = []) => {
  const mailOptions = {
    from: `"Lingaasys IT Service Desk" <${process.env.EMAIL_USER}>`,
    to, subject, html,
    attachments,
  };
  await transporter.sendMail(mailOptions);
};