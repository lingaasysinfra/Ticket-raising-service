import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Shield, Lock, Eye, EyeOff, CheckCircle, AlertCircle, Loader2, ArrowLeft, RefreshCw } from "lucide-react";
import api from "../services/api";
import logo from "../assets/lingaasys-logo.png";
const validatePassword = (pw) => {
  if (!pw || pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[0-9]/.test(pw))       return "Password must contain at least one number.";
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(pw))
    return "Password must contain at least one special character.";
  return null;
};

/* ── Step indicator ── */
function StepIndicator({ step }) {
  const steps = ["Email", "OTP", "New Password"];
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((label, i) => {
        const idx = i + 1;
        const done    = step > idx;
        const current = step === idx;
        return (
          <div key={label} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all
              ${done    ? "bg-green-500 text-white" :
                current ? "bg-orange-500 text-white ring-4 ring-orange-500/30" :
                          "bg-slate-700 text-slate-400"}`}>
              {done ? <CheckCircle size={14} /> : idx}
            </div>
            <span className={`text-xs font-medium ${current ? "text-orange-400" : done ? "text-green-400" : "text-slate-500"}`}>
              {label}
            </span>
            {i < steps.length - 1 && (
              <div className={`w-8 h-px ${done ? "bg-green-500" : "bg-slate-700"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep]           = useState(1); // 1=email, 2=otp, 3=new password
  const [email, setEmail]         = useState("");
  const [otp, setOtp]             = useState(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [newPw, setNewPw]         = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw]       = useState(false);
  const [showCPw, setShowCPw]     = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [success, setSuccess]     = useState("");
  const [resending, setResending] = useState(false);

  // OTP box refs for auto-focus
  const otpRefs = Array.from({ length: 6 }, () => null);

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const updated = [...otp];
    updated[index] = value;
    setOtp(updated);
    setError("");
    if (value && index < 5) otpRefs[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1]?.focus();
    }
  };

  /* Step 1 — Send OTP */
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setStep(2);
      setSuccess("OTP sent! Check your email inbox.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  /* Resend OTP */
  const handleResend = async () => {
    setResending(true); setError("");
    try {
      await api.post("/auth/forgot-password", { email });
      setSuccess("New OTP sent!");
      setOtp(["", "", "", "", "", ""]);
    } catch (err) {
      setError("Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  /* Step 2 — Verify OTP */
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    const otpString = otp.join("");
    if (otpString.length < 6) { setError("Please enter the complete 6-digit OTP."); return; }
    setError(""); setLoading(true);
    try {
      const res = await api.post("/auth/verify-otp", { email, otp: otpString });
      setResetToken(res.data.resetToken);
      setStep(3);
      setSuccess("");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid OTP.");
    } finally {
      setLoading(false);
    }
  };

  /* Step 3 — Reset Password */
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (newPw !== confirmPw) { setError("Passwords do not match."); return; }
    const pwError = validatePassword(newPw);
    if (pwError) { setError(pwError); return; }
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { resetToken, newPassword: newPw, confirmPassword: confirmPw });
      setSuccess("Password reset successfully!");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 transition-colors px-4">
      <div className="w-full max-w-md">
        <div className="bg-[#0F172A] rounded-2xl shadow-2xl overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-orange-500 to-orange-400" />

          <div className="p-10">
            {/* Logo — same as login page */}
            <div className="text-center mb-6">
              <img
                src={logo}
                alt="Lingaasys"
                className="h-12 mx-auto mb-2"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "block";
                }}
              />
              <div style={{ display: "none" }} className="text-3xl font-black text-white tracking-tight">
                <span className="text-orange-500">L</span>ingaasys
              </div>
              <p className="text-slate-400 text-sm mt-1">IT Service Desk</p>
            </div>

            <StepIndicator step={step} />

            {/* Step 1 — Email */}
            {step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-5">
                <div className="text-center mb-6">
                  <div className="bg-orange-500/10 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Mail className="text-orange-400 w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Forgot Password?</h2>
                  <p className="text-slate-400 text-sm mt-1">Enter your email to receive an OTP</p>
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-1.5">Email Address</label>
                  <input
                    type="email" required value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(""); }}
                    placeholder="Enter your registered email"
                    className="w-full bg-slate-800 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm
                               placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition"
                  />
                </div>

                {error && <ErrorBox message={error} />}

                <button type="submit" disabled={loading}
                        className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2">
                  {loading ? <><Loader2 size={18} className="animate-spin" />Sending OTP…</> : "Send OTP"}
                </button>

                <Link to="/login" className="flex items-center justify-center gap-2 text-slate-400 hover:text-orange-400 text-sm transition">
                  <ArrowLeft size={14} /> Back to Login
                </Link>
              </form>
            )}

            {/* Step 2 — OTP */}
            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <div className="text-center mb-6">
                  <div className="bg-orange-500/10 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Shield className="text-orange-400 w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-bold text-white">Verify OTP</h2>
                  <p className="text-slate-400 text-sm mt-1">
                    Enter the 6-digit code sent to<br/>
                    <span className="text-orange-400 font-medium">{email}</span>
                  </p>
                </div>

                {success && <SuccessBox message={success} />}

                {/* OTP boxes */}
                <div className="flex gap-2 justify-center">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs[i] = el; }}
                      type="text" maxLength={1} value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="w-11 h-14 text-center text-xl font-bold bg-slate-800 border border-slate-600
                                 text-white rounded-xl focus:outline-none focus:border-orange-500 focus:ring-2
                                 focus:ring-orange-500/30 transition caret-orange-500"
                    />
                  ))}
                </div>

                {error && <ErrorBox message={error} />}

                <button type="submit" disabled={loading}
                        className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2">
                  {loading ? <><Loader2 size={18} className="animate-spin" />Verifying…</> : "Verify OTP"}
                </button>

                <div className="flex items-center justify-between text-sm">
                  <button type="button" onClick={() => setStep(1)}
                          className="flex items-center gap-1.5 text-slate-400 hover:text-orange-400 transition">
                    <ArrowLeft size={14} /> Change email
                  </button>
                  <button type="button" onClick={handleResend} disabled={resending}
                          className="flex items-center gap-1.5 text-slate-400 hover:text-orange-400 transition disabled:opacity-50">
                    {resending ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    Resend OTP
                  </button>
                </div>
              </form>
            )}

            {/* Step 3 — New Password */}
            {step === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="text-center mb-6">
                  <div className="bg-green-500/10 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Lock className="text-green-400 w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-bold text-white">New Password</h2>
                  <p className="text-slate-400 text-sm mt-1">Create a strong new password</p>
                </div>

                {success && <SuccessBox message={success} />}

                <PasswordField label="New Password" value={newPw} onChange={setNewPw}
                               show={showPw} onToggle={() => setShowPw((v) => !v)}
                               placeholder="Enter new password" showRules />

                <PasswordField label="Confirm Password" value={confirmPw} onChange={setConfirmPw}
                               show={showCPw} onToggle={() => setShowCPw((v) => !v)}
                               placeholder="Confirm new password"
                               mismatch={confirmPw && newPw !== confirmPw} />

                {error && <ErrorBox message={error} />}

                <button type="submit" disabled={loading}
                        className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2">
                  {loading ? <><Loader2 size={18} className="animate-spin" />Resetting…</> : "Reset Password"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Shared sub-components ── */
function PasswordField({ label, value, onChange, show, onToggle, placeholder, showRules, mismatch }) {
  const rules = showRules ? [
    { test: value.length >= 8,         label: "At least 8 characters" },
    { test: /[0-9]/.test(value),       label: "Contains a number" },
    { test: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(value), label: "Contains a special character" },
  ] : [];

  return (
    <div>
      <label className="block text-slate-300 text-sm font-medium mb-1.5">{label}</label>
      <div className="relative">
        <input type={show ? "text" : "password"} required value={value}
               onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
               className={`w-full bg-slate-800 border text-white rounded-xl px-4 py-3 pr-11 text-sm
                           placeholder-slate-500 focus:outline-none focus:ring-1 transition
                           ${mismatch ? "border-red-500 focus:ring-red-500" : "border-slate-600 focus:border-orange-500 focus:ring-orange-500"}`} />
        <button type="button" onClick={onToggle}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-400 transition">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {mismatch && (
        <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
          <AlertCircle size={11} /> Passwords do not match
        </p>
      )}
      {showRules && value && (
        <div className="mt-2 space-y-1">
          {rules.map((r) => (
            <div key={r.label} className={`flex items-center gap-1.5 text-xs ${r.test ? "text-green-400" : "text-slate-500"}`}>
              <CheckCircle size={11} className={r.test ? "text-green-400" : "text-slate-600"} />
              {r.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ErrorBox({ message }) {
  return (
    <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 flex items-center gap-2">
      <AlertCircle className="text-red-400 w-4 h-4 flex-shrink-0" />
      <p className="text-red-300 text-sm">{message}</p>
    </div>
  );
}

function SuccessBox({ message }) {
  return (
    <div className="bg-green-900/30 border border-green-700 rounded-xl px-4 py-3 flex items-center gap-2">
      <CheckCircle className="text-green-400 w-4 h-4 flex-shrink-0" />
      <p className="text-green-300 text-sm">{message}</p>
    </div>
  );
}