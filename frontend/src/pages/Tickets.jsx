import { useState, useEffect } from "react";
import MainLayout from "../Layout/MainLayout";
import API from "../services/api";

export default function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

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
      (priorityFilter === "All" || ticket.priority === priorityFilter)
    );
  });

  return (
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
      <div className="bg-white rounded-xl shadow p-4 mb-6 flex flex-col md:flex-row gap-4">
        {/* Search */}
        <input
          type="text"
          placeholder="Search tickets..."
          className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Priority</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-600">TKT-{String(ticket.id).padStart(3, "0")}</td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-800">{ticket.title}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.createdBy?.username || "-"}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.priority}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ticket.status}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{new Date(ticket.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

        {/* Status Filter */}
        <select
          className="border rounded-lg px-4 py-2"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option>All</option>
          <option>Open</option>
          <option>Closed</option>
          <option>In Progress</option>
        </select>

        {/* Priority Filter */}
        <select
          className="border rounded-lg px-4 py-2"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option>All</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>
      </div>
  </MainLayout>
  );
}

