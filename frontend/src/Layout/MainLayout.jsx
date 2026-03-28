import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { Bell, CheckCheck, Info, Ticket, DollarSign, UserCheck } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import API from "../services/api";

const TYPE_ICON = {
  info:       { icon: Info,       bg: "bg-blue-100",   color: "text-blue-600" },
  assignment: { icon: UserCheck,  bg: "bg-indigo-100", color: "text-indigo-600" },
  invoice:    { icon: DollarSign, bg: "bg-green-100",  color: "text-green-600" },
  ticket:     { icon: Ticket,     bg: "bg-orange-100", color: "text-orange-600" },
};

export default function MainLayout({ children }) {
  const navigate = useNavigate();
  const [notifications, setNotifications]     = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await API.get("/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000); // refresh every 20s
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Mark single as read
  const handleMarkAsRead = async (id) => {
    try {
      const token = localStorage.getItem("token");
      await API.put(`/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error("Failed to mark notification:", err);
    }
  };

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await API.put("/notifications/read-all", {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const timeAgo = (dateStr) => {
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 60)   return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="flex bg-gray-100 h-screen overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-end shadow-sm">

          {/* Theme toggle + Notification Bell */}
          <div className="flex items-center gap-3">
          <ThemeToggle />
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="notif-bell relative p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
            >
              <Bell size={22} />
              {unreadCount > 0 && (
                <span className="badge-pulse absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold
                                 rounded-full w-4 h-4 flex items-center justify-center leading-none">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown */}
            {showNotifications && (
              <div className="dropdown-enter absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">

                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
                    {unreadCount > 0 && (
                      <p className="text-xs text-gray-400 mt-0.5">{unreadCount} unread</p>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-medium transition"
                    >
                      <CheckCheck size={14} />
                      Mark all read
                    </button>
                  )}
                </div>

                {/* List */}
                <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-50">
                  {notifications.length === 0 ? (
                    <div className="py-12 text-center">
                      <Bell className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-400 font-medium">No notifications yet</p>
                      <p className="text-xs text-gray-300 mt-1">You're all caught up!</p>
                    </div>
                  ) : (
                    notifications.map((n) => {
                      const typeInfo = TYPE_ICON[n.type] || TYPE_ICON.info;
                      const Icon = typeInfo.icon;
                      return (
                        <div
                          key={n.id}
                          onClick={async () => {
                            if (!n.isRead) await handleMarkAsRead(n.id);
                            if (n.link) {
                              setShowNotifications(false);
                              navigate(n.link);
                            }
                          }}
                          className={`flex gap-3 px-5 py-4 transition
                            ${n.link
                              ? "cursor-pointer hover:bg-orange-50"
                              : !n.isRead
                              ? "bg-blue-50/60 hover:bg-blue-50 cursor-pointer"
                              : "hover:bg-gray-50 cursor-default"
                            }`}
                        >
                          {/* Icon */}
                          <div className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${typeInfo.bg}`}>
                            <Icon className={`w-4 h-4 ${typeInfo.color}`} />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className={`text-sm leading-tight ${!n.isRead ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>
                                {n.title}
                              </p>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <span className="text-xs text-gray-400 whitespace-nowrap">
                                  {timeAgo(n.createdAt)}
                                </span>
                                {!n.isRead && (
                                  <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
                              {n.message}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                  <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 text-center">
                    <p className="text-xs text-gray-400">
                      Showing latest {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          </div>  {/* end flex items-center gap-3 */}
        </div>

        {/* Page content */}
        <div className="flex-1 p-8 overflow-y-auto"><div className="page-wrapper">{children}</div></div>
      </div>
    </div>
  );
}