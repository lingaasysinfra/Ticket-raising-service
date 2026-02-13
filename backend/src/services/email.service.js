import { transporter } from "../config/mail.js";

export const sendEmail = async (to, subject, html) => {
  await transporter.sendMail({
    from: `"IT Service Desk" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html
  });
};
