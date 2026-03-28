import { useState, useEffect } from "react";
import MainLayout from "../Layout/MainLayout";
import { useAuth } from "../context/AuthContext";
import { Users, Trash2, Edit, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

export default function Settings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teamMembers, setTeamMembers] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    designation: "",
    email: "",
  });

  useEffect(() => {
    fetchTeam();
  }, []);

  const fetchTeam = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await API.get("/users", { headers: { Authorization: `Bearer ${token}` } });
      // Filter to only support/network engineers
      const team = res.data.filter((u) => u.role === "SUPPORT_ENGINEER" || u.role === "NETWORK_ENGINEER");
      const mapped = team.map((u) => ({ id: u.id, name: u.username, email: u.email, designation: u.designation || "" }));
      setTeamMembers(mapped);
    } catch (err) {
      console.error("Failed to fetch team:", err);
    }
  };

  // Check if user is superadmin
  if (!user || user.role !== "SUPERADMIN") {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-800 mb-4">
              Access Denied
            </h1>
            <p className="text-gray-600 mb-6">
              Only Super Admin can access the Settings page.
            </p>
            <button
              onClick={() => navigate("/dashboard")}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddMember = async () => {
    if (formData.name && formData.designation && formData.email) {
      if (editingId) {
        // Local update only (PUT endpoint not implemented yet)
        setTeamMembers((prev) => prev.map((member) => (member.id === editingId ? { ...member, ...formData } : member)));
        setEditingId(null);
        setFormData({ name: "", designation: "", email: "" });
        setShowForm(false);
        return;
      }

      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const username = formData.email.split("@")[0];
        // map designation to role so that managers can assign tickets
        let role = "USER";
        if (formData.designation === "IT Manager" || formData.designation === "IT Team Lead") {
          role = "MANAGER";
        } else if (formData.designation === "Support Engineer") {
          role = "SUPPORT_ENGINEER";
        } else if (formData.designation === "Trainee") {
          role = "USER";
        }
        const payload = { username, email: formData.email, role, designation: formData.designation };
        
        // Create config with authorization header
        const config = {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          }
        };
        
        const res = await API.post("/users", payload, config);
        const created = res.data.user;
        setTeamMembers((prev) => [...prev, { id: created.id, name: created.username, email: created.email, designation: created.designation || "" }]);
        await fetchTeam();
        alert(`Member added successfully!\n\Email: ${created.email}\nTemporary Password: ${res.data.temporaryPassword}\n\nThey can now login and must change password on first login.`);
        setFormData({ name: "", designation: "", email: "" });
        setShowForm(false);
      } catch (err) {
        console.error("Failed to add member:", err.response?.data || err.message);
        alert(err.response?.data?.message || "Failed to add member: " + (err.response?.status || err.message));
      } finally {
        setIsLoading(false);
      }
    } else {
      alert("Please fill all fields");
    }
  };

  const handleEditMember = (member) => {
    setFormData({ name: member.name, designation: member.designation, email: member.email });
    setEditingId(member.id);
    setShowForm(true);
  };

  const handleDeleteMember = (id) => {
    if (window.confirm("Are you sure you want to delete this member?")) {
      setTeamMembers((prev) => prev.filter((member) => member.id !== id));
    }
  };

  const handleCancel = () => {
    setFormData({ name: "", designation: "", email: "" });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <h1 className="text-2xl font-semibold text-gray-800 mb-2">
          Settings - SuperAdmin
        </h1>
        <p className="text-gray-500 mb-6">
          Manage hardware team members and contact information
        </p>

        <div className="space-y-6">
          {/* Common Contact Number */}
          {/* <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Common Contact Number
            </h2>
            <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
              {/* <p className="text-gray-600 text-sm">Hardware Support Contact:</p> */}
              {/* <p className="text-3xl font-bold text-blue-600">+91-9002088828</p>
            </div>
          </div> */}

          {/* Add Team Member Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Users className="text-blue-600" size={24} />
                <h2 className="text-lg font-semibold">
                  Hardware Team Members
                </h2>
              </div>
              {!showForm && (
                <button
                  onClick={() => setShowForm(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2 transition"
                >
                  <Plus size={20} />
                  Add Member
                </button>
              )}
            </div>

            {/* Form */}
            {showForm && (
              <div className="bg-gray-50 p-6 rounded-lg mb-6 border border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-4">
                  {editingId ? "Edit Team Member" : "Add New Team Member"}
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter member name"
                      className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Designation <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="designation"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select designation</option>
                      <option>IT Manager</option>
                      <option>IT Team Lead</option>
                      <option>Support Engineer</option>
                      <option>Trainee</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter email address"
                      className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleAddMember}
                      disabled={isLoading}
                      className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? "Adding..." : (editingId ? "Update Member" : "Add Member")}
                    </button>
                    <button
                      onClick={handleCancel}
                      disabled={isLoading}
                      className="flex-1 bg-gray-400 text-white py-2 rounded-lg hover:bg-gray-500 transition font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <X size={18} />
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Team Members List */}
            {teamMembers.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No team members added yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {teamMembers.map((member) => (
                  <div
                    key={member.id}
                    className="border rounded-lg p-4 hover:shadow-lg transition"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-800">
                          {member.name}
                        </h3>
                        <p className="text-sm text-blue-600 font-medium">
                          {member.designation}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditMember(member)}
                          className="text-blue-600 hover:text-blue-800 transition p-2 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteMember(member.id)}
                          className="text-red-600 hover:text-red-800 transition p-2 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    <div className="text-sm text-gray-600 space-y-1">
                      <p>
                        <span className="font-medium">Email:</span>{" "}
                        {member.email}
                      </p>
                      <p>
                        <span className="font-medium">Contact:</span> +91-900208828
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
