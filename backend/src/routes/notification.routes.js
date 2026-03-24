import express from "express";
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from "../controllers/notification.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Get all notifications for authenticated user
router.get("/", authenticate, getNotifications);

// Mark single notification as read
router.put("/:id/read", authenticate, markAsRead);

// Mark ALL notifications as read
router.put("/read-all", authenticate, markAllAsRead);

// Delete notification
router.delete("/:id", authenticate, deleteNotification);

export default router;