// src/components/Layout.jsx
import { Link, useLocation } from "react-router-dom";
import logo from "../assets/lingaasys-logo.png";

export default function Layout({ children }) {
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
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col">
        <div className="p-6 border-b border-slate-700">
          <div className="flex justify-center mb-1">
            <img src={logo} alt="Lingaasys" className="h-10 w-auto object-contain" />
          </div>
          <p className="text-sm text-gray-400">IT Service Desk</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menu.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`block px-4 py-3 rounded-lg transition ${
                location.pathname === item.path
                  ? "bg-blue-600"
                  : "hover:bg-slate-700"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Page Content */}
      <main className="flex-1 p-10 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}