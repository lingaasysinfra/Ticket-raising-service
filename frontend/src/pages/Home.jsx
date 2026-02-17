import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">

      <h1 className="text-5xl font-bold text-orange-500 mb-4">
        Lingaasys
      </h1>

      <p className="text-gray-300 mb-10">
        IT Service Desk Management System
      </p>

      <div className="space-x-4">
        <Link
          to="/login"
          className="bg-orange-500 px-6 py-3 rounded-lg hover:bg-orange-600"
        >
          Login
        </Link>

        <Link
          to="/signup"
          className="border border-orange-500 px-6 py-3 rounded-lg hover:bg-orange-500"
        >
          Create Account
        </Link>
      </div>
    </div>
  );
}
