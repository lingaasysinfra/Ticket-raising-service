import { useEffect, useState, useRef } from "react";
import { Search, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../Layout/MainLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const ALL_STATUS_OPTIONS = ["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"];
const ENGINEER_STATUS_OPTIONS = ["OPEN", "IN_PROGRESS"];
const PRIORITY_OPTIONS = ["Low", "Medium", "High", "CRITICAL"];

const STATUS_STYLES = {
  OPEN:        { pill: "bg-blue-100 text-blue-700",    dot: "bg-blue-500" },
  IN_PROGRESS: { pill: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  COMPLETED:   { pill: "bg-green-100 text-green-700",  dot: "bg-green-500" },
  CLOSED:      { pill: "bg-gray-100 text-gray-600",    dot: "bg-gray-400" },
};

/* ── Inline status dropdown ── */
function StatusDropdown({ ticketId, currentStatus, onStatusChange, canEdit, options = ALL_STATUS_OPTIONS }) {
  const [open, setOpen]       = useState(false);
  const [updating, setUpdating] = useState(false);
  const ref = useRef(null);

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
    <div ref={ref} className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => canEdit && setOpen(!open)}
        disabled={!canEdit || updating}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold
          transition border border-transparent
          ${style.pill}
          ${canEdit ? "hover:border-gray-300 cursor-pointer" : "cursor-default"}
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
        {canEdit && <ChevronDown size={10} className="flex-shrink-0" />}
      </button>

      {open && (
        <div className="absolute z-50 mt-1 left-0 bg-white rounded-xl shadow-xl border border-gray-200 py-1 min-w-[160px]">
          {options.map((s) => {
            const st = STATUS_STYLES[s];
            return (
              <button
                key={s}
                onClick={() => handleSelect(s)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-gray-50 transition
                  ${s === currentStatus ? "bg-gray-50" : ""}`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${st.dot}`} />
                <span className={`px-2 py-0.5 rounded-full ${st.pill}`}>
                  {s.replace("_", " ")}
                </span>
                {s === currentStatus && (
                  <span className="ml-auto text-gray-400 text-[10px]">current</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Main page ── */
export default function AllTickets() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tickets, setTickets]           = useState([]);
  const [search, setSearch]             = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await api.get("/tickets", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTickets(res.data);
    } catch (err) {
      console.error("Error fetching tickets:", err);
    }
  };

  useEffect(() => { fetchTickets(); }, []);

  const handleStatusChange = async (ticketId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      await api.patch(
        `/tickets/${ticketId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t))
      );
    } catch (err) {
      console.error("Failed to update status:", err);
      alert(err?.response?.data?.message || "Failed to update status");
    }
  };

  // Who can edit status inline
  const isEngineerRole = user?.role === "SUPPORT_ENGINEER" || user?.role === "NETWORK_ENGINEER";
  const dropdownOptions = isEngineerRole ? ENGINEER_STATUS_OPTIONS : ALL_STATUS_OPTIONS;
  const canEditStatus =
    user?.role === "SUPERADMIN" ||
    user?.role === "MANAGER" ||
    user?.role === "SUPPORT_ENGINEER" ||
    user?.role === "NETWORK_ENGINEER";

  // Filtered list
  const filtered = tickets.filter((t) => {
    const matchSearch =
      !search ||
      t.title?.toLowerCase().includes(search.toLowerCase()) ||
      t.createdBy?.username?.toLowerCase().includes(search.toLowerCase()) ||
      `TKT-${String(t.id).padStart(3, "0")}`.toLowerCase().includes(search.toLowerCase());
    const matchStatus   = !filterStatus   || t.status === filterStatus;
    const matchPriority = !filterPriority || t.priority?.toLowerCase() === filterPriority.toLowerCase();
    return matchSearch && matchStatus && matchPriority;
  });

  const priorityColor = (p) => {
    switch (p?.toUpperCase()) {
      case "CRITICAL": return "text-red-600 font-bold";
      case "HIGH":     return "text-orange-600 font-semibold";
      case "MEDIUM":   return "text-yellow-600";
      default:         return "text-green-600";
    }
  };

  return (
    <MainLayout>
      <div>
        {/* Header */}
        <h1 className="text-2xl font-semibold text-gray-800">All Tickets</h1>
        <p className="text-gray-500 mb-6">Manage and track all service tickets</p>

        {/* Filters */}
        <div className="bg-white p-4 rounded-xl shadow-sm border flex flex-wrap gap-3 items-center mb-6">
          <div className="flex items-center border rounded-lg px-3 py-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-gray-400 mr-2 flex-shrink-0" />
            <input
              placeholder="Search tickets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="outline-none w-full text-sm"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            <option value="">All Status</option>
            {options.map((s) => (
              <option key={s} value={s}>{s.replace("_", " ")}</option>
            ))}
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            <option value="">All Priority</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          {(search || filterStatus || filterPriority) && (
            <button
              onClick={() => { setSearch(""); setFilterStatus(""); setFilterPriority(""); }}
              className="text-xs text-gray-400 hover:text-gray-700 transition underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">ID</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Title</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Raised By</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Priority</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-gray-400 text-sm">
                    {tickets.length === 0 ? "No tickets found" : "No tickets match your filters"}
                  </td>
                </tr>
              ) : (
                filtered.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="hover:bg-orange-50/40 transition cursor-pointer"
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                  >
                    <td className="px-6 py-4 text-blue-600 font-mono text-sm font-semibold">
                      TKT-{String(ticket.id).padStart(3, "0")}
                    </td>

                    <td className="px-6 py-4 font-medium text-gray-800 text-sm max-w-[220px] truncate">
                      {ticket.title}
                    </td>

                    <td className="px-6 py-4 text-gray-500 text-sm">
                      {ticket.createdBy?.username || "User"}
                    </td>

                    <td className="px-6 py-4 text-sm">
                      <span className={priorityColor(ticket.priority)}>{ticket.priority}</span>
                    </td>

                    <td className="px-6 py-4">
                      <StatusDropdown
                        ticketId={ticket.id}
                        currentStatus={ticket.status}
                        onStatusChange={handleStatusChange}
                        canEdit={canEditStatus && ticket.status !== "CLOSED" && ticket.status !== "COMPLETED"}
                        options={dropdownOptions}
                      />
                    </td>

                    <td className="px-6 py-4 text-gray-400 text-sm">
                      {new Date(ticket.createdAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </MainLayout>
  );
}