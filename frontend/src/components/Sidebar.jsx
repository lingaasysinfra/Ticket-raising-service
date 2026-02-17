import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { logout, user } = useAuth();
  const location = useLocation();

  const menu = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Raise Ticket", path: "/raise-ticket" },
    { name: "All Tickets", path: "/tickets" },
    { name: "Team", path: "/team" },
    { name: "Invoices", path: "/invoices" },
    { name: "Settings", path: "/settings" },
  ];

  return (
    <div className="w-64 bg-gradient-to-b from-[#0f172a] to-[#1e293b] text-white p-6 flex flex-col justify-between">

      {/* Top Section */}
      <div>
        <h1 className="text-xl font-bold mb-10">
          <span className="text-orange-500">L</span>ingaasys
          <p className="text-xs text-gray-400 mt-1">
            IT Service Desk
          </p>
        </h1>

        <nav className="space-y-3">
          {menu.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`block px-4 py-2 rounded-lg transition ${
                location.pathname === item.path
                  ? "bg-orange-600 text-white font-semibold"
                  : "hover:bg-slate-700"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </div>

      {/* Bottom Section */}
      <div className="border-t border-gray-700 pt-4">
        <div className="mb-3">
          <p className="text-sm font-semibold">
            {user?.role || "Super Admin"}
          </p>
          <p className="text-xs text-gray-400">
            {user?.email}
          </p>
        </div>

        <button
          onClick={logout}
          className="text-orange-400 hover:text-orange-500 text-sm"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
