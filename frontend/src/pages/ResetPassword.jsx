import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { KeyRound, ArrowLeft, Eye, EyeOff } from "lucide-react";
import API from "../services/api";
import logo from "../assets/lingaasys-logo.png";

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Guard: if no email in state, redirect back
  useEffect(() => {
    if (!email) {
      navigate("/forgot-password", { replace: true });
    }
  }, [email, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      alert("All fields are required");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      alert("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await API.post("/auth/forgot-password", {
        email,
        newPassword,
      });

      alert("Password reset successfully! Please sign in with your new password.");
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Reset password error:", err);
      alert(err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  // Password strength indicator
  const getStrength = (pwd) => {
    if (!pwd) return { level: 0, label: "", color: "" };
    if (pwd.length < 6) return { level: 1, label: "Weak", color: "bg-red-500" };
    if (pwd.length < 10 && !/[^a-zA-Z0-9]/.test(pwd)) return { level: 2, label: "Fair", color: "bg-yellow-400" };
    if (pwd.length >= 8 && /[^a-zA-Z0-9]/.test(pwd)) return { level: 4, label: "Strong", color: "bg-green-500" };
    return { level: 3, label: "Good", color: "bg-blue-400" };
  };

  const strength = getStrength(newPassword);

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md bg-slate-900 text-white rounded-xl shadow-lg p-8">

        {/* Logo */}
        <div className="flex justify-center mb-1">
          <img src={logo} alt="Lingaasys" className="h-10 w-auto object-contain" />
        </div>
        <p className="text-center text-gray-400 mb-8">
          IT Service Desk
        </p>

        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="bg-slate-800 p-4 rounded-full">
            <KeyRound className="text-orange-500" size={36} />
          </div>
        </div>

        <h2 className="text-xl font-bold text-center mb-2">Reset Password</h2>

        {/* Show which email is being reset */}
        <p className="text-center text-gray-400 text-sm mb-6">
          Setting new password for{" "}
          <span className="text-orange-400 font-medium">{email}</span>
        </p>

        <form onSubmit={handleSubmit}>

          {/* New Password */}
          <label className="block text-sm font-medium mb-2">New Password</label>
          <div className="relative mb-2">
            <input
              type={showNew ? "text" : "password"}
              placeholder="Enter new password"
              className="w-full p-3 pr-10 rounded text-black focus:outline-none focus:ring-2 focus:ring-orange-500"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {/* {showNew ? <EyeOff size={18} /> : <Eye size={18} />} */}
            </button>
          </div>

          {/* Password strength bar */}
          {newPassword.length > 0 && (
            <div className="mb-4">
              <div className="flex gap-1 mb-1">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                      i <= strength.level ? strength.color : "bg-slate-700"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-400">
                Strength:{" "}
                <span className={`font-medium ${
                  strength.level === 1 ? "text-red-400" :
                  strength.level === 2 ? "text-yellow-400" :
                  strength.level === 3 ? "text-blue-400" : "text-green-400"
                }`}>
                  {strength.label}
                </span>
              </p>
            </div>
          )}

          {/* Confirm Password */}
          <label className="block text-sm font-medium mb-2">Confirm New Password</label>
          <div className="relative mb-1">
            <input
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm new password"
              className={`w-full p-3 pr-10 rounded text-black focus:outline-none focus:ring-2 ${
                confirmPassword && confirmPassword !== newPassword
                  ? "focus:ring-red-500 ring-2 ring-red-400"
                  : "focus:ring-orange-500"
              }`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {/* {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />} */}
            </button>
          </div>

          {/* Match error */}
          {confirmPassword && confirmPassword !== newPassword && (
            <p className="text-red-400 text-xs mb-4">Passwords do not match</p>
          )}
          {confirmPassword && confirmPassword === newPassword && (
            <p className="text-green-400 text-xs mb-4">✓ Passwords match</p>
          )}
          {(!confirmPassword) && <div className="mb-4" />}

          <button
            type="submit"
            disabled={loading || (confirmPassword && confirmPassword !== newPassword)}
            className="w-full bg-orange-500 py-3 rounded font-semibold hover:bg-orange-600 disabled:opacity-50 transition-colors mt-2"
          >
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        {/* Back to Login */}
        <div className="mt-6 flex justify-center">
          <Link
            to="/login"
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}