import Layout from "../components/Layout";
import StatCard from "../components/StatCard";

import {
  Ticket,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";

export default function Dashboard() {
  return (
    <Layout title="Dashboard">

      {/* ===== Stats ===== */}
      <div className="grid grid-cols-4 gap-6 mb-8">

        <StatCard
          title="Open Tickets"
          value="1"
          icon={Ticket}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
        />

        <StatCard
          title="In Progress"
          value="0"
          icon={Clock}
          iconBg="bg-indigo-100"
          iconColor="text-indigo-600"
        />

        <StatCard
          title="Closed Tickets"
          value="0"
          icon={CheckCircle}
          iconBg="bg-green-100"
          iconColor="text-green-600"
        />

        <StatCard
          title="Urgent"
          value="0"
          icon={AlertTriangle}
          iconBg="bg-red-100"
          iconColor="text-red-600"
        />

      </div>

      {/* ===== Recent Tickets ===== */}
      <div className="bg-white rounded-xl border p-6 mb-8 shadow-sm">

        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold">
            All Recent Tickets
          </h3>

          <button className="text-blue-600 text-sm font-medium hover:underline">
            View all →
          </button>
        </div>

        <div className="flex justify-between items-center">

          <div className="flex gap-6 items-center">
            <p className="text-xs text-gray-400">TKT-001</p>

            <div>
              <p className="font-medium">Blue Screen error</p>
              <p className="text-sm text-gray-500">
                Super Admin · Finance
              </p>
            </div>
          </div>

          <span className="px-4 py-1 bg-blue-100 text-blue-600 text-sm rounded-full">
            • Open
          </span>
        </div>

      </div>

      {/* ===== Bottom Section ===== */}
      <div className="grid grid-cols-2 gap-6">

        {/* Service Summary */}
        <div className="bg-white rounded-xl border p-6 shadow-sm">

          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="text-green-600 w-5 h-5" />
            <h3 className="font-semibold">Service Summary</h3>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Total services</span>
              <span>1</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Revenue generated</span>
              <span>₹0</span>
            </div>
          </div>

        </div>

        {/* Default Charges */}
        <div className="bg-white rounded-xl border p-6 shadow-sm">

          <h3 className="font-semibold mb-4">
            Default Charges
          </h3>

          <div className="space-y-3 text-sm">

            <div className="flex justify-between">
              <span className="text-gray-500">Base service charge</span>
              <span>₹100</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Hardware replacement</span>
              <span>₹250+</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Emergency support</span>
              <span>₹500</span>
            </div>

          </div>
        </div>

      </div>

    </Layout>
  );
}
