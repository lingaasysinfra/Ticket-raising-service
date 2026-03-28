import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendEmail } from "../services/email.service.js";

/* ── Password validation ── */
const validatePassword = (password) => {
  if (!password || password.length < 8)
    return "Password must be at least 8 characters long.";
  if (!/[0-9]/.test(password))
    return "Password must contain at least one number.";
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password))
    return "Password must contain at least one special character.";
  return null; // valid
};

/* ── Generate 6-digit OTP ── */
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

/* ── OTP email HTML ── */
const otpEmailHtml = (otp, purpose = "Password Reset") => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <style>
    body { margin:0; padding:0; background:#f0f4ff; font-family:Arial,sans-serif; }
    .wrapper { max-width:560px; margin:40px auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.08); }
    .header { background:linear-gradient(135deg,#0F172A 0%,#1E3A5F 100%); padding:36px 40px; text-align:center; }
    .logo-text { font-size:32px; font-weight:900; color:#ffffff; letter-spacing:-1px; }
    .logo-text span { color:#EA580C; }
    .subtitle { color:#94A3B8; font-size:13px; margin-top:4px; }
    .body { padding:40px; }
    .purpose { font-size:13px; font-weight:700; color:#EA580C; text-transform:uppercase; letter-spacing:2px; margin-bottom:8px; }
    .heading { font-size:24px; font-weight:800; color:#0F172A; margin:0 0 16px; }
    .desc { color:#64748B; font-size:15px; line-height:1.6; margin-bottom:32px; }
    .otp-box { background:linear-gradient(135deg,#FFF7ED,#FFEDD5); border:2px solid #FED7AA; border-radius:16px; padding:28px; text-align:center; margin-bottom:32px; }
    .otp-label { font-size:12px; font-weight:700; color:#EA580C; text-transform:uppercase; letter-spacing:2px; margin-bottom:12px; }
    .otp-code { font-size:48px; font-weight:900; color:#EA580C; letter-spacing:12px; font-family:'Courier New',monospace; }
    .otp-timer { font-size:13px; color:#92400E; margin-top:12px; }
    .divider { height:1px; background:#E2E8F0; margin:28px 0; }
    .warning { background:#FEF2F2; border:1px solid #FECACA; border-radius:8px; padding:14px; font-size:13px; color:#991B1B; line-height:1.5; }
    .footer { background:#0F172A; padding:24px 40px; text-align:center; }
    .footer-text { color:#64748B; font-size:12px; line-height:1.6; }
    .footer-brand { color:#EA580C; font-weight:700; }
    .accent-bar { height:4px; background:linear-gradient(90deg,#EA580C,#FB923C); }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="accent-bar"></div>
    <div class="header">
      <div class="logo-text"><span>L</span>ingaasys</div>
      <div class="subtitle">IT Service Desk</div>
    </div>
    <div class="body">
      <div class="purpose">${purpose}</div>
      <h1 class="heading">Verification Code</h1>
      <p class="desc">
        We received a request to reset your password. Use the OTP below to verify your identity.
        This code is valid for <strong>10 minutes</strong>.
      </p>
      <div class="otp-box">
        <div class="otp-label">Your One-Time Password</div>
        <div class="otp-code">${otp}</div>
        <div class="otp-timer">⏱️ Expires in 10 minutes</div>
      </div>
      <div class="divider"></div>
      <div class="warning">
        🔒 <strong>Security Notice:</strong> Never share this OTP with anyone.
        Lingaasys will never ask for your OTP via phone or email.
        If you didn't request this, please ignore this email.
      </div>
    </div>
    <div class="footer">
      <p class="footer-text">
        &copy; ${new Date().getFullYear()} <span class="footer-brand">Lingaasys IT Service Desk</span><br/>
        This is an automated message. Please do not reply.
      </p>
    </div>
  </div>
</body>
</html>`;

/* ══════════════════════════════════════════
   REGISTER (self-signup → always USER role)
══════════════════════════════════════════ */
export const register = async (req, res) => {
  try {
    const { email, password, confirmPassword, username } = req.body;

    if (!email || !password || !confirmPassword)
      return res.status(400).json({ message: "All fields are required." });

    if (password !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match." });

    const pwError = validatePassword(password);
    if (pwError) return res.status(400).json({ message: pwError });

    const exists = await prisma.user.findFirst({
      where: { OR: [{ email }, { username: username || email.split("@")[0] }] },
    });
    if (exists) return res.status(409).json({ message: "Email or username already registered." });

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        username: username || email.split("@")[0],
        password: hashed,
        role: "USER",
        passwordNeverChanged: false, // self-registered users don't need to change password
      },
    });

    res.status(201).json({
      message: "Account created successfully. Please login.",
      redirectTo: "/login", // frontend should redirect to login
    });
  } catch (err) {
    console.error(" register:", err);
    res.status(500).json({ message: "Registration failed: " + err.message });
  }
};

/* ══════════════════════════════════════════
   LOGIN
══════════════════════════════════════════ */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required." });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ message: "Invalid email or password." });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: "Invalid email or password." });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        passwordNeverChanged: user.passwordNeverChanged,
        // Only engineer/manager created by superadmin must change password
        mustChangePassword: user.passwordNeverChanged && user.role !== "USER",
      },
    });
  } catch (err) {
    console.error(" login:", err);
    res.status(500).json({ message: "Login failed: " + err.message });
  }
};

/* ══════════════════════════════════════════
   CHANGE DEFAULT PASSWORD
   (engineer / manager created by superadmin)
══════════════════════════════════════════ */
export const changeDefaultPassword = async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body;
    const userId = req.user.id;

    if (!newPassword || !confirmPassword)
      return res.status(400).json({ message: "All fields are required." });

    if (newPassword !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match." });

    const pwError = validatePassword(newPassword);
    if (pwError) return res.status(400).json({ message: pwError });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: "User not found." });

    // Check new password is not same as current
    const sameAsCurrent = await bcrypt.compare(newPassword, user.password);
    if (sameAsCurrent)
      return res.status(400).json({ message: "New password cannot be the same as the current password." });

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashed, passwordNeverChanged: false },
    });

    res.json({ message: "Password changed successfully. Please login again." });
  } catch (err) {
    console.error(" changeDefaultPassword:", err);
    res.status(500).json({ message: "Failed to change password: " + err.message });
  }
};

/* ══════════════════════════════════════════
   FORGOT PASSWORD — Step 1: Send OTP
══════════════════════════════════════════ */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await prisma.user.findUnique({ where: { email } });
    // Always return success (security: don't reveal if email exists)
    if (!user) {
      return res.json({ message: "If that email is registered, you'll receive an OTP shortly." });
    }

    const otp        = generateOTP();
    const expiresAt  = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    const hashedOtp  = await bcrypt.hash(otp, 10);

    // Store hashed OTP via raw SQL (new columns)
    await prisma.$executeRawUnsafe(
      `UPDATE "User" SET "otpCode" = $1, "otpExpiresAt" = $2 WHERE id = $3`,
      hashedOtp, expiresAt, user.id
    );

    // Send OTP email
    await sendEmail(
      email,
      "[Lingaasys] Your Password Reset OTP",
      otpEmailHtml(otp, "Password Reset")
    );

    res.json({ message: "OTP sent to your email address. Valid for 10 minutes." });
  } catch (err) {
    console.error(" forgotPassword:", err);
    res.status(500).json({ message: "Failed to send OTP: " + err.message });
  }
};

/* ══════════════════════════════════════════
   VERIFY OTP — Step 2
══════════════════════════════════════════ */
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required." });

    const rows = await prisma.$queryRawUnsafe(
      `SELECT id, "otpCode", "otpExpiresAt" FROM "User" WHERE email = $1`, email
    );
    if (!rows.length)
      return res.status(400).json({ message: "Invalid request." });

    const user = rows[0];

    if (!user.otpCode)
      return res.status(400).json({ message: "No OTP requested. Please request a new one." });

    if (new Date() > new Date(user.otpExpiresAt))
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });

    const valid = await bcrypt.compare(otp.trim(), user.otpCode);
    if (!valid)
      return res.status(400).json({ message: "Invalid OTP. Please check and try again." });

    // Generate short-lived reset token
    const resetToken = jwt.sign(
      { id: user.id, email, purpose: "password_reset" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    // Clear OTP
    await prisma.$executeRawUnsafe(
      `UPDATE "User" SET "otpCode" = NULL, "otpExpiresAt" = NULL WHERE id = $1`,
      user.id
    );

    res.json({ message: "OTP verified successfully.", resetToken });
  } catch (err) {
    console.error(" verifyOTP:", err);
    res.status(500).json({ message: "OTP verification failed: " + err.message });
  }
};

/* ══════════════════════════════════════════
   RESET PASSWORD — Step 3
══════════════════════════════════════════ */
export const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword, confirmPassword } = req.body;

    if (!resetToken || !newPassword || !confirmPassword)
      return res.status(400).json({ message: "All fields are required." });

    if (newPassword !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match." });

    const pwError = validatePassword(newPassword);
    if (pwError) return res.status(400).json({ message: pwError });

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({ message: "Reset link expired or invalid. Please start again." });
    }

    if (decoded.purpose !== "password_reset")
      return res.status(400).json({ message: "Invalid reset token." });

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(404).json({ message: "User not found." });

    // Ensure new password ≠ old password
    const sameAsOld = await bcrypt.compare(newPassword, user.password);
    if (sameAsOld)
      return res.status(400).json({ message: "New password cannot be the same as your old password." });

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: decoded.id },
      data: { password: hashed, passwordNeverChanged: false },
    });

    res.json({ message: "Password reset successfully. Please login with your new password." });
  } catch (err) {
    console.error(" resetPassword:", err);
    res.status(500).json({ message: "Password reset failed: " + err.message });
  }
};

/* ══════════════════════════════════════════
   GET CURRENT USER
══════════════════════════════════════════ */
export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, email: true, username: true,
        role: true, designation: true, passwordNeverChanged: true,
      },
    });
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({
      ...user,
      mustChangePassword: user.passwordNeverChanged && user.role !== "USER",
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch user." });
  }
};