import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import api from "../services/api";
import logo from "../assets/lingaasys-logo.png";

const validatePassword = (pw) => {
  const rules = [
    { test: pw.length >= 8,         label: "At least 8 characters" },
    { test: /[0-9]/.test(pw),       label: "Contains a number" },
    { test: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(pw), label: "Contains a special character" },
  ];
  return rules;
};

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm]       = useState({ email: "", username: "", password: "", confirmPassword: "" });
  const [showPw, setShowPw]   = useState(false);
  const [showCPw, setShowCPw] = useState(false);
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const rules = validatePassword(form.password);
    const failed = rules.find((r) => !r.test);
    if (failed) { setError(failed.label + " required."); return; }

    setLoading(true);
    try {
      await api.post("/auth/register", {
        email:           form.email,
        username:        form.username || form.email.split("@")[0],
        password:        form.password,
        confirmPassword: form.confirmPassword,
      });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err?.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const pwRules = validatePassword(form.password);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 transition-colors duration-300 px-4">
      <div className="w-full max-w-md">
        <div className="bg-[#0F172A] rounded-2xl shadow-2xl overflow-hidden">
          {/* Orange accent top */}
          <div className="h-1 bg-gradient-to-r from-orange-500 to-orange-400" />

          <div className="p-10">
            {/* Logo — same as login page */}
            <div className="text-center mb-8">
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

            <h2 className="text-2xl font-bold text-white mb-2">Create Account</h2>
            <p className="text-slate-400 text-sm mb-8">Join the IT Service Desk platform</p>

            {success ? (
              <div className="bg-green-900/30 border border-green-700 rounded-xl p-5 text-center">
                <CheckCircle className="text-green-400 w-10 h-10 mx-auto mb-3" />
                <p className="text-green-300 font-semibold">Account created!</p>
                <p className="text-green-400 text-sm mt-1">Redirecting to login…</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-1.5">Email</label>
                  <input
                    name="email" type="email" required
                    placeholder="Enter email"
                    value={form.email} onChange={handleChange}
                    disabled={loading}
                    className="w-full bg-slate-800 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm
                               placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500
                               transition disabled:opacity-50"
                  />
                </div>

                {/* Username */}
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-1.5">
                    Username <span className="text-slate-500 font-normal">(optional)</span>
                  </label>
                  <input
                    name="username" type="text"
                    placeholder="Enter username (or leave blank)"
                    value={form.username} onChange={handleChange}
                    disabled={loading}
                    className="w-full bg-slate-800 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm
                               placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500
                               transition disabled:opacity-50"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      name="password" type={showPw ? "text" : "password"} required
                      placeholder="Enter password"
                      value={form.password} onChange={handleChange}
                      disabled={loading}
                      className="w-full bg-slate-800 border border-slate-600 text-white rounded-xl px-4 py-3 pr-11 text-sm
                                 placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500
                                 transition disabled:opacity-50"
                    />
                    <button type="button" onClick={() => setShowPw((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-400 transition">
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {/* Password rules */}
                  {form.password && (
                    <div className="mt-2 space-y-1">
                      {pwRules.map((r) => (
                        <div key={r.label} className={`flex items-center gap-1.5 text-xs ${r.test ? "text-green-400" : "text-slate-500"}`}>
                          <CheckCircle size={11} className={r.test ? "text-green-400" : "text-slate-600"} />
                          {r.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      name="confirmPassword" type={showCPw ? "text" : "password"} required
                      placeholder="Confirm password"
                      value={form.confirmPassword} onChange={handleChange}
                      disabled={loading}
                      className={`w-full bg-slate-800 border text-white rounded-xl px-4 py-3 pr-11 text-sm
                                  placeholder-slate-500 focus:outline-none focus:ring-1 transition disabled:opacity-50
                                  ${form.confirmPassword && form.password !== form.confirmPassword
                                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                    : form.confirmPassword && form.password === form.confirmPassword
                                    ? "border-green-500 focus:border-green-500 focus:ring-green-500"
                                    : "border-slate-600 focus:border-orange-500 focus:ring-orange-500"}`}
                    />
                    <button type="button" onClick={() => setShowCPw((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-400 transition">
                      {showCPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {form.confirmPassword && form.password !== form.confirmPassword && (
                    <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
                      <AlertCircle size={11} /> Passwords do not match
                    </p>
                  )}
                </div>

                {/* Error */}
                {error && (
                  <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-3 flex items-center gap-2">
                    <AlertCircle className="text-red-400 w-4 h-4 flex-shrink-0" />
                    <p className="text-red-300 text-sm">{error}</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit" disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed
                             text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? <><Loader2 size={18} className="animate-spin" /> Creating account…</> : "Create Account"}
                </button>

                <p className="text-center text-slate-400 text-sm">
                  Already have an account?{" "}
                  <Link to="/login" className="text-orange-400 hover:text-orange-300 font-medium transition">Login</Link>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}