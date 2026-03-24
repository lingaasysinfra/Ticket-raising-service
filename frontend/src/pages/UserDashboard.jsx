import { useState, useEffect } from "react";
import MainLayout from "../Layout/MainLayout";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Ticket, CheckCircle, Plus, Eye, AlertTriangle } from "lucide-react";

const STATUS_STYLES = {
  OPEN:        "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-yellow-100 text-yellow-700",
  COMPLETED:   "bg-green-100 text-green-700",
  CLOSED:      "bg-gray-100 text-gray-600",
};

export default function UserDashboard() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [tickets, setTickets]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => { fetchTickets(); }, []);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      const res   = await API.get("/tickets", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTickets(res.data || []);
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  // ── Stats ──
  // Open = OPEN + IN_PROGRESS (ticket is still active)
  const openCount   = tickets.filter(
    (t) => t.status === "OPEN" || t.status === "IN_PROGRESS"
  ).length;

  // Closed = COMPLETED + CLOSED
  const closedCount = tickets.filter(
    (t) => t.status === "COMPLETED" || t.status === "CLOSED"
  ).length;

  // Urgent = HIGH/CRITICAL that are still active (not COMPLETED or CLOSED)
  const urgentCount = tickets.filter(
    (t) =>
      (t.priority?.toUpperCase() === "HIGH" || t.priority?.toUpperCase() === "CRITICAL") &&
      t.status !== "COMPLETED" && t.status !== "CLOSED"
  ).length;

  const priorityColor = (p) => {
    switch (p?.toUpperCase()) {
      case "HIGH":     return "text-orange-600 font-semibold";
      case "CRITICAL": return "text-red-600 font-bold";
      case "MEDIUM":   return "text-yellow-600";
      default:         return "text-green-600";
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">My Dashboard</h1>
          <p className="text-gray-500">Track your support tickets and service requests</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl border shadow-sm p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">My Open Tickets</p>
              <p className="text-4xl font-bold text-gray-800">{openCount}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-xl">
              <Ticket className="text-blue-600 w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl border shadow-sm p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Closed Tickets</p>
              <p className="text-4xl font-bold text-gray-800">{closedCount}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-xl">
              <CheckCircle className="text-green-600 w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl border shadow-sm p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Urgent Tickets</p>
              <p className="text-4xl font-bold text-gray-800">{urgentCount}</p>
            </div>
            <div className="bg-red-100 p-3 rounded-xl">
              <AlertTriangle className="text-red-600 w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Raise ticket button */}
        <div className="mb-6">
          <button
            onClick={() => navigate("/raise-ticket")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg
                       font-medium flex items-center gap-2 transition shadow-sm hover:shadow"
          >
            <Plus size={18} /> Raise New Ticket
          </button>
        </div>

        {/* Tickets table */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">My Tickets</h3>
            <span className="text-sm text-gray-400">
              {tickets.length} ticket{tickets.length !== 1 ? "s" : ""}
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center">
              <div className="w-7 h-7 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Loading your tickets...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-10 text-center">
              <Ticket className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="font-medium text-gray-600 mb-1">No tickets yet</p>
              <p className="text-sm text-gray-400">
                Click "Raise New Ticket" to submit your first request.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Ticket ID</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Created</th>
                    {/* <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th> */}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 text-sm font-mono text-gray-500">
                        TKT-{String(ticket.id).padStart(3, "0")}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-800 max-w-[200px] truncate">
                        {ticket.title}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{ticket.category}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className={priorityColor(ticket.priority)}>{ticket.priority}</span>
                      </td>
                      <td className="px-6 py-4">
                        {/* Static badge — no dropdown for users */}
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[ticket.status] || "bg-gray-100 text-gray-600"}`}>
                          {ticket.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(ticket.createdAt).toLocaleDateString("en-IN")}
                      </td>
                      {/* <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => navigate(`/tickets/${ticket.id}`)}
                          className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800
                                     text-sm font-medium transition"
                        >
                          <Eye size={15} /> View
                        </button>
                      </td> */}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}