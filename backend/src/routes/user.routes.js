import express from "express";
import prisma from "../config/prisma.js";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// List users (no passwords)
router.get("/", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, email: true, role: true, designation: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    res.json(users);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

// Get single user
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, email: true, role: true, designation: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({ message: "Failed to fetch user" });
  }
});

// Create user (SUPERADMIN only) - used to add team members
router.post("/", authenticate, authorize("SUPERADMIN"), async (req, res) => {
  try {
    const { username, email, role, designation } = req.body;

    if (!username || !email || !role) {
      return res.status(400).json({ message: "username, email and role are required" });
    }

    if (role === "SUPERADMIN") {
      return res.status(403).json({ message: "Cannot create another SUPERADMIN" });
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) return res.status(400).json({ message: "Email already registered" });

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) return res.status(400).json({ message: "Username already taken" });

    const defaultPassword = "123";
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    // Ensure we pass a Prisma enum value for role
    let roleValue = role;
    try {
      if (typeof role === "string" && Prisma.Role[role]) {
        roleValue = Prisma.Role[role];
      }
    } catch (e) {
      // fall back to provided role string
    }

    const user = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: roleValue,
        designation: designation || null,
      },
    });

    res.status(201).json({
      message: "User created",
      user: { id: user.id, username: user.username, email: user.email, role: user.role, designation: user.designation },
      temporaryPassword: defaultPassword,
    });
  } catch (err) {
    console.error("Error creating user:", err);
    res.status(500).json({ message: "Failed to create user" });
  }
});

export default router;
