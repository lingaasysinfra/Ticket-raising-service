import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import MainLayout from "../Layout/MainLayout";
import api from "../services/api";

export default function AllTickets() {
  const [tickets, setTickets] = useState([]);

  // Fetch tickets from backend
  const fetchTickets = async () => {
    try {
      const res = await api.get("/tickets");
      setTickets(res.data);
    } catch (err) {
      console.error("Error fetching tickets:", err);
    }
  };

  // Load on page open
  useEffect(() => {
    fetchTickets();
  }, []);

  return (
    <MainLayout>
      <div>
      {/* Header */}
      <h1 className="text-2xl font-semibold text-gray-800">
        All Tickets
      </h1>
      <p className="text-gray-500 mb-6">
        Manage and track all service tickets
      </p>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow flex gap-4 items-center mb-6">
        <div className="flex items-center border rounded-md px-3 py-2 w-full">
          <Search size={18} className="text-gray-400 mr-2" />
          <input
            placeholder="Search tickets..."
            className="outline-none w-full"
          />
        </div>

        <select className="border rounded-md px-4 py-2">
          <option>All Status</option>
        </select>

        <select className="border rounded-md px-4 py-2">
          <option>All Priority</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-gray-500 text-sm">
            <tr>
              <th className="p-4">ID</th>
              <th>TITLE</th>
              <th>RAISED BY</th>
              <th>PRIORITY</th>
              <th>STATUS</th>
              <th>DATE</th>
            </tr>
          </thead>

          <tbody>
            {tickets.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-6 text-center text-gray-400">
                  No tickets found
                </td>
              </tr>
            ) : (
              tickets.map((ticket) => (
                <tr key={ticket.id} className="border-t">
                  <td className="p-4 text-blue-600">
                    {ticket.ticketId || `TKT-${ticket.id}`}
                  </td>

                  <td>{ticket.title}</td>

                  <td className="text-gray-600">
                    {ticket.raisedBy?.name || "User"}
                  </td>

                  <td className="text-orange-500">
                    {ticket.priority}
                  </td>

                  <td>
                    <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-sm">
                      • {ticket.status}
                    </span>
                  </td>

                  <td className="text-gray-500">
                    {new Date(ticket.createdAt).toLocaleDateString()}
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