import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen bg-gray-100">

      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white p-5">
        <h1 className="text-xl font-bold mb-8">
          Lingaasys
          <p className="text-sm text-gray-400">IT Service Desk</p>
        </h1>

        <nav className="space-y-3">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/raise-ticket">Raise Ticket</Link>
          <Link to="/tickets">All Tickets</Link>
        </nav>

        <button
          onClick={logout}
          className="mt-10 text-red-400"
        >
          Logout
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-6">{children}</div>
    </div>
  );
}
