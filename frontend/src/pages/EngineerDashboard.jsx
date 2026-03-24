import { useState, useEffect, useRef } from "react";
import MainLayout from "../Layout/MainLayout";
import StatCard from "../components/StatCard";
import API from "../services/api";
import { Ticket, Clock, CheckCircle, AlertTriangle, Eye, DollarSign, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const STATUS_OPTIONS = ["OPEN", "IN_PROGRESS"]; // Engineers can only toggle between OPEN and IN_PROGRESS

const STATUS_STYLES = {
  OPEN:        { pill: "bg-blue-100 text-blue-700",   dot: "bg-blue-500" },
  IN_PROGRESS: { pill: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  COMPLETED:   { pill: "bg-green-100 text-green-700",  dot: "bg-green-500" },
  CLOSED:      { pill: "bg-gray-100 text-gray-600",    dot: "bg-gray-400" },
};

/* ── Inline status dropdown component ── */
function StatusDropdown({ ticketId, currentStatus, onStatusChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = async (newStatus) => {
    if (newStatus === currentStatus) { setOpen(false); return; }
    setOpen(false);
    setUpdating(true);
    try {
      await onStatusChange(ticketId, newStatus);
    } finally {
      setUpdating(false);
    }
  };

  const style = STATUS_STYLES[currentStatus] || STATUS_STYLES.OPEN;

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => !disabled && setOpen(!open)}
        disabled={disabled || updating}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold
          transition border border-transparent
          ${style.pill}
          ${!disabled ? "hover:border-gray-300 cursor-pointer" : "cursor-default"}
          ${updating ? "opacity-60" : ""}`}
      >
        {updating ? (
          <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
          </svg>
        ) : (
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${style.dot}`} />
        )}
        {currentStatus.replace("_", " ")}
        {!disabled && <ChevronDown size={10} className="flex-shrink-0" />}
      </button>

      {open && (
        <div className="absolute z-50 mt-1 left-0 bg-white rounded-xl shadow-xl border border-gray-200 py-1 min-w-[150px]">
          {STATUS_OPTIONS.map((s) => {
            const st = STATUS_STYLES[s];
            return (
              <button
                key={s}
                onClick={() => handleSelect(s)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-gray-50 transition
                  ${s === currentStatus ? "bg-gray-50 font-bold" : ""}`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${st.dot}`} />
                <span className={`px-2 py-0.5 rounded-full ${st.pill}`}>
                  {s.replace("_", " ")}
                </span>
                {s === currentStatus && (
                  <span className="ml-auto text-gray-400 text-xs">current</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Main component ── */
export default function EngineerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAssignedTickets(); }, [user?.id]);

  const fetchAssignedTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await API.get("/tickets", {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Backend already filters by assignedToId for engineers
      setTickets(res.data || []);
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (ticketId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      await API.patch(
        `/tickets/${ticketId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Update local state immediately
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t))
      );
    } catch (err) {
      console.error("Failed to update status:", err);
      alert(err?.response?.data?.message || "Failed to update status");
    }
  };

  // Stats — closed = COMPLETED + CLOSED
  const assignedOpen    = tickets.filter((t) => t.status === "OPEN").length;
  const inProgress      = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount     = tickets.filter((t) => t.status === "COMPLETED" || t.status === "CLOSED").length;
  // Urgent = HIGH/CRITICAL priority AND still active (not completed/closed)
  const urgentCount     = tickets.filter(
    (t) =>
      (t.priority?.toUpperCase() === "HIGH" || t.priority?.toUpperCase() === "CRITICAL") &&
      t.status !== "COMPLETED" && t.status !== "CLOSED"
  ).length;

  const getPriorityColor = (priority) => {
    switch (priority?.toUpperCase()) {
      case "CRITICAL": return "text-red-600 font-bold";
      case "HIGH":     return "text-orange-600 font-semibold";
      case "MEDIUM":   return "text-yellow-600";
      case "LOW":      return "text-green-600";
      default:         return "text-gray-600";
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">Engineer Dashboard</h1>
          <p className="text-gray-500">Manage your assigned tickets and track progress</p>
        </div>

        {/* Stats — Closed (not Completed) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard title="Assigned to Me"  value={assignedOpen}  icon={Ticket}        iconBg="bg-blue-100"   iconColor="text-blue-600" />
          <StatCard title="In Progress"     value={inProgress}    icon={Clock}         iconBg="bg-indigo-100" iconColor="text-indigo-600" />
          <StatCard title="Closed Tickets"  value={closedCount}   icon={CheckCircle}   iconBg="bg-green-100"  iconColor="text-green-600" />
          <StatCard title="Urgent"          value={urgentCount}   icon={AlertTriangle} iconBg="bg-red-100"    iconColor="text-red-600" />
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={() => navigate("/invoices")}
            className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-4 rounded-lg font-medium
                       hover:from-green-600 hover:to-green-700 transition flex items-center gap-3"
          >
            <DollarSign size={20} />
            View Invoices &amp; Charges
          </button>
          <button
            onClick={() => navigate("/team")}
            className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-6 py-4 rounded-lg font-medium
                       hover:from-purple-600 hover:to-purple-700 transition flex items-center gap-3"
          >
            <Ticket size={20} />
            View Team Members
          </button>
        </div>

        {/* Assigned Tickets Table */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="p-6 border-b flex items-center justify-between">
            <h3 className="text-lg font-semibold">Assigned Tickets</h3>
            <span className="text-sm text-gray-400">{tickets.length} ticket{tickets.length !== 1 ? "s" : ""}</span>
          </div>

          {loading ? (
            <div className="p-10 text-center">
              <div className="w-7 h-7 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Loading tickets...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              <p className="font-medium mb-1">No tickets assigned to you yet</p>
              <p className="text-sm">Check back soon for new assignments</p>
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
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Raised By</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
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
                        <span className={getPriorityColor(ticket.priority)}>{ticket.priority}</span>
                      </td>
                      <td className="px-6 py-4">
                        {/* ✅ FIXED: COMPLETED/CLOSED → static badge only, no dropdown */}
                        {ticket.status === "COMPLETED" || ticket.status === "CLOSED" ? (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-default
                            ${ticket.status === "COMPLETED" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${ticket.status === "COMPLETED" ? "bg-green-500" : "bg-gray-400"}`} />
                            {ticket.status}
                          </span>
                        ) : (
                          <StatusDropdown
                            ticketId={ticket.id}
                            currentStatus={ticket.status}
                            onStatusChange={handleStatusChange}
                            disabled={ticket.status === "COMPLETED" || ticket.status === "CLOSED"}
                          />
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {ticket.createdBy?.username || "Unknown"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => navigate(`/tickets/${ticket.id}`)}
                          className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 text-sm font-medium transition"
                        >
                          <Eye size={15} /> View
                        </button>
                      </td>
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