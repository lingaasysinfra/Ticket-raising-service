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

  // If auth state not ready yet
  if (!user) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  // Role-based dashboards
  if (user.role === "USER") return <UserDashboard />;
  if (user.role === "SUPPORT_ENGINEER" || user.role === "NETWORK_ENGINEER") return <EngineerDashboard />;

  const canAssign = user && (user.role === "SUPERADMIN" || user.role === "MANAGER");

  const handleAssignSuccess = () => {
    // refresh tickets after successful assign
    (async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await API.get("/tickets", { headers: { Authorization: `Bearer ${token}` } });
        setTickets(res.data || []);
      } catch (err) {
        console.error("Failed to refresh tickets:", err);
      }
    })();
  };

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount = tickets.filter((t) => t.status === "COMPLETED" || t.status === "CLOSED").length;
  const urgentCount = tickets.filter((t) => t.priority === "HIGH" || t.priority === "CRITICAL").length;

  const totalServices = invoices.length;
  const revenue = invoices.reduce((s, inv) => s + (inv.totalCharge || 0), 0);

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>
          <p className="text-gray-500">Overview of the IT service desk activity</p>
        </div>

      {/* ===== Stats (four cards) ===== */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard title="Open Tickets" value={openCount} icon={Ticket} iconBg="bg-blue-100" iconColor="text-blue-600" />
        <StatCard title="In Progress" value={inProgressCount} icon={Clock} iconBg="bg-indigo-100" iconColor="text-indigo-600" />
        <StatCard title="Closed Tickets" value={closedCount} icon={CheckCircle} iconBg="bg-green-100" iconColor="text-green-600" />
        <StatCard title="Urgent" value={urgentCount} icon={AlertTriangle} iconBg="bg-red-100" iconColor="text-red-600" />
      </div>

      <div className="mb-8 flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate("/raise-ticket")} className="bg-gradient-to-br from-blue-500 to-blue-600 text-white px-6 py-3 rounded-lg inline-flex items-center gap-3"> <Plus /> Raise New Ticket</button>
          {canAssign && (
            <button onClick={() => setShowAssignModal(true)} className="bg-gradient-to-br from-orange-500 to-orange-600 text-white px-6 py-3 rounded-lg inline-flex items-center gap-3">
              <Plus /> Assign Ticket
            </button>
          )}
        </div>
      </div>

      {/* ===== Recent Tickets (latest 3) ===== */}
      <div className="bg-white rounded-xl border p-6 mb-8 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold">All Recent Tickets</h3>
          <button onClick={() => navigate("/tickets")} className="text-blue-600 text-sm font-medium hover:underline">View all →</button>
        </div>

        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading recent tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-6 text-sm text-gray-500">No recent tickets yet.</div>
        ) : (
          <div className="space-y-4">
            {tickets.slice(0, 3).map((ticket) => (
              <div key={ticket.id} className="flex justify-between items-center">
                <div className="flex gap-6 items-center">
                  <p className="text-xs text-gray-400">TKT-{String(ticket.id).padStart(3, "0")}</p>
                  <div>
                    <p className="font-medium">{ticket.title}</p>
                    <p className="text-sm text-gray-500">{(ticket.createdBy && ticket.createdBy.username) || (ticket.createdByUser && ticket.createdByUser.username) || "User"} · {ticket.category}</p>
                  </div>
                </div>
                <span className="px-4 py-1 bg-blue-100 text-blue-600 text-sm rounded-full">{ticket.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== Bottom Section: Service Summary & Default Charges ===== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="text-green-600 w-5 h-5" />
            <h3 className="font-semibold">Service Summary</h3>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Total services</span>
              <span>{totalServices}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Revenue generated</span>
              <span>₹{revenue}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <h3 className="font-semibold mb-4">Default Charges</h3>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Base service charge</span>
              <span>₹100</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Hardware replacement</span>
              <span>₹250+</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Emergency support</span>
              <span>₹500</span>
            </div>
          </div>
        </div>
      </div>

      {/* Assign Ticket Modal */}
      <AssignTicketModal isOpen={showAssignModal} onClose={() => setShowAssignModal(false)} onAssign={handleAssignSuccess} />

      </div>
    </MainLayout>
  );
}
