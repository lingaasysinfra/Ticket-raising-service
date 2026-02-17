import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("Email and password required");
      return;
    }

    try {
      const res = await API.post("/auth/login", {
        email,
        password,
      });

      // save auth
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.user.role);

      alert("Login Successful ");

      navigate("/dashboard");

    } catch (err) {
      alert(err.response?.data?.message || "Invalid credentials");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md bg-slate-900 text-white rounded-xl shadow-lg p-8">

        <h1 className="text-2xl font-bold text-center">
          <span className="text-orange-500">L</span>ingaasys
        </h1>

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
