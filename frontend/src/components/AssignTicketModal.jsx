import { useState, useEffect } from "react";
import { X, Send, Check } from "lucide-react";
import API from "../services/api";

export default function AssignTicketModal({ isOpen, onClose, onAssign, initialTicket }) {
  const [tickets, setTickets] = useState([]);
  const [team, setTeam] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState("");
  const [selectedEngineer, setSelectedEngineer] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchTickets();
      fetchTeam();
      if (initialTicket) {
        setSelectedTicket(String(initialTicket));
      }
    }
  }, [isOpen, initialTicket]);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      // Fetch only OPEN and IN_PROGRESS tickets
      const res = await API.get("/tickets", { headers: { Authorization: `Bearer ${token}` } });
      const unassigned = res.data.filter((t) => !t.assignedToId && (t.status === "OPEN" || t.status === "IN_PROGRESS"));
      setTickets(unassigned);
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
    }
  };

  const fetchTeam = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await API.get("/users", { headers: { Authorization: `Bearer ${token}` } });
      const engineers = res.data.filter((u) => u.role === "SUPPORT_ENGINEER" || u.role === "NETWORK_ENGINEER");
      setTeam(engineers);
    } catch (err) {
      console.error("Failed to fetch team:", err);
    }
  };

  const handleAssign = async () => {
    if (!selectedTicket || !selectedEngineer) {
      alert("Please select both ticket and engineer");
      return;
    }

    // Optimistic update - close immediately
    setShowSuccess(true);
    setLoading(true);
    onAssign(); // Refresh parent data immediately
    
    // Reset modal state for next use
    const ticketId = selectedTicket;
    const engineerId = selectedEngineer;
    setSelectedTicket("");
    setSelectedEngineer("");
    
    // Close modal after showing success
    setTimeout(() => {
      onClose();
      setShowSuccess(false);
    }, 500);

    // Send API request in background
    try {
      const token = localStorage.getItem("token");
      await API.post(
        "/tickets/assign",
        { ticketId: Number(ticketId), assignedToId: Number(engineerId) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log(" Ticket assigned successfully in background");
    } catch (err) {
      console.error("Failed to assign ticket:", err);
      // Re-fetch to sync if assignment failed
      setTimeout(() => onAssign(), 1000);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-6 w-96">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Assign Ticket</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Select Ticket */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Ticket</label>
            <select
              value={selectedTicket}
              onChange={(e) => setSelectedTicket(e.target.value)}
              disabled={!!initialTicket || loading}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100"
            >
              <option value="">Choose a ticket...</option>
              {tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  Ticket #{t.id}: {t.title}
                </option>
              ))}
            </select>
            {tickets.length === 0 && <p className="text-xs text-gray-500 mt-1">No unassigned tickets available</p>}
          </div>

          {/* Select Engineer */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Team Member</label>
            <select
              value={selectedEngineer}
              onChange={(e) => setSelectedEngineer(e.target.value)}
              disabled={loading}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100"
            >
              <option value="">Choose an engineer...</option>
              {team.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username} - {u.role === "SUPPORT_ENGINEER" ? "Support Engineer" : "Network Engineer"}
                </option>
              ))}
            </select>
            {team.length === 0 && <p className="text-xs text-gray-500 mt-1">No team members available</p>}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleAssign}
            disabled={loading || !selectedTicket || !selectedEngineer}
            className={`flex-1 py-2 rounded-lg disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition ${
              showSuccess
                ? "bg-green-600 text-white hover:bg-green-700"
                : "bg-orange-600 text-white hover:bg-orange-700"
            }`}
          >
            {showSuccess ? (
              <>
                <Check size={18} />
                Assigned!
              </>
            ) : (
              <>
                <Send size={18} />
                {loading ? "Assigning..." : "Assign Ticket"}
              </>
            )}
          </button>
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 bg-gray-300 text-gray-800 py-2 rounded-lg hover:bg-gray-400 font-medium transition disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
