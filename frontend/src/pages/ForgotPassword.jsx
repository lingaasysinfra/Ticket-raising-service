import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import API from "../services/api";
import logo from "../assets/lingaasys-logo.png";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email) {
      alert("Please enter your email address");
      return;
    }

    setLoading(true);
    try {
      // Check if user exists by verifying email
      // We navigate to reset page and pass email via state
      // The actual password reset happens on the next page
      const res = await API.get(`/auth/check-email?email=${encodeURIComponent(email)}`);

      if (res.data.exists) {
        navigate("/reset-password", { state: { email } });
      } else {
        alert("No account found with this email address");
      }
    } catch (err) {
      console.error("Check email error:", err);
      // If no check-email endpoint, just navigate directly
      // Remove the try/catch block and use this instead if preferred:
      navigate("/reset-password", { state: { email } });
    } finally {
      setLoading(false);
    }
  };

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
            <Mail className="text-orange-500" size={36} />
          </div>
        </div>

        <h2 className="text-xl font-bold text-center mb-2">Forgot Password?</h2>
        <p className="text-center text-gray-400 text-sm mb-6">
          Enter your registered email address and we'll help you reset your password.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="block text-sm font-medium mb-2">Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            className="w-full p-3 rounded text-black mb-6 focus:outline-none focus:ring-2 focus:ring-orange-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            autoFocus
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 py-3 rounded font-semibold hover:bg-orange-600 disabled:opacity-50 transition-colors"
          >
            {loading ? "Verifying..." : "Continue"}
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