// src/pages/RaiseTicket.jsx
import { useState } from "react";
import MainLayout from "../Layout/MainLayout";
import { useNavigate } from "react-router-dom";
import api from "../services/api"; // ✅ API import

export default function RaiseTicket() {
  const navigate = useNavigate();

  // ✅ form state
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    priority: "",
    department: "",
    description: "",
  });

  // file state (optional)
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ✅ input change handler
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // ✅ submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);

      // Build payload as FormData when a file is present (optional)
      let payload;
      let headers = {};

      if (file) {
        payload = new FormData();
        payload.append("title", formData.title);
        payload.append("description", formData.description);
        payload.append("priority", formData.priority);
        payload.append("category", formData.category);
        payload.append("department", formData.department);
        payload.append("attachment", file);
      } else {
        // No file: still send JSON (backend accepts JSON body)
        payload = {
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          category: formData.category,
          department: formData.department,
        };
        headers["Content-Type"] = "application/json";
      }

      // Attach token if present
      const token = localStorage.getItem("token");
      if (token) headers["Authorization"] = `Bearer ${token}`;

      // Use axios directly; when payload is FormData, axios sets appropriate headers automatically.
      const response = file
        ? await api.post("/tickets/raise", payload, { headers })
        : await api.post("/tickets/raise", payload, { headers });

      console.log("✅ Ticket Created Successfully", response?.data);

      // Redirect based on user role
      const userRole = localStorage.getItem("role");
      if (userRole === "USER") {
        navigate("/dashboard");
      } else {
        navigate("/tickets");
      }
    } catch (err) {
      console.error("❌ Error creating ticket:", err?.response || err);
      alert("Failed to create ticket");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto">
        {/* Title */}
        <h1 className="text-2xl font-semibold mb-1">
          Raise a Ticket
        </h1>
        <p className="text-gray-500 mb-6">
          Submit your concern and it will be sent to the hardware team
        </p>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow p-8 space-y-6"
        >
          {/* Issue Title */}
          <div>
            <label className="block mb-2 font-medium">
              Issue Title
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Brief description of the issue"
              className="w-full border rounded-lg p-3 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Category + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 font-medium">
                Category
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full border rounded-lg p-3 bg-gray-100"
                required
              >
                <option value="">Select category</option>
                <option>Hardware</option>
                <option>Software</option>
                <option>Network</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium">
                Priority
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full border rounded-lg p-3 bg-gray-100"
                required
              >
                <option value="">Select priority</option>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </div>
          </div>

          {/* Department */}
          <div>
            <label className="block mb-2 font-medium">
              Department
            </label>
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
              className="w-full border rounded-lg p-3 bg-gray-100"
              required
            >
              <option value="">Select your department</option>
              <option>IT</option>
              <option>HR</option>
              <option>Finance</option>
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block mb-2 font-medium">
              Detailed Description
            </label>
            <textarea
              rows="5"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the issue in detail. Include any troubleshooting steps you've already taken."
              className="w-full border rounded-lg p-3 bg-gray-100 resize-none"
              required
            />
          </div>

          {/* Upload (optional) */}
          <div>
            <label className="block mb-2 font-medium">Attachments (Screenshots / Videos)</label>

            <label className="block border-2 border-dashed rounded-xl p-6 text-center text-gray-500 cursor-pointer">
              <input
                type="file"
                name="attachment"
                onChange={(e) => setFile(e.target.files && e.target.files[0])}
                className="hidden"
                accept="image/*,video/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              />

              <div>
                <p>{file ? `Selected file: ${file.name}` : "Click to upload a screenshot, video or document (optional)"}</p>
                <p className="text-xs text-gray-400 mt-2">Max file size 50MB. Attachment is optional.</p>
              </div>
            </label>
          </div>

          {/* Button */}
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition"
          >
            Raise Ticket
          </button>
        </form>
      </div>
    </MainLayout>
  );
}