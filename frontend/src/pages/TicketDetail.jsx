import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import MainLayout from "../Layout/MainLayout";
import api from "../services/api";

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const currentRole = localStorage.getItem("role");
  const currentUserId = parseInt(localStorage.getItem("id"));

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await api.get(`/tickets/${id}`, { headers });
      setTicket(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching ticket:", err);
      setError("Failed to load ticket");
      setLoading(false);
    }
  };

  const handleStartTimer = async () => {
    try {
      await api.post(`/tickets/${id}/start`);
      console.log("✅ Timer started");
      fetchTicket();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to start timer");
    }
  };

  const handleStopTimer = async () => {
    try {
      await api.post(`/tickets/${id}/stop`);
      console.log("✅ Timer stopped");
      fetchTicket();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to stop timer");
    }
  };

  if (loading) return <MainLayout><div>Loading...</div></MainLayout>;
  if (error || !ticket) return <MainLayout><div>{error}</div></MainLayout>;

  const isAssigned = ticket.assignedToId === currentUserId;
  const isOpen = ticket.status === "OPEN";
  const isInProgress = ticket.status === "IN_PROGRESS";
  const canAssign = ["SUPERADMIN", "MANAGER"].includes(currentRole) && isOpen;
  const canClaim = ["SUPPORT_ENGINEER", "NETWORK_ENGINEER"].includes(currentRole) && isOpen;
  const canManageTimer = isAssigned && isInProgress;

  return (
    <MainLayout>
      <div className="max-w-4xl">
        <button
          onClick={() => navigate("/tickets")}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-6"
        >
          <ChevronLeft size={20} />
          Back to Tickets
        </button>

        <div className="bg-white rounded-lg shadow p-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">{ticket.title}</h1>
              <p className="text-gray-500 mt-1">Ticket #TKT-{ticket.id.toString().padStart(3, "0")}</p>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${
              ticket.status === "OPEN"
                ? "bg-blue-100 text-blue-600"
                : ticket.status === "IN_PROGRESS"
                ? "bg-yellow-100 text-yellow-600"
                : "bg-green-100 text-green-600"
            }`}>
              {ticket.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8">
            <div>
              <p className="text-gray-500 text-sm">Priority</p>
              <p className="text-lg font-semibold text-gray-800">{ticket.priority}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm">Category</p>
              <p className="text-lg font-semibold text-gray-800">{ticket.category}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm">Raised By</p>
              <p className="text-lg font-semibold text-gray-800">{ticket.createdBy?.username}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm">Assigned To</p>
              <p className="text-lg font-semibold text-gray-800">
                {ticket.assignedTo?.username || "Unassigned"}
              </p>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Description</h3>
            <p className="text-gray-600 whitespace-pre-wrap">{ticket.description}</p>
          </div>

          <div className="flex gap-3 flex-wrap">
            {canManageTimer && (
              <>
                <button
                  onClick={handleStartTimer}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Start Timer
                </button>
                <button
                  onClick={handleStopTimer}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Stop Timer
                </button>
              </>
            )}
            {canClaim && (
              <button
                onClick={() => alert("Claim functionality - coming soon")}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Claim Ticket
              </button>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
