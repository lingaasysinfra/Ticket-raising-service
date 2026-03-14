import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronLeft, X } from "lucide-react";
import MainLayout from "../Layout/MainLayout";
import api from "../services/api";

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showStopModal, setShowStopModal] = useState(false);
  const [processingAction, setProcessingAction] = useState(false);
  // state to trigger refetch after pause/resume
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
      // timer is running only when status is IN_PROGRESS and we actually
      // have a start timestamp – a paused ticket remains IN_PROGRESS but
      // timerStart gets cleared by the backend.
      setTimerRunning(
        res.data.status === "IN_PROGRESS" && !!res.data.timerStart
      );
      setLoading(false);
    } catch (err) {
      console.error("Error fetching ticket:", err);
      setError("Failed to load ticket");
      setLoading(false);
    }
  };

  const handleStartTimer = async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await api.post(`/tickets/${id}/start`, {}, { headers });
      console.log(" Timer started/resumed");
      setTimerRunning(true);
      await fetchTicket();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to start timer");
    }
  };

  const handlePauseTimer = async () => {
    setProcessingAction(true);
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await api.post(`/tickets/${id}/pause`, {}, { headers });
      console.log(" Timer paused");
      setTimerRunning(false);
      setShowStopModal(false);
      await fetchTicket();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to pause timer");
    } finally {
      setProcessingAction(false);
    }
  };

  const handleStopTimer = () => {
    // user clicked the red "Stop Timer" button – show modal asking if
    // they want to pause the timer or complete the ticket.
    setShowStopModal(true);
  };


  const handleCompleted = async () => {
    setProcessingAction(true);
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await api.post(`/tickets/${id}/stop`, {}, { headers });
      console.log(" Timer stopped");
      setTimerRunning(false);
      setShowStopModal(false);
      await fetchTicket();
      // redirect to invoice creation for this ticket
      navigate(`/invoices/create/${id}`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to complete ticket");
    } finally {
      setProcessingAction(false);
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
            {ticket.accumulatedTime > 0 && (
              <p className="text-sm text-gray-500 mt-2">
                Elapsed so far: {ticket.accumulatedTime.toFixed(2)} minutes
              </p>
            )}
          </div>

          <div className="flex gap-3 flex-wrap">
            {canManageTimer && (
              <>
                <button
                  onClick={handleStartTimer}
                  disabled={timerRunning}
                  className={`px-4 py-2 rounded text-white ${
                    timerRunning ? "bg-gray-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {timerRunning
                    ? "Timer Running"
                    : ticket?.accumulatedTime > 0
                    ? "Resume Timer"
                    : "Start Timer"}
                </button>
                {timerRunning && (
                  <button
                    onClick={handleStopTimer}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Stop Timer
                  </button>
                )}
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

      {/* Stop Timer Modal */}
      {showStopModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Timer Action</h2>
              <button
                onClick={() => setShowStopModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <p className="text-gray-600 mb-6">Do you want to pause the timer or finish the ticket?</p>

            <div className="flex flex-col gap-3">
              <button
                onClick={handlePauseTimer}
                disabled={processingAction}
                className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processingAction ? "Processing..." : "Pause Timer"}
              </button>
              <button
                onClick={handleCompleted}
                disabled={processingAction}
                className="w-full px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processingAction ? "Processing..." : "Mark as Completed"}
              </button>
              <button
                onClick={() => setShowStopModal(false)}
                disabled={processingAction}
                className="w-full px-6 py-3 bg-gray-300 text-gray-800 font-semibold rounded-lg hover:bg-gray-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
