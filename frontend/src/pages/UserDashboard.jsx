import { useState, useEffect } from "react";
import MainLayout from "../Layout/MainLayout";
import StatCard from "../components/StatCard";
import API from "../services/api";
import { Ticket, Clock, CheckCircle, AlertTriangle, Eye } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    open: 0,
    inProgress: 0,
    closed: 0,
    urgent: 0,
  });

  useEffect(() => {
    fetchUserTickets();
  }, [user?.id]);

  const fetchUserTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await API.get("/tickets", {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Filter to only tickets created by this user
      const userTickets = res.data.filter((t) => t.createdById === user?.id);
      setTickets(userTickets);

      // Calculate stats
      const openCount = userTickets.filter((t) => t.status === "OPEN").length;
      const inProgressCount = userTickets.filter((t) => t.status === "IN_PROGRESS").length;
      const closedCount = userTickets.filter((t) => t.status === "CLOSED").length;
      const urgentCount = userTickets.filter((t) => t.priority === "HIGH" || t.priority === "CRITICAL").length;

      setStats({
        open: openCount,
        inProgress: inProgressCount,
        closed: closedCount,
        urgent: urgentCount,
      });
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "OPEN":
        return "bg-blue-100 text-blue-600";
      case "IN_PROGRESS":
        return "bg-yellow-100 text-yellow-600";
      case "COMPLETED":
        return "bg-purple-100 text-purple-600";
      case "CLOSED":
        return "bg-green-100 text-green-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "CRITICAL":
        return "text-red-600";
      case "HIGH":
        return "text-orange-600";
      case "MEDIUM":
        return "text-yellow-600";
      case "LOW":
        return "text-green-600";
      default:
        return "text-gray-600";
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">My Dashboard</h1>
          <p className="text-gray-500">Track your support tickets and service requests</p>
        </div>

      {/* Stats (only Open and Closed for regular users) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <StatCard
          title="My Open Tickets"
          value={stats.open}
          icon={Ticket}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
        />

        <StatCard
          title="Completed / Closed"
          value={stats.closed}
          icon={CheckCircle}
          iconBg="bg-green-100"
          iconColor="text-green-600"
        />
      </div>

      {/* Raise Ticket Button */}
      <div className="mb-8">
        <button
          onClick={() => navigate("/raise-ticket")}
          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:from-blue-600 hover:to-blue-700 transition"
        >
          + Raise New Ticket
        </button>
      </div>

      {/* Tickets List */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b sticky top-0 bg-white">
          <h3 className="text-lg font-semibold">My Tickets</h3>
        </div>

        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <p className="mb-2">No tickets yet</p>
            <p className="text-sm">Create your first support ticket to get started</p>
          </div>
        ) : (
          <div className="overflow-y-auto" style={{ maxHeight: "500px" }}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Ticket ID</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Title</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Category</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Priority</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Created</th>
                    <th className="px-6 py-3 text-center text-sm font-medium text-gray-600">Action</th>
                  </tr>
                </thead>
                <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="border-b hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-sm text-gray-600 font-mono whitespace-nowrap">TKT-{String(ticket.id).padStart(3, "0")}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-800 whitespace-nowrap">{ticket.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">{ticket.category}</td>
                    <td className="px-6 py-4 text-sm whitespace-nowrap">
                      <span className={`font-medium ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <button
                        onClick={() => navigate(`/tickets/${ticket.id}`)}
                        className="text-blue-600 hover:text-blue-800 transition inline-flex items-center gap-1"
                        title="View ticket details"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>
      </div>
    </MainLayout>
  );
}
