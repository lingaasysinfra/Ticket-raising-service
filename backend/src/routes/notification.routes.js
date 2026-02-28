import express from "express";
import {
  getNotifications,
  markAsRead,
  deleteNotification,
} from "../controllers/notification.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Get notifications for authenticated user
router.get("/", authenticate, getNotifications);

// Mark notification as read
router.put("/:id/read", authenticate, markAsRead);

// Delete notification
router.delete("/:id", authenticate, deleteNotification);

export default router;
