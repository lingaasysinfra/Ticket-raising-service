import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Plus,
  Ticket,
  Users,
  FileText,
  Settings,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/lingaasys-logo.png";

export default function Sidebar() {
  const { user } = useAuth();

  // Build menu based on role
  const role = user?.role || localStorage.getItem("role") || "USER";

  let menu = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Raise Ticket", path: "/raise-ticket", icon: Plus },
  ];

  // Invoices available to all logged in users
  menu.push({ name: "Invoices", path: "/invoices", icon: FileText });

  // Team and All Tickets only for engineers/managers/superadmin
  if (role === "SUPERADMIN" || role === "MANAGER" || role === "SUPPORT_ENGINEER" || role === "NETWORK_ENGINEER") {
    menu.splice(2, 0, { name: "All Tickets", path: "/tickets", icon: Ticket });
    menu.splice(3, 0, { name: "Team", path: "/team", icon: Users });
  }

  // Settings only for superadmin
  if (role === "SUPERADMIN") {
    menu.push({ name: "Settings", path: "/settings", icon: Settings });
  }

  return (
    <div className="w-64 h-screen bg-[#0f172a] text-white flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex justify-center mb-1">
          <img src={logo} alt="Lingaasys" className="h-10 w-auto object-contain" />
        </div>
        <p className="text-sm text-gray-300 text-center mt-1">IT Service Desk</p>
      </div>

      {/* Menu */}
      <nav className="flex-1 p-4 space-y-2">
        {menu.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive
                    ? "bg-blue-500 text-white"
                    : "text-gray-300 hover:bg-slate-800"
                }`
              }
            >
              <Icon size={18} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* User / Logout */}
      <div className="p-4 border-t border-slate-700">
        <UserRow />
      </div>
    </div>
  );
}

function UserRow() {
  const { logout } = useAuth();

  // Read from localStorage
  const storedName = localStorage.getItem("name") || "User";
  const storedRole = localStorage.getItem("role") || "USER";

  const roleLabel = storedRole.charAt(0).toUpperCase() + storedRole.slice(1);

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
          {storedName.charAt(0).toUpperCase() || "U"}
        </div>

        <div>
          <div className="text-sm font-medium">{storedName.toUpperCase()}</div>
          <div className="text-xs text-gray-400">{roleLabel}</div>
        </div>
      </div>

      <button
        onClick={logout}
        title="Logout"
        className="p-2 rounded hover:bg-slate-800 transition"
      >
        <LogOut size={18} />
      </button>
    </div>
  );
}