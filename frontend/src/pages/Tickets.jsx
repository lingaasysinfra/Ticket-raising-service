import { useState, useEffect } from "react";
import MainLayout from "../Layout/MainLayout";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import AssignTicketModal from "../components/AssignTicketModal";

export default function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [assignmentFilter, setAssignmentFilter] = useState("All");

  // fetch from API on mount
  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const res = await API.get("/tickets", { headers: { Authorization: `Bearer ${token}` } });
        setTickets(res.data || []);
      } catch (err) {
        console.error("Failed to load tickets:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const filteredTickets = tickets.filter((ticket) => {
    return (
      ticket.title.toLowerCase().includes(search.toLowerCase()) &&
      (statusFilter === "All" || ticket.status === statusFilter) &&
      (priorityFilter === "All" || ticket.priority === priorityFilter) &&
      (assignmentFilter === "All" ||
        (assignmentFilter === "Assigned" && ticket.assignedTo) ||
        (assignmentFilter === "Unassigned" && !ticket.assignedTo))
    );
  });

  const { user } = useAuth();
  const canAssign = user && (user.role === "SUPERADMIN" || user.role === "MANAGER");

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [ticketToAssign, setTicketToAssign] = useState(null);

  const handleAssignSuccess = async () => {
    // reload tickets after assignment
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await API.get("/tickets", { headers: { Authorization: `Bearer ${token}` } });
      setTickets(res.data || []);
    } catch (err) {
      console.error("Failed to refresh tickets after assign:", err);
    } finally {
      setLoading(false);
    }
  };
  
  const openAssign = (id) => {
    setTicketToAssign(id);
    setShowAssignModal(true);
  };

  return (
    <>
      <MainLayout>
      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold">All Tickets</h1>
          <p className="text-gray-500">
            Manage and track all service tickets
          </p>
        </div>

      {/* Filters Section */}
      <div className="bg-white rounded-xl shadow p-4 mb-6 flex flex-col md:flex-row gap-4 items-center">
        {/* Search */}
        <input
          type="text"
          placeholder="Search tickets..."
          className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {/* status/priority filters next to search */}
        <select
          className="border rounded-lg px-4 py-2"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select
          className="border rounded-lg px-4 py-2"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
        <select
          className="border rounded-lg px-4 py-2"
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value)}
        >
          <option value="All">All Tickets</option>
          <option value="Assigned">Assigned</option>
          <option value="Unassigned">Unassigned</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center p-6 text-gray-500">Loading tickets...</div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">ID</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Title</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Raised By</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Assigned To</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Priority</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Date</th>
                {canAssign && <th className="px-6 py-3 text-center text-sm font-medium text-gray-600">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-600">TKT-{String(ticket.id).padStart(3, "0")}</td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-800">{ticket.title}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.createdBy?.username || "-"}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.assignedTo?.username || "-"}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.priority}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.status}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{new Date(ticket.createdAt).toLocaleDateString()}</td>
                  {canAssign && (
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => openAssign(ticket.id)}
                        className="text-orange-600 hover:text-orange-800"
                      >{ticket.assignedTo ? "Reassign" : "Assign"}</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
      </MainLayout>
      <AssignTicketModal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        onAssign={handleAssignSuccess}
        initialTicket={ticketToAssign}
      />
    </>
  );
}

