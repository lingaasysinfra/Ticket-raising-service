import { useState } from "react";

export default function Tickets() {
  // Temporary static data (backend comes later)
  const tickets = [
    {
      id: "TKT-001",
      title: "Blue Screen error",
      raisedBy: "Super Admin",
      priority: "Medium",
      status: "Open",
      date: "10 Feb 2026",
    },
  ];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const filteredTickets = tickets.filter((ticket) => {
    return (
      ticket.title.toLowerCase().includes(search.toLowerCase()) &&
      (statusFilter === "All" || ticket.status === statusFilter) &&
      (priorityFilter === "All" || ticket.priority === priorityFilter)
    );
  });

  return (
    <div className="p-8 w-full">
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

      {/* Tickets Table */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-left">
          <thead className="border-b text-gray-500 text-sm">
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
            {filteredTickets.map((ticket) => (
              <tr key={ticket.id} className="border-b hover:bg-gray-50">
                <td className="p-4 text-blue-600 font-medium">
                  {ticket.id}
                </td>

                <td className="font-medium">{ticket.title}</td>

                <td className="text-gray-600">{ticket.raisedBy}</td>

                {/* Priority */}
                <td
                  className={`font-medium ${
                    ticket.priority === "High"
                      ? "text-red-500"
                      : ticket.priority === "Medium"
                      ? "text-orange-500"
                      : "text-green-500"
                  }`}
                >
                  {ticket.priority}
                </td>

                {/* Status Badge */}
                <td>
                  <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-sm">
                    {ticket.status}
                  </span>
                </td>

                <td className="text-gray-500">{ticket.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
