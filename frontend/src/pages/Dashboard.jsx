import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <Layout>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {(user.role === "SUPERADMIN" || user.role === "MANAGER") && (
        <div className="grid grid-cols-4 gap-4">
          <StatCard title="Open Tickets" value="1" />
          <StatCard title="In Progress" value="0" />
          <StatCard title="Closed Tickets" value="0" />
          <StatCard title="Urgent" value="0" />
        </div>
      )}
    </Layout>
  );
}
