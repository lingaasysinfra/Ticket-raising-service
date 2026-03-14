import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import logo from "../assets/lingaasys-logo.png";

export default function Signup() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

 const handleSignup = async (e) => {
  e.preventDefault();

  if (password !== confirmPassword) {
    alert("Passwords do not match");
    return;
  }

  try {
    const username = email.split("@")[0]; // Extract username from email
    const res = await API.post("/auth/signup", {
      email,
      username,
      password,
    });

    console.log(" Signup successful:", res.data);
    alert("User created successfully");
    navigate("/login");
  } catch (err) {
    console.error(" Signup error:", err);
    alert(err.response?.data?.message || "Signup failed");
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

        <h2 className="text-lg font-semibold mb-4">Create Account</h2>

        <form onSubmit={handleSignup}>
          <label>Email</label>
          <input
            type="email"
            className="w-full p-3 rounded text-black mb-4"
            placeholder="Enter email"
            value={email}
            onChange={(e)=>setEmail(e.target.value)}
          />

          <label>Password</label>
          <input
            type="password"
            className="w-full p-3 rounded text-black mb-4"
            placeholder="Enter password"
            value={password}
            onChange={(e)=>setPassword(e.target.value)}
          />

          <label>Confirm Password</label>
          <input
            type="password"
            className="w-full p-3 rounded text-black mb-6"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e)=>setConfirmPassword(e.target.value)}
          />

          <button className="w-full bg-orange-500 py-3 rounded hover:bg-orange-600">
            Create Account
          </button>
        </form>

        <p className="text-center text-sm mt-4">
          Already have account?{" "}
          <Link to="/login" className="text-blue-400">
            Login
          </Link>
        </p>

      </div>
    </div>
  );
}
