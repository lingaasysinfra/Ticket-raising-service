import { useState, useEffect } from "react";
import MainLayout from "../Layout/MainLayout";
import StatCard from "../components/StatCard";
import API from "../services/api";
import { Ticket, Clock, CheckCircle, AlertTriangle, Eye, DollarSign } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function EngineerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    assigned: 0,
    inProgress: 0,
    completed: 0,
    urgent: 0,
  });

  useEffect(() => {
    fetchAssignedTickets();
  }, [user?.id]);

  const fetchAssignedTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await API.get("/tickets", {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Filter to only tickets assigned to this engineer
      const assignedTickets = res.data.filter((t) => t.assignedToId === user?.id);
      setTickets(assignedTickets);

      // Calculate stats
      const openCount = assignedTickets.filter((t) => t.status === "OPEN").length;
      const inProgressCount = assignedTickets.filter((t) => t.status === "IN_PROGRESS").length;
      const completedCount = assignedTickets.filter((t) => t.status === "COMPLETED" || t.status === "CLOSED").length;
      const urgentCount = assignedTickets.filter((t) => t.priority === "HIGH" || t.priority === "CRITICAL").length;

      setStats({
        assigned: openCount,
        inProgress: inProgressCount,
        completed: completedCount,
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
          <h1 className="text-2xl font-semibold text-gray-800">Engineer Dashboard</h1>
          <p className="text-gray-500">Manage your assigned tickets and track progress</p>
        </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Assigned to Me"
          value={stats.assigned}
          icon={Ticket}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
        />

        <StatCard
          title="In Progress"
          value={stats.inProgress}
          icon={Clock}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-600"
        />

        <StatCard
          title="Completed"
          value={stats.completed}
          icon={CheckCircle}
          iconBg="bg-green-100"
          iconColor="text-green-600"
        />

        <StatCard
          title="Urgent"
          value={stats.urgent}
          icon={AlertTriangle}
          iconBg="bg-red-100"
          iconColor="text-red-600"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <button
          onClick={() => navigate("/invoices")}
          className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-4 rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition flex items-center gap-3"
        >
          <DollarSign size={20} />
          View Invoices & Charges
        </button>

        <button
          onClick={() => navigate("/team")}
          className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-6 py-4 rounded-lg font-medium hover:from-purple-600 hover:to-purple-700 transition flex items-center gap-3"
        >
          <Ticket size={20} />
          View Team Members
        </button>
      </div>

      {/* Assigned Tickets */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">Assigned Tickets</h3>
        </div>

        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <p className="mb-2">No tickets assigned to you yet</p>
            <p className="text-sm">Check back soon for new assignments</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Ticket ID</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Title</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Category</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Priority</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Raised By</th>
                  <th className="px-6 py-3 text-center text-sm font-medium text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="border-b hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-sm text-gray-600 font-mono">TKT-{String(ticket.id).padStart(3, "0")}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-800">{ticket.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{ticket.category}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`font-medium ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {ticket.createdByUser?.username || "Unknown"}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => navigate(`/tickets/${ticket.id}`)}
                        className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-2"
                      >
                        <Eye size={18} />
                        <span className="text-sm">View</span>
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
