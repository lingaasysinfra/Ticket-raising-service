import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { Lock } from "lucide-react";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      alert("All fields are required");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      alert("New password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const res = await API.post(
        "/auth/change-password",
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log(" Password changed:", res.data.message);

      // Update localStorage
      localStorage.setItem("passwordNeverChanged", false);

      alert("Password changed successfully! Redirecting to dashboard...");

      navigate("/dashboard");
    } catch (err) {
      console.error(" Change password error:", err);
      alert(err.response?.data?.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md bg-slate-900 text-white rounded-xl shadow-lg p-8">
        <div className="flex justify-center mb-6">
          <Lock className="text-orange-500" size={40} />
        </div>

        <h1 className="text-2xl font-bold text-center mb-2">Change Password</h1>

        <p className="text-center text-gray-400 mb-6">
          You must change your password on first login
        </p>

        <form onSubmit={handleChangePassword}>
          <label className="block text-sm font-medium mb-2">Current Password</label>
          <input
            type="password"
            placeholder="Enter current password"
            className="w-full p-3 rounded text-black mb-4"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={loading}
          />

          <label className="block text-sm font-medium mb-2">New Password</label>
          <input
            type="password"
            placeholder="Enter new password"
            className="w-full p-3 rounded text-black mb-4"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={loading}
          />

          <label className="block text-sm font-medium mb-2">Confirm New Password</label>
          <input
            type="password"
            placeholder="Confirm new password"
            className="w-full p-3 rounded text-black mb-6"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 py-3 rounded font-semibold hover:bg-orange-600 disabled:opacity-50"
          >
            {loading ? "Changing..." : "Change Password"}
          </button>
        </form>

        <div className="mt-4 p-4 bg-blue-900 rounded text-sm">
          <p className="text-blue-200">
            <span className="font-semibold">Default credentials:</span>
            <br />
            Username: {localStorage.getItem("name")}
            <br />
            Email: {localStorage.getItem("email")}
          </p>
        </div>
      </div>
    </div>
  );
}
