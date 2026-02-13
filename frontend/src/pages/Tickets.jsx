export default function Tickets() {
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">All Tickets</h2>
      <table className="w-full bg-white shadow rounded">
        <thead>
          <tr className="border-b">
            <th className="p-2">ID</th>
            <th>Title</th>
            <th>Status</th>
            <th>Priority</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b">
            <td className="p-2">TKT-001</td>
            <td>Blue Screen Error</td>
            <td>Open</td>
            <td>Medium</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
