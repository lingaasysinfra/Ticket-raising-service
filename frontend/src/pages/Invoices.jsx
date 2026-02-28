import { useEffect, useState } from "react";
import MainLayout from "../Layout/MainLayout";
import { DollarSign, Edit } from "lucide-react";
import API from "../services/api";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [showAddExtra, setShowAddExtra] = useState(null);
  const [extraCharge, setExtraCharge] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await API.get("/invoices", { headers: { Authorization: `Bearer ${token}` } });
      setInvoices(res.data || []);
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExtraCharge = async (invoiceId) => {
    if (!extraCharge || isNaN(extraCharge)) {
      alert("Please enter a valid extra charge amount");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await API.put(
        `/invoices/${invoiceId}`,
        { extraCharge: parseFloat(extraCharge) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Extra charge added successfully!");
      setExtraCharge("");
      setShowAddExtra(null);
      fetchInvoices();
    } catch (err) {
      console.error("Failed to update invoice:", err);
      alert(err.response?.data?.message || "Failed to update invoice");
    }
  };

  const userRole = localStorage.getItem("role");
  const canAddExtraCharge = userRole === "SUPERADMIN" || userRole === "MANAGER";

  if (loading) {
    return (
      <MainLayout>
        <div className="text-center py-10">
          <p className="text-gray-500">Loading invoices...</p>
        </div>
      </MainLayout>
    );
  }

  // Calculate totals
  const totalAmount = invoices.reduce((sum, inv) => sum + inv.totalCharge, 0);
  const totalBase = invoices.reduce((sum, inv) => sum + inv.baseCharge, 0);

  return (
    <MainLayout>
      <div>
        {/* Header */}
        <h1 className="text-2xl font-semibold text-gray-800">Invoices</h1>
        <p className="text-gray-500 mb-6">Manage and track service invoices</p>

        {/* Summary Cards */}
        {invoices.length > 0 && (
          <div className="grid grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-500 text-sm">Total Invoices</p>
              <p className="text-3xl font-bold text-gray-800">{invoices.length}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-500 text-sm">Base Charges</p>
              <p className="text-3xl font-bold text-blue-600">₹{totalBase}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-gray-500 text-sm">Total Amount</p>
              <p className="text-3xl font-bold text-green-600">₹{totalAmount}</p>
            </div>
          </div>
        )}

        {/* Invoices */}
        {invoices.length === 0 ? (
          <div className="bg-white rounded-lg p-8 text-center">
            <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No invoices yet. Close a ticket to generate an invoice.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {invoices.map((inv) => (
              <div key={inv.id} className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-600">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Ticket Information</p>
                    <p className="text-lg font-semibold text-gray-800 mt-2">Ticket #{inv.ticket.id}</p>
                    <p className="text-sm text-gray-600">{inv.ticket.title}</p>
                    <p className="text-xs text-gray-500 mt-2">Status: <span className="font-medium">{inv.ticket.status}</span></p>
                    {inv.ticket.assignedTo && (
                      <p className="text-xs text-gray-500 mt-1">Engineer: <span className="font-medium">{inv.ticket.assignedTo.username}</span></p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Charges</p>
                    <div className="mt-3 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Base Charge:</span>
                        <span className="font-medium">₹{inv.baseCharge}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Extra Work Charge:</span>
                        <span className="font-medium text-orange-600">₹{inv.extraCharge}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-2 flex justify-between">
                        <span className="font-semibold text-gray-800">Total Amount:</span>
                        <span className="text-lg font-bold text-blue-600">₹{inv.totalCharge}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add Extra Charge Section - Only for Superadmin/Manager */}
                {canAddExtraCharge && (
                  <>
                    {showAddExtra === inv.id ? (
                      <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                        <p className="text-sm font-medium text-gray-700">Add Extra Work Charge (for additional services performed)</p>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder="Enter amount in ₹"
                            value={extraCharge}
                            onChange={(e) => setExtraCharge(e.target.value)}
                            className="flex-1 border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <button
                            onClick={() => handleAddExtraCharge(inv.id)}
                            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-sm font-medium"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => {
                              setShowAddExtra(null);
                              setExtraCharge("");
                            }}
                            className="bg-gray-300 text-gray-800 px-4 py-2 rounded hover:bg-gray-400 text-sm font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowAddExtra(inv.id)}
                        className="mt-4 flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
                      >
                        <Edit size={16} />
                        {inv.extraCharge > 0 ? "Edit Extra Charge" : "Add Extra Work Charge"}
                      </button>
                    )}
                  </>
                )}

                {inv.description && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-600"><span className="font-medium">Notes:</span> {inv.description}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
