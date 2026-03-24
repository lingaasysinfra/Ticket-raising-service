import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Clock, Play, Pause, StopCircle,
  CheckCircle, User, Tag, Building2, Calendar,
  AlertTriangle, FileText, IndianRupee, Zap, X,
} from "lucide-react";
import MainLayout from "../Layout/MainLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

/* ═══════════════════════════════════════════════
   MARK COMPLETE MODAL  (embedded — no import needed)
═══════════════════════════════════════════════ */
function MarkCompleteModal({ isOpen, onClose, onConfirm, ticketTitle }) {
  const [amount, setAmount]   = useState("");
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const QUICK = [100, 200, 300, 500, 800, 1000];

  const validate = (val) => {
    const n = Number(val);
    if (!val || val === "")  return "Please enter a service charge.";
    if (isNaN(n) || n <= 0) return "Amount must be greater than ₹0.";
    if (n % 100 !== 0)      return "Amount must be a multiple of ₹100 (e.g. 100, 200, 300…)";
    return "";
  };

  const handleInput = (val) => {
    setAmount(val);
    if (val) setError(validate(val));
    else setError("");
  };

  const handleQuick = (val) => {
    setAmount(String(val));
    setError("");
  };

  const handleConfirm = async () => {
    const err = validate(amount);
    if (err) { setError(err); return; }
    setLoading(true);
    try {
      await onConfirm(Number(amount));
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    setAmount("");
    setError("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div
          className="relative px-6 py-5"
          style={{ background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)" }}
        >
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-xl">
              <CheckCircle className="text-white w-5 h-5" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg leading-tight">Mark as Completed</h2>
              <p className="text-orange-100 text-xs mt-0.5">Enter service charge to generate invoice</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={loading}
            className="absolute top-4 right-4 text-white/70 hover:text-white transition disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* Ticket reference */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-400 mb-1 font-medium uppercase tracking-wide">Ticket</p>
            <p className="text-sm font-semibold text-gray-800 truncate">{ticketTitle || "—"}</p>
          </div>

          {/* Info banner */}
          <div className="flex gap-2.5 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <Zap className="text-orange-500 w-4 h-4 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-orange-700 leading-relaxed">
              An invoice will be <strong>auto-generated</strong> and emailed to the customer.
              Amount must be a <strong>multiple of ₹100</strong>.
            </p>
          </div>

          {/* Quick-select buttons */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Quick select</p>
            <div className="grid grid-cols-3 gap-2">
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuick(q)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all duration-150
                    disabled:opacity-50 disabled:cursor-not-allowed
                    ${Number(amount) === q
                      ? "bg-orange-600 border-orange-600 text-white shadow-md"
                      : "bg-white border-gray-200 text-gray-700 hover:border-orange-400 hover:text-orange-600"
                    }`}
                >
                  ₹{q}
                </button>
              ))}
            </div>
          </div>

          {/* Custom amount input */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Or enter custom amount</p>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                <IndianRupee className="w-4 h-4 text-gray-400" />
              </div>
              <input
                type="number"
                min="100"
                step="100"
                placeholder="e.g. 400"
                value={amount}
                onChange={(e) => handleInput(e.target.value)}
                disabled={loading}
                className={`w-full border-2 rounded-xl pl-9 pr-4 py-3 text-sm font-medium
                  focus:outline-none transition-all duration-150
                  disabled:opacity-50 disabled:cursor-not-allowed
                  ${error
                    ? "border-red-400 bg-red-50 focus:border-red-500"
                    : amount && !error
                    ? "border-green-400 bg-green-50 focus:border-green-500"
                    : "border-gray-200 bg-gray-50 focus:border-orange-400 focus:bg-white"
                  }`}
              />
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-1.5 mt-2">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                <p className="text-xs text-red-600 font-medium">{error}</p>
              </div>
            )}

            {/* Valid indicator */}
            {amount && !error && (
              <div className="flex items-center gap-1.5 mt-2">
                <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                <p className="text-xs text-green-600 font-medium">
                  ₹{Number(amount).toLocaleString("en-IN")} — looks good!
                </p>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm
                         hover:bg-gray-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={loading || !!error || !amount}
              className="flex-1 py-3 rounded-xl font-semibold text-sm text-white
                         transition-all duration-150 flex items-center justify-center gap-2
                         disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background:
                  loading || !!error || !amount
                    ? "#fdba74"
                    : "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
              }}
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Completing...
                </>
              ) : (
                <>
                  <CheckCircle size={15} />
                  Confirm &amp; Generate Invoice
                </>
              )}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TICKET DETAIL PAGE
═══════════════════════════════════════════════ */
export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket]                     = useState(null);
  const [loading, setLoading]                   = useState(true);
  const [timerLoading, setTimerLoading]         = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [elapsed, setElapsed]                   = useState(0);

  // ── Fetch ticket ──
  const fetchTicket = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await api.get(`/tickets/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTicket(res.data);
    } catch (err) {
      console.error("Error fetching ticket:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTicket(); }, [id]);

  // ── Live elapsed timer ──
  useEffect(() => {
    if (!ticket?.timerStart) { setElapsed(0); return; }
    const tick = () => {
      const base = ticket.accumulatedTime || 0;
      const live = (Date.now() - new Date(ticket.timerStart).getTime()) / 60000;
      setElapsed(base + live);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [ticket?.timerStart, ticket?.accumulatedTime]);

  const getToken = () => localStorage.getItem("token");

  // ── Timer: Start ──
  const handleStart = async () => {
    setTimerLoading(true);
    try {
      await api.post(`/tickets/${id}/start`, {}, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      await fetchTicket();
    } catch (err) {
      console.error("Start timer error:", err);
    } finally {
      setTimerLoading(false);
    }
  };

  // ── Timer: Pause ──
  const handlePause = async () => {
    setTimerLoading(true);
    try {
      await api.post(`/tickets/${id}/pause`, {}, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      await fetchTicket();
    } catch (err) {
      console.error("Pause timer error:", err);
    } finally {
      setTimerLoading(false);
    }
  };

  // ── Stop button → opens modal (does NOT call API directly) ──
  const handleStopClick = () => setShowCompleteModal(true);

  // ── Modal confirmed → call API with serviceCharge ──
  const handleCompleteConfirm = async (serviceCharge) => {
    await api.post(
      `/tickets/${id}/stop`,
      { serviceCharge },
      { headers: { Authorization: `Bearer ${getToken()}` } }
    );
    setShowCompleteModal(false);
    await fetchTicket();
  };

  // ── Derived state ──
  const isEngineer = user?.role === "SUPPORT_ENGINEER" || user?.role === "NETWORK_ENGINEER";
  const isAssigned = ticket?.assignedToId === user?.id;
  const canTimer   = isEngineer && isAssigned;
  const isRunning  = !!ticket?.timerStart;
  const isDone     = ticket?.status === "COMPLETED" || ticket?.status === "CLOSED";

  // ── Helpers ──
  const fmtMinutes = (mins) => {
    if (!mins || mins <= 0) return "0m 0s";
    const totalSeconds = Math.floor(mins * 60);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    // Show hours only when >= 60 minutes elapsed  ✅ CHANGED
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  };

  const priorityStyle = (p) => {
    switch (p?.toUpperCase()) {
      case "HIGH":     return "bg-red-100 text-red-700 border-red-200";
      case "CRITICAL": return "bg-red-200 text-red-800 border-red-300";
      case "MEDIUM":   return "bg-yellow-100 text-yellow-700 border-yellow-200";
      default:         return "bg-green-100 text-green-700 border-green-200";
    }
  };

  const statusStyle = (s) => {
    switch (s) {
      case "OPEN":        return "bg-blue-100 text-blue-700";
      case "IN_PROGRESS": return "bg-yellow-100 text-yellow-700";
      case "COMPLETED":   return "bg-green-100 text-green-700";
      case "CLOSED":      return "bg-gray-100 text-gray-600";
      default:            return "bg-gray-100 text-gray-600";
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500 text-sm">Loading ticket…</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // ── Not found ──
  if (!ticket) {
    return (
      <MainLayout>
        <div className="text-center py-20">
          <p className="text-gray-500">Ticket not found.</p>
          <button onClick={() => navigate("/tickets")}
            className="mt-4 text-blue-600 hover:underline text-sm">
            ← Back to Tickets
          </button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate("/tickets")}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 text-sm font-medium transition"
        >
          <ArrowLeft size={16} /> Back to Tickets
        </button>

        {/* ── Top card ── */}
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden mb-6">
          <div className="h-1.5 bg-gradient-to-r from-orange-500 to-orange-400" />
          <div className="p-6">

            {/* Title row */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                    TKT-{String(ticket.id).padStart(3, "0")}
                  </span>
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${statusStyle(ticket.status)}`}>
                    {ticket.status}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-gray-900">{ticket.title}</h1>
              </div>
              <span className={`text-xs font-bold px-3 py-1.5 rounded-lg border flex-shrink-0 ${priorityStyle(ticket.priority)}`}>
                {ticket.priority?.toUpperCase() === "HIGH" && <AlertTriangle className="inline w-3 h-3 mr-1" />}
                {ticket.priority}
              </span>
            </div>

            {/* Meta grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
              {[
                { icon: Tag,       label: "Category",   value: ticket.category },
                { icon: Building2, label: "Department", value: ticket.department || "—" },
                { icon: User,      label: "Raised By",  value: ticket.createdBy?.username || "—" },
                { icon: Calendar,  label: "Created",    value: new Date(ticket.createdAt).toLocaleDateString("en-IN") },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Icon className="w-3.5 h-3.5 text-gray-400" />
                    <p className="text-xs text-gray-400 font-medium">{label}</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-800">{value}</p>
                </div>
              ))}
            </div>

            {/* Description */}
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-gray-400" />
                <p className="text-sm font-semibold text-gray-700">Description</p>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">{ticket.description}</p>
            </div>
          </div>
        </div>

        {/* ── Assigned Engineer ── */}
        {ticket.assignedTo && (
          <div className="bg-white rounded-2xl shadow-sm border p-5 mb-6 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
              <span className="text-orange-700 font-bold text-sm">
                {ticket.assignedTo.username?.[0]?.toUpperCase()}
              </span>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Assigned Engineer</p>
              <p className="text-sm font-semibold text-gray-800">{ticket.assignedTo.username}</p>
              <p className="text-xs text-gray-500">{ticket.assignedTo.email}</p>
            </div>
            <div className="ml-auto">
              <span className="bg-orange-100 text-orange-700 text-xs font-semibold px-3 py-1 rounded-full">
                In Progress
              </span>
            </div>
          </div>
        )}

        {/* ── Timer Panel ── */}
        {canTimer && !isDone && (
          <div className="bg-white rounded-2xl shadow-sm border overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-500" />
              <h2 className="font-semibold text-gray-800">Timer</h2>
            </div>
            <div className="p-6">

              {/* Elapsed display */}
              <div className="text-center mb-6">
                <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold mb-3 ${
                  isRunning ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isRunning ? "bg-green-500 animate-pulse" : "bg-gray-400"}`} />
                  {isRunning ? "Timer Running" : "Timer Paused"}
                </div>
                <p className="text-4xl font-bold text-gray-900 font-mono tabular-nums">
                  {fmtMinutes(isRunning ? elapsed : (ticket.accumulatedTime || 0))}
                </p>
                <p className="text-xs text-gray-400 mt-1">elapsed time</p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 justify-center flex-wrap">
                {!isRunning ? (
                  <button
                    onClick={handleStart}
                    disabled={timerLoading}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white
                               px-6 py-3 rounded-xl font-semibold text-sm transition
                               disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {timerLoading
                      ? <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
                        </svg>
                      : <Play size={16} />}
                    {ticket.accumulatedTime > 0 ? "Resume Timer" : "Start Timer"}
                  </button>
                ) : (
                  <button
                    onClick={handlePause}
                    disabled={timerLoading}
                    className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white
                               px-6 py-3 rounded-xl font-semibold text-sm transition
                               disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {timerLoading
                      ? <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
                        </svg>
                      : <Pause size={16} />}
                    Pause Timer
                  </button>
                )}

                {/* Mark as Completed → opens modal */}
                <button
                  onClick={handleStopClick}
                  disabled={timerLoading}
                  className="flex items-center gap-2 text-white px-6 py-3 rounded-xl font-semibold text-sm transition
                             disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: "linear-gradient(135deg, #ea580c, #c2410c)" }}
                >
                  <StopCircle size={16} />
                  Mark as Completed
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Completed banner ── */}
        {isDone && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-6 flex items-center gap-4">
            <div className="bg-green-100 p-3 rounded-xl">
              <CheckCircle className="text-green-600 w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-green-800">Ticket {ticket.status}</p>
              <p className="text-sm text-green-700">
                Total time: <strong>{fmtMinutes(ticket.accumulatedTime || 0)}</strong>
                {ticket.serviceCharge
                  ? <> · Invoice amount: <strong>₹{ticket.serviceCharge}</strong></>
                  : null}
              </p>
            </div>
          </div>
        )}

      </div>

      {/* ── Mark Complete Modal (rendered outside scroll container) ── */}
      <MarkCompleteModal
        isOpen={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        onConfirm={handleCompleteConfirm}
        ticketTitle={ticket?.title}
      />

    </MainLayout>
  );
}