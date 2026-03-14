import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/lingaasys-logo.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("Email and password required");
      return;
    }

    setLoading(true);
    try {
      const res = await API.post("/auth/login", {
        email,
        password,
      });

      // save auth to localStorage
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.user.role);
      localStorage.setItem("name", res.data.user.username);
      localStorage.setItem("email", res.data.user.email);
      localStorage.setItem("id", res.data.user.id);
      localStorage.setItem("passwordNeverChanged", res.data.user.passwordNeverChanged);

      // Update Auth Context with user data
      setUser({
        id: res.data.user.id,
        email: res.data.user.email,
        username: res.data.user.username,
        role: res.data.user.role,
        passwordNeverChanged: res.data.user.passwordNeverChanged,
      });

      console.log(" Login successful:", res.data.user);

      // Redirect to change password if first login
      if (res.data.user.passwordNeverChanged) {
        navigate("/change-password", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }

    } catch (err) {
      console.error(" Login error:", err);
      alert(err.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md bg-slate-900 text-white rounded-xl shadow-lg p-8">

        <div className="flex justify-center mb-1">
          <img src={logo} alt="Lingaasys" className="h-10 w-auto object-contain" />
        </div>

        <p className="text-center text-gray-400 mb-6">
          IT Service Desk
        </p>

        <h2 className="text-lg font-semibold mb-4">Sign In</h2>

        <form onSubmit={handleLogin}>
          <label>Email</label>
          <input
            type="email"
            placeholder="Enter email"
            className="w-full p-3 rounded text-black mb-4"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            className="w-full p-3 rounded text-black mb-6"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {/* Forgot Password */}
          <div className="text-right mb-3">
            <Link
              to="/forgot-password"
              className="text-sm text-blue-400 hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full bg-orange-500 py-3 rounded font-semibold hover:bg-orange-600"
          >
            Sign In
          </button>
        </form>

        <p className="text-center text-sm mt-4">
          Don't have an account?{" "}
          <Link to="/signup" className="text-blue-400">
            Create one
          </Link>
        </p>

      </div>
    </div>
  );
}
