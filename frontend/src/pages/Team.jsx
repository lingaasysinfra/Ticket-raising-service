import { useEffect, useState } from "react";
import MainLayout from "../Layout/MainLayout";
import { User } from "lucide-react";
import API from "../services/api";

export default function Team() {
  const [team, setTeam] = useState([]);

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await API.get("/users", { headers: { Authorization: `Bearer ${token}` } });
        const filtered = res.data.filter((u) => u.role === "SUPPORT_ENGINEER" || u.role === "NETWORK_ENGINEER");
        const mapped = filtered.map((u) => ({ id: u.id, name: u.username, role: u.role === "SUPPORT_ENGINEER" ? "Support Engineer" : "Network Engineer", email: u.email }));
        setTeam(mapped);
      } catch (err) {
        console.error("Failed to fetch team:", err);
      }
    };

    fetchTeam();
  }, []);

  return (
    <MainLayout>
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">Hardware Team</h1>
        <p className="text-gray-500 mb-6">Team members and their workload</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {team.map((m) => (
            <div key={m.id} className="bg-white rounded-xl border p-6 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                    <User className="text-blue-600" size={18} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">{m.name}</h3>
                    <p className="text-sm text-gray-500">{m.role}</p>
                  </div>
                </div>
              </div>

              <div className="text-sm text-gray-600 space-y-2">
                <div className="flex justify-between">
                  <span>Active tickets</span>
                  <span className="font-medium text-gray-800">0</span>
                </div>

                <div className="flex justify-between">
                  <span>Completed</span>
                  <span className="font-medium text-gray-800">0</span>
                </div>

                <div className="flex justify-between">
                  <span>Contact</span>
                  <span className="font-medium text-gray-800">{m.email}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
