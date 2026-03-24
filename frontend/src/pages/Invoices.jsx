import { useEffect, useState } from "react";
import MainLayout from "../Layout/MainLayout";
import {
  DollarSign, Edit, FileText, TrendingUp,
  IndianRupee, Download, ExternalLink, FileDown,
  RefreshCw, Loader2,
} from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Invoices() {
  const { user } = useAuth();
  const [invoices, setInvoices]           = useState([]);
  const [showAddExtra, setShowAddExtra]   = useState(null);
  const [extraCharge, setExtraCharge]     = useState("");
  const [loading, setLoading]             = useState(true);
  const [regenerating, setRegenerating]   = useState(null); // invoice id being regenerated

  useEffect(() => { fetchInvoices(); }, []);

  const fetchInvoices = async () => {
    try {
      const token = localStorage.getItem("token");
      const res   = await API.get("/invoices", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInvoices(res.data || []);
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExtraCharge = async (invoiceId) => {
    const amt = parseFloat(extraCharge);
    if (!extraCharge || isNaN(amt) || amt <= 0) {
      alert("Please enter a valid amount");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await API.put(
        `/invoices/${invoiceId}`,
        { extraCharge: amt },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setExtraCharge("");
      setShowAddExtra(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update invoice");
    }
  };

  // Regenerate PDF for invoices that don't have one yet
  const handleRegeneratePDF = async (invoiceId) => {
    setRegenerating(invoiceId);
    try {
      const token = localStorage.getItem("token");
      await API.post(
        `/invoices/${invoiceId}/regenerate-pdf`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Refresh list so pdfUrl is updated
      await fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to regenerate PDF");
    } finally {
      setRegenerating(null);
    }
  };

  const canAddExtraCharge = user?.role === "SUPERADMIN" || user?.role === "MANAGER";

  // Build full URL from DB-stored relative path
  // e.g. "invoices/invoice_2_ticket_11.pdf" → "http://localhost:5000/uploads/invoices/invoice_2_ticket_11.pdf"
  const fileUrl = (relativePath) =>
    relativePath ? `${API_BASE}/uploads/${relativePath}` : null;

  // Check if PDF file actually exists by trying to verify the pdfUrl
  const pdfDownloadUrl = (inv) => fileUrl(inv.pdfUrl);

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500 text-sm">Loading invoices...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  const totalAmount = invoices.reduce((s, i) => s + (i.totalCharge || 0), 0);
  const totalBase   = invoices.reduce((s, i) => s + (i.baseCharge  || 0), 0);

  return (
    <MainLayout>
      <div>
        {/* Header */}
        <h1 className="text-2xl font-semibold text-gray-800">Invoices</h1>
        <p className="text-gray-500 mb-6">
          {user?.role === "USER"
            ? "Invoices for your raised tickets"
            : user?.role === "SUPPORT_ENGINEER" || user?.role === "NETWORK_ENGINEER"
            ? "Invoices for tickets you have worked on"
            : "Manage and track all service invoices"}
        </p>

        {/* Summary Cards */}
        {invoices.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <FileText className="text-blue-600 w-5 h-5" />
                </div>
                <p className="text-gray-500 text-sm">Total Invoices</p>
              </div>
              <p className="text-3xl font-bold text-gray-800">{invoices.length}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-indigo-100 p-2 rounded-lg">
                  <IndianRupee className="text-indigo-600 w-5 h-5" />
                </div>
                <p className="text-gray-500 text-sm">Base Charges</p>
              </div>
              <p className="text-3xl font-bold text-blue-600">
                ₹{totalBase.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-green-100 p-2 rounded-lg">
                  <TrendingUp className="text-green-600 w-5 h-5" />
                </div>
                <p className="text-gray-500 text-sm">Total Revenue</p>
              </div>
              <p className="text-3xl font-bold text-green-600">
                ₹{totalAmount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {invoices.length === 0 ? (
          <div className="bg-white rounded-xl border p-12 text-center">
            <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-700 font-medium mb-1">No invoices yet</p>
            <p className="text-gray-400 text-sm">
              Invoices are generated when an engineer marks a ticket as completed.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {invoices.map((inv) => {
              const dlUrl         = pdfDownloadUrl(inv);
              const attachmentUrl = inv.ticket?.attachment ? fileUrl(inv.ticket.attachment) : null;
              const isRegenerating = regenerating === inv.id;

              return (
                <div
                  key={inv.id}
                  className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200"
                  style={{ borderLeftWidth: "4px", borderLeftColor: "#EA580C" }}
                >
                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                      {/* ── Left: ticket info ── */}
                      <div>
                        {/* Badges */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="bg-orange-100 text-orange-700 text-xs font-mono font-bold px-2 py-1 rounded">
                            INV-{String(inv.id).padStart(4, "0")}
                          </span>
                          <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                            TKT-{String(inv.ticket.id).padStart(3, "0")}
                          </span>
                        </div>

                        <p className="text-lg font-semibold text-gray-800 mb-3">
                          {inv.ticket.title}
                        </p>

                        <div className="space-y-1 text-sm">
                          <p>
                            <span className="text-gray-500">Status: </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              inv.ticket.status === "CLOSED"    ? "bg-gray-100 text-gray-600"    :
                              inv.ticket.status === "COMPLETED" ? "bg-green-100 text-green-700"  :
                              inv.ticket.status === "OPEN"      ? "bg-blue-100 text-blue-600"    :
                                                                  "bg-yellow-100 text-yellow-700"
                            }`}>
                              {inv.ticket.status}
                            </span>
                          </p>
                          {inv.ticket.assignedTo && (
                            <p className="text-gray-500">
                              <span className="font-medium text-gray-600">Engineer: </span>
                              {inv.ticket.assignedTo.username}
                            </p>
                          )}
                          {inv.ticket.createdBy && (
                            <p className="text-gray-500">
                              <span className="font-medium text-gray-600">Raised by: </span>
                              {inv.ticket.createdBy.username}
                            </p>
                          )}
                          {inv.ticket.category && (
                            <p className="text-gray-500">
                              <span className="font-medium text-gray-600">Category: </span>
                              {inv.ticket.category}
                            </p>
                          )}
                        </div>

                        {/* ── PDF & Attachment buttons ── */}
                        <div className="flex flex-wrap gap-2 mt-4">

                          {/* DOWNLOAD button — shown to ALL roles */}
                          {dlUrl ? (
                            /* PDF exists in DB → show download button */
                            <a
                              href={dlUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700
                                         text-white text-xs font-semibold px-4 py-2 rounded-lg
                                         transition shadow-sm hover:shadow"
                            >
                              <FileDown size={14} />
                              Download Invoice PDF
                            </a>
                          ) : (
                            /* No pdfUrl in DB → show regenerate button */
                            <button
                              onClick={() => handleRegeneratePDF(inv.id)}
                              disabled={isRegenerating}
                              className="inline-flex items-center gap-2 bg-gray-700 hover:bg-gray-800
                                         text-white text-xs font-semibold px-4 py-2 rounded-lg
                                         transition shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {isRegenerating ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <RefreshCw size={14} />
                              )}
                              {isRegenerating ? "Generating..." : "Generate Invoice PDF"}
                            </button>
                          )}

                          {/* View Attachment */}
                          {attachmentUrl && (
                            <a
                              href={attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 bg-blue-50 hover:bg-blue-100
                                         text-blue-600 text-xs font-semibold px-4 py-2 rounded-lg
                                         transition border border-blue-200"
                            >
                              <ExternalLink size={13} />
                              View Attachment
                            </a>
                          )}
                        </div>
                      </div>

                      {/* ── Right: charges ── */}
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                          Charges Breakdown
                        </p>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Base Service Charge</span>
                            <span className="font-medium text-gray-800">₹{inv.baseCharge}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Extra Work Charge</span>
                            <span className={`font-medium ${inv.extraCharge > 0 ? "text-orange-600" : "text-gray-400"}`}>
                              ₹{inv.extraCharge || 0}
                            </span>
                          </div>
                          <div className="border-t border-gray-200 pt-2 mt-2 flex justify-between items-center">
                            <span className="font-bold text-gray-800">Total Amount</span>
                            <span className="text-xl font-bold text-orange-600">
                              ₹{inv.totalCharge}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── Add Extra Charge (SUPERADMIN/MANAGER only) ── */}
                    {canAddExtraCharge && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        {showAddExtra === inv.id ? (
                          <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
                            <p className="text-sm font-medium text-gray-700 mb-3">
                              Add / Update Extra Work Charge
                            </p>
                            <div className="flex gap-2">
                              <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₹</span>
                                <input
                                  type="number"
                                  placeholder="Enter amount"
                                  value={extraCharge}
                                  onChange={(e) => setExtraCharge(e.target.value)}
                                  className="w-full border border-orange-200 rounded-lg pl-7 pr-3 py-2
                                             text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                                />
                              </div>
                              <button
                                onClick={() => handleAddExtraCharge(inv.id)}
                                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700
                                           text-sm font-medium transition"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => { setShowAddExtra(null); setExtraCharge(""); }}
                                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300
                                           text-sm font-medium transition"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => setShowAddExtra(inv.id)}
                            className="flex items-center gap-2 text-orange-600 hover:text-orange-700
                                       text-sm font-medium transition"
                          >
                            <Edit size={15} />
                            {inv.extraCharge > 0 ? "Edit Extra Charge" : "Add Extra Work Charge"}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Notes */}
                    {inv.description && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold">Notes: </span>
                          {inv.description}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </MainLayout>
  );
}