import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import MainLayout from "../Layout/MainLayout";
import StatCard from "../components/StatCard";
import AssignTicketModal from "../components/AssignTicketModal";
import UserDashboard from "./UserDashboard";
import EngineerDashboard from "./EngineerDashboard";

import {
  Ticket,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Plus,
  IndianRupee,
  Layers,
} from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await API.get("/tickets", { headers: { Authorization: `Bearer ${token}` } });
        setTickets(res.data || []);
      } catch (err) {
        console.error("Failed to fetch tickets:", err);
        setTickets([]);
      }
    };

    const fetchInvoices = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await API.get("/invoices", { headers: { Authorization: `Bearer ${token}` } });
        setInvoices(res.data || []);
      } catch (err) {
        console.error("Failed to fetch invoices:", err);
        setInvoices([]);
      }
    };

    (async () => {
      setLoading(true);
      await Promise.all([fetchTickets(), fetchInvoices()]);
      setLoading(false);
    })();
  }, []);

  if (!user) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  if (user.role === "USER") return <UserDashboard />;
  if (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") return <EngineerDashboard />;

  const canAssign = user && (user.role === "SUPERADMIN" || user.role === "MANAGER");

  const handleAssignSuccess = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await API.get("/tickets", { headers: { Authorization: `Bearer ${token}` } });
      setTickets(res.data || []);
    } catch (err) {
      console.error("Failed to refresh tickets:", err);
    }
  };

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount = tickets.filter(
    (t) => t.status === "COMPLETED" || t.status === "CLOSED"
  ).length;
  // Urgent = HIGH/CRITICAL that are still active (not COMPLETED or CLOSED)
  const urgentCount = tickets.filter(
    (t) =>
      (t.priority?.toUpperCase() === "HIGH" || t.priority?.toUpperCase() === "CRITICAL") &&
      t.status !== "COMPLETED" && t.status !== "CLOSED"
  ).length;

  // Service Summary: closed tickets = total services, sum of invoice totals = revenue
  const totalServices = closedCount;
  const revenue = invoices.reduce((sum, inv) => sum + (inv.totalCharge || 0), 0);

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>
          <p className="text-gray-500">Overview of the IT service desk activity</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard title="Open Tickets" value={openCount} icon={Ticket} iconBg="bg-blue-100" iconColor="text-blue-600" />
          <StatCard title="In Progress" value={inProgressCount} icon={Clock} iconBg="bg-indigo-100" iconColor="text-indigo-600" />
          <StatCard title="Closed Tickets" value={closedCount} icon={CheckCircle} iconBg="bg-green-100" iconColor="text-green-600" />
          <StatCard title="Urgent" value={urgentCount} icon={AlertTriangle} iconBg="bg-red-100" iconColor="text-red-600" />
        </div>

        {/* Action Buttons */}
        <div className="mb-8 flex items-center gap-4">
          <button
            onClick={() => navigate("/raise-ticket")}
            className="bg-gradient-to-br from-blue-500 to-blue-600 text-white px-6 py-3 rounded-lg inline-flex items-center gap-3 shadow hover:shadow-md transition"
          >
            <Plus size={18} /> Raise New Ticket
          </button>
          {canAssign && (
            <button
              onClick={() => setShowAssignModal(true)}
              className="bg-gradient-to-br from-orange-500 to-orange-600 text-white px-6 py-3 rounded-lg inline-flex items-center gap-3 shadow hover:shadow-md transition"
            >
              <Plus size={18} /> Assign Ticket
            </button>
          )}
        </div>

        {/* Recent Tickets */}
        <div className="bg-white rounded-xl border p-6 mb-8 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold">All Recent Tickets</h3>
            <button
              onClick={() => navigate("/tickets")}
              className="text-blue-600 text-sm font-medium hover:underline"
            >
              View all →
            </button>
          </div>

          {loading ? (
            <div className="p-6 text-center text-gray-500">Loading recent tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">No recent tickets yet.</div>
          ) : (
            <div className="space-y-4">
              {tickets.slice(0, 3).map((ticket) => (
                <div
                  key={ticket.id}
                  className="flex justify-between items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <div className="flex gap-6 items-center">
                    <p className="text-xs text-gray-400 font-mono">
                      TKT-{String(ticket.id).padStart(3, "0")}
                    </p>
                    <div>
                      <p className="font-medium">{ticket.title}</p>
                      <p className="text-sm text-gray-500">
                        {ticket.createdBy?.username || "User"} · {ticket.category}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-4 py-1 text-sm rounded-full font-medium ${
                      ticket.status === "OPEN"
                        ? "bg-blue-100 text-blue-600"
                        : ticket.status === "IN_PROGRESS"
                        ? "bg-yellow-100 text-yellow-700"
                        : ticket.status === "COMPLETED"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {ticket.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Service Summary */}
          <div className="bg-white rounded-xl border p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp className="text-green-600 w-5 h-5" />
              <h3 className="font-semibold text-gray-800">Service Summary</h3>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-100">
                <div className="flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <Layers className="text-green-600 w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Services Rendered</p>
                    <p className="text-xs text-gray-400">Completed + Closed tickets</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-green-700">{totalServices}</span>
              </div>

              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border border-blue-100">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-100 p-2 rounded-lg">
                    <IndianRupee className="text-blue-600 w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Revenue Generated</p>
                    <p className="text-xs text-gray-400">Sum of all invoice amounts</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-blue-700">₹{revenue.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Default Charges */}
          <div className="bg-white rounded-xl border p-6 shadow-sm">
            <h3 className="font-semibold mb-4 text-gray-800">Default Charges</h3>
            <div className="space-y-3 text-sm">
              {[
                { label: "Base service charge", value: "₹100" },
                { label: "Hardware replacement", value: "₹250+" },
                { label: "Emergency support", value: "₹500" },
              ].map((item) => (
                <div key={item.label} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                  <span className="text-gray-500">{item.label}</span>
                  <span className="font-semibold text-gray-800">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Assign Ticket Modal */}
        <AssignTicketModal
          isOpen={showAssignModal}
          onClose={() => setShowAssignModal(false)}
          onAssign={handleAssignSuccess}
        />
      </div>
    </MainLayout>
  );
}