import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Clock, Play, Pause, CheckCircle,
  User, Tag, Building2, Calendar, AlertTriangle,
  FileText, IndianRupee, Zap, X, Mail, PenLine,
  Trash2, StopCircle,
} from "lucide-react";
import MainLayout from "../Layout/MainLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

/* ══════════════════════════════════════════════════════
   MARK COMPLETE MODAL (engineer enters service charge)
══════════════════════════════════════════════════════ */
function MarkCompleteModal({ isOpen, onClose, onConfirm, ticketTitle }) {
  const [amount, setAmount]   = useState("");
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const QUICK = [100, 200, 300, 500, 800, 1000];
  const validate = (v) => {
    const n = Number(v);
    if (!v) return "Please enter a service charge.";
    if (isNaN(n) || n <= 0) return "Amount must be > ₹0.";
    if (n % 100 !== 0) return "Amount must be a multiple of ₹100.";
    return "";
  };

  const handleConfirm = async () => {
    const err = validate(amount);
    if (err) { setError(err); return; }
    setLoading(true);
    try { await onConfirm(Number(amount)); }
    catch (e) { setError(e?.response?.data?.message || e?.message || "Failed."); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="relative px-6 py-5"
             style={{ background: "linear-gradient(135deg,#ea580c,#c2410c)" }}>
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-xl"><CheckCircle className="text-white w-5 h-5" /></div>
            <div>
              <h2 className="text-white font-bold text-lg">Mark as Completed</h2>
              <p className="text-orange-100 text-xs mt-0.5">Enter service charge to generate invoice</p>
            </div>
          </div>
          <button onClick={onClose} disabled={loading}
                  className="absolute top-4 right-4 text-white/70 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="bg-gray-50 border rounded-xl px-4 py-3">
            <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide">Ticket</p>
            <p className="text-sm font-semibold text-gray-800 truncate">{ticketTitle}</p>
          </div>
          <div className="flex gap-2 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <Zap className="text-orange-500 w-4 h-4 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-orange-700">Invoice auto-generated. Amount must be a <strong>multiple of ₹100</strong>.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => { setAmount(String(q)); setError(""); }}
                      className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition ${
                        Number(amount) === q ? "bg-orange-600 border-orange-600 text-white" : "bg-white border-gray-200 text-gray-700 hover:border-orange-400"}`}>
                ₹{q}
              </button>
            ))}
          </div>
          <div>
            <div className="relative">
              <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="number" min="100" step="100" placeholder="Custom amount"
                     value={amount} onChange={(e) => { setAmount(e.target.value); setError(validate(e.target.value)); }}
                     className={`w-full border-2 rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none ${error ? "border-red-400 bg-red-50" : amount && !error ? "border-green-400 bg-green-50" : "border-gray-200"}`} />
            </div>
            {error && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertTriangle size={12} />{error}</p>}
            {amount && !error && <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><CheckCircle size={12} />₹{Number(amount).toLocaleString("en-IN")} — looks good!</p>}
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} disabled={loading}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:bg-gray-200">Cancel</button>
            <button onClick={handleConfirm} disabled={loading || !!error || !amount}
                    className="flex-1 py-3 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 disabled:opacity-50"
                    style={{ background: loading || !!error || !amount ? "#fdba74" : "linear-gradient(135deg,#ea580c,#c2410c)" }}>
              {loading ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>Completing...</>
                       : <><CheckCircle size={15} />Confirm &amp; Generate Invoice</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SIGNATURE PAD MODAL (shown to user when sign=1 in URL)
══════════════════════════════════════════════════════ */
function SignaturePadModal({ isOpen, onClose, onSubmit, ticketTitle }) {
  const canvasRef     = useRef(null);
  const isDrawing     = useRef(false);
  const [isEmpty, setIsEmpty]   = useState(true);
  const [loading, setLoading]   = useState(false);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const { x, y } = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawing.current = true;
  };

  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1a1a1a";
    const { x, y } = getPos(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
    setIsEmpty(false);
  };

  const stopDraw = (e) => { e?.preventDefault(); isDrawing.current = false; };

  const clearPad = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
  };

  const handleSubmit = async () => {
    if (isEmpty) return;
    setLoading(true);
    try {
      const dataUrl = canvasRef.current.toDataURL("image/png");
      await onSubmit(dataUrl);
    } catch (e) {
      alert(e?.response?.data?.message || "Failed to submit signature");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(3px)" }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header */}
        <div className="px-6 py-5 flex items-center justify-between"
             style={{ background: "linear-gradient(135deg,#ea580c,#c2410c)" }}>
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-xl"><PenLine className="text-white w-5 h-5" /></div>
            <div>
              <h2 className="text-white font-bold text-lg">Client Confirmation</h2>
              <p className="text-orange-100 text-xs mt-0.5">Sign to confirm service completion</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4">
          {/* Ticket info */}
          <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <p className="text-xs text-gray-500 mb-1">Ticket</p>
            <p className="text-sm font-semibold text-gray-800">{ticketTitle}</p>
          </div>

          {/* Signature area */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-gray-700">Your Signature</p>
              <button onClick={clearPad}
                      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-600 transition">
                <Trash2 size={13} /> Clear Pad
              </button>
            </div>

            <div className="border-2 border-dashed border-orange-300 rounded-xl overflow-hidden bg-gray-50"
                 style={{ touchAction: "none" }}>
              <canvas
                ref={canvasRef}
                width={520}
                height={220}
                className="w-full cursor-crosshair"
                onMouseDown={startDraw}
                onMouseMove={draw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
                onTouchStart={startDraw}
                onTouchMove={draw}
                onTouchEnd={stopDraw}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1.5 text-center">
              Use your cursor or touch to sign here
            </p>
          </div>

          {/* Consent text */}
          <div className="flex gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
            <CheckCircle className="text-blue-500 w-4 h-4 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              By signing above, you confirm that the service has been completed to your satisfaction and authorise invoice generation.
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button onClick={onClose}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:bg-gray-200 transition">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={isEmpty || loading}
                    className="flex-1 py-3 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition disabled:opacity-50"
                    style={{ background: isEmpty || loading ? "#fdba74" : "linear-gradient(135deg,#ea580c,#c2410c)" }}>
              {loading
                ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>Submitting...</>
                : <><PenLine size={15} />Submit Signature</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   TICKET DETAIL PAGE
══════════════════════════════════════════════════════ */
export default function TicketDetail() {
  const { id }           = useParams();
  const navigate         = useNavigate();
  const [searchParams]   = useSearchParams();
  const { user }         = useAuth();

  const [ticket, setTicket]                       = useState(null);
  const [loading, setLoading]                     = useState(true);
  const [timerLoading, setTimerLoading]           = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showSignModal, setShowSignModal]         = useState(false);
  const [signSending, setSignSending]             = useState(false);
  const [elapsed, setElapsed]                     = useState(0);
  const [signSuccess, setSignSuccess]             = useState(false);

  // Auto-open signature pad if URL has ?sign=1
  useEffect(() => {
    if (searchParams.get("sign") === "1" && ticket && !ticket.signed) {
      setShowSignModal(true);
    }
  }, [searchParams, ticket]);

  const fetchTicket = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await api.get(`/tickets/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setTicket(res.data);
    } catch (err) {
      console.error("Error fetching ticket:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchTicket(); }, [fetchTicket]);

  // Live elapsed timer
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

  const handleStart = async () => {
    setTimerLoading(true);
    try {
      await api.post(`/tickets/${id}/start`, {}, { headers: { Authorization: `Bearer ${getToken()}` } });
      await fetchTicket();
    } catch (err) { console.error(err); }
    finally { setTimerLoading(false); }
  };

  const handlePause = async () => {
    setTimerLoading(true);
    try {
      await api.post(`/tickets/${id}/pause`, {}, { headers: { Authorization: `Bearer ${getToken()}` } });
      await fetchTicket();
    } catch (err) { console.error(err); }
    finally { setTimerLoading(false); }
  };

  // Engineer sends signature request to user
  const handleSendSignatureRequest = async () => {
    setSignSending(true);
    try {
      await api.post(`/tickets/${id}/request-signature`, {}, { headers: { Authorization: `Bearer ${getToken()}` } });
      await fetchTicket();
      alert("Signature request sent to the user successfully!");
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to send signature request");
    } finally { setSignSending(false); }
  };

  // User submits signature
  const handleSignatureSubmit = async (signatureData) => {
    await api.post(`/tickets/${id}/submit-signature`, { signatureData }, { headers: { Authorization: `Bearer ${getToken()}` } });
    setShowSignModal(false);
    setSignSuccess(true);
    await fetchTicket();
  };

  // Engineer marks complete + generates invoice
  const handleCompleteConfirm = async (serviceCharge) => {
    await api.post(`/tickets/${id}/stop`, { serviceCharge }, { headers: { Authorization: `Bearer ${getToken()}` } });
    setShowCompleteModal(false);
    await fetchTicket();
  };

  // Derived state
  const isEngineer   = user?.role === "SUPPORT_ENGINEER" || user?.role === "NETWORK_ENGINEER";
  const isUser       = user?.role === "USER";
  const isAssigned   = ticket?.assignedToId === user?.id;
  const isCreator    = ticket?.createdById === user?.id;
  const canTimer     = isEngineer && isAssigned;
  const isRunning    = !!ticket?.timerStart;
  const isDone       = ticket?.status === "COMPLETED" || ticket?.status === "CLOSED";
  const hasSigned    = ticket?.signed;
  const sigRequested = ticket?.signatureRequested;

  // Format elapsed time
  const fmtMinutes = (mins) => {
    if (!mins || mins <= 0) return "0m 0s";
    const totalSec = Math.floor(mins * 60);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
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

  if (loading) return (
    <MainLayout>
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading ticket…</p>
        </div>
      </div>
    </MainLayout>
  );

  if (!ticket) return (
    <MainLayout>
      <div className="text-center py-20">
        <p className="text-gray-500">Ticket not found.</p>
        <button onClick={() => navigate("/tickets")} className="mt-4 text-blue-600 hover:underline text-sm">← Back</button>
      </div>
    </MainLayout>
  );

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto">

        {/* Back */}
        <button
          onClick={() => isUser ? navigate("/dashboard") : navigate("/tickets")}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 text-sm font-medium transition"
        >
          <ArrowLeft size={16} />
          {isUser ? "Back to Dashboard" : "Back to Tickets"}
        </button>

        {/* ── Top card ── */}
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden mb-6">
          <div className="h-1.5 bg-gradient-to-r from-orange-500 to-orange-400" />
          <div className="p-6">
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
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusStyle(ticket.status)}`}>
                {ticket.status.replace("_", " ")}
              </span>
            </div>
          </div>
        )}

        {/* ── USER: signature request banner + signature pad trigger ── */}
        {isUser && isCreator && sigRequested && !hasSigned && !isDone && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-orange-100 p-3 rounded-xl flex-shrink-0">
                <PenLine className="text-orange-600 w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-orange-800 text-lg">Your Signature Required</p>
                <p className="text-sm text-orange-700 mt-1">
                  Your ticket has been resolved. Please sign below to confirm the service and generate your invoice.
                </p>
                <button
                  onClick={() => setShowSignModal(true)}
                  className="mt-3 inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700
                             text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm"
                >
                  <PenLine size={15} /> Open Signature Pad
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── USER: signature already submitted ── */}
        {isUser && isCreator && hasSigned && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-6 flex items-center gap-4">
            <div className="bg-green-100 p-3 rounded-xl">
              <CheckCircle className="text-green-600 w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-green-800">Signature Submitted</p>
              <p className="text-sm text-green-700">
                Your signature was recorded on {ticket.signedAt ? new Date(ticket.signedAt).toLocaleString("en-IN") : "—"}.
                The engineer will generate your invoice shortly.
              </p>
            </div>
          </div>
        )}

        {/* ── ENGINEER: Timer Panel ── */}
        {canTimer && !isDone && (
          <div className="bg-white rounded-2xl shadow-sm border overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-500" />
              <h2 className="font-semibold text-gray-800">Timer</h2>
            </div>
            <div className="p-6">
              <div className="text-center mb-6">
                <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold mb-3 ${
                  isRunning ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                  <span className={`w-2 h-2 rounded-full ${isRunning ? "bg-green-500 animate-pulse" : "bg-gray-400"}`} />
                  {isRunning ? "Timer Running" : "Timer Paused"}
                </div>
                <p className="text-4xl font-bold text-gray-900 font-mono tabular-nums">
                  {fmtMinutes(isRunning ? elapsed : (ticket.accumulatedTime || 0))}
                </p>
                <p className="text-xs text-gray-400 mt-1">elapsed time</p>
              </div>

              {/* Timer buttons */}
              <div className="flex gap-3 justify-center flex-wrap">
                {!isRunning ? (
                  <button onClick={handleStart} disabled={timerLoading}
                          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50">
                    {timerLoading ? <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg> : <Play size={16} />}
                    {ticket.accumulatedTime > 0 ? "Resume Timer" : "Start Timer"}
                  </button>
                ) : (
                  <button onClick={handlePause} disabled={timerLoading}
                          className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50">
                    {timerLoading ? <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg> : <Pause size={16} />}
                    Pause Timer
                  </button>
                )}

                {/* Signature flow buttons */}
                {!hasSigned ? (
                  /* Step 1: Send signature request to user */
                  <button
                    onClick={handleSendSignatureRequest}
                    disabled={signSending || sigRequested}
                    className="flex items-center gap-2 text-white px-6 py-3 rounded-xl font-semibold text-sm transition disabled:opacity-60"
                    style={{ background: sigRequested ? "#9CA3AF" : "linear-gradient(135deg,#1D4ED8,#1E40AF)" }}
                  >
                    {signSending
                      ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>Sending...</>
                      : sigRequested
                      ? <><CheckCircle size={16} />Signature Requested</>
                      : <><Mail size={16} />Send Signature Mail</>}
                  </button>
                ) : (
                  /* Step 2: Signature received — show Mark as Completed */
                  <button
                    onClick={() => setShowCompleteModal(true)}
                    disabled={timerLoading}
                    className="flex items-center gap-2 text-white px-6 py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg,#ea580c,#c2410c)" }}
                  >
                    <StopCircle size={16} /> Mark as Completed &amp; Generate Invoice
                  </button>
                )}
              </div>

              {/* Signature status hint */}
              {!hasSigned && sigRequested && (
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs font-medium px-4 py-2 rounded-full border border-blue-200">
                    <Clock size={12} className="animate-pulse" />
                    Waiting for user signature…
                  </span>
                </div>
              )}
              {hasSigned && (
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center gap-2 bg-green-50 text-green-700 text-xs font-medium px-4 py-2 rounded-full border border-green-200">
                    <CheckCircle size={12} />
                    User signed on {ticket.signedAt ? new Date(ticket.signedAt).toLocaleString("en-IN") : "—"}
                  </span>
                </div>
              )}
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
                {ticket.serviceCharge > 0 && <> · Invoice: <strong>₹{ticket.serviceCharge}</strong></>}
              </p>
            </div>
          </div>
        )}

      </div>

      {/* ── Modals ── */}
      <MarkCompleteModal
        isOpen={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        onConfirm={handleCompleteConfirm}
        ticketTitle={ticket?.title}
      />

      <SignaturePadModal
        isOpen={showSignModal}
        onClose={() => setShowSignModal(false)}
        onSubmit={handleSignatureSubmit}
        ticketTitle={ticket?.title}
      />
    </MainLayout>
  );
}