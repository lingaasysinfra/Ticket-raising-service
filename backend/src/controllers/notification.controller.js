import prisma from "../config/prisma.js";

/* ================= GET NOTIFICATIONS FOR USER ================= */
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50, // limit to latest 50
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error(" Error fetching notifications:", err);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
};

/* ================= MARK NOTIFICATION AS READ ================= */
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findUnique({
      where: { id: Number(id) },
    });

    if (!notification) return res.status(404).json({ message: "Notification not found" });
    if (notification.userId !== userId) return res.status(403).json({ message: "Not authorized" });

    const updated = await prisma.notification.update({
      where: { id: Number(id) },
      data: { isRead: true },
    });

    res.json(updated);
  } catch (err) {
    console.error(" Error marking notification as read:", err);
    res.status(500).json({ message: "Failed to mark notification" });
  }
};

/* ================= MARK ALL AS READ ================= */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    console.error(" Error marking all notifications as read:", err);
    res.status(500).json({ message: "Failed to mark all notifications" });
  }
};

/* ================= DELETE NOTIFICATION ================= */
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findUnique({
      where: { id: Number(id) },
    });

    if (!notification) return res.status(404).json({ message: "Notification not found" });
    if (notification.userId !== userId) return res.status(403).json({ message: "Not authorized" });

    await prisma.notification.delete({ where: { id: Number(id) } });

    res.json({ message: "Notification deleted" });
  } catch (err) {
    console.error(" Error deleting notification:", err);
    res.status(500).json({ message: "Failed to delete notification" });
  }
};

/* ================= CREATE NOTIFICATION (internal helper) ================= */
export const createNotification = async (userId, title, message, type = "info") => {
  try {
    if (!userId || !title || !message) {
      console.warn(" createNotification called with missing params:", { userId, title, message });
      return null;
    }

    const notification = await prisma.notification.create({
      data: {
        userId: Number(userId),
        title,
        message,
        type,
        isRead: false,
      },
    });

    console.log(`🔔 Notification created for user ${userId}: "${title}"`);
    return notification;
  } catch (err) {
    console.error(" Error creating notification:", err);
    return null; // non-fatal — don't crash the parent operation
  }
};