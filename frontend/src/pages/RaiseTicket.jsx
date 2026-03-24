import { useState } from "react";
import MainLayout from "../Layout/MainLayout";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const DEPARTMENTS = [
  "AV7 Branding",
  "Online Team",
  "Master Team",
  "SOS",
  "AV7 Medias",
  "Civil",
  "Communication",
  "IT",
  "HR",
  "Finance",
];

export default function RaiseTicket() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    priority: "",
    department: "",
    description: "",
  });

  const [file, setFile]               = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      let response;

      if (file) {
        // Send as multipart/form-data when file is attached
        const payload = new FormData();
        payload.append("title",       formData.title);
        payload.append("description", formData.description);
        payload.append("priority",    formData.priority);
        payload.append("category",    formData.category);
        payload.append("department",  formData.department);
        payload.append("attachment",  file);  // ✅ only append when file exists
        response = await api.post("/tickets/raise", payload, { headers });
      } else {
        // Send as JSON when no file
        response = await api.post(
          "/tickets/raise",
          {
            title:       formData.title,
            description: formData.description,
            priority:    formData.priority,
            category:    formData.category,
            department:  formData.department,
            // ✅ no attachment field at all — avoids sending undefined
          },
          { headers: { ...headers, "Content-Type": "application/json" } }
        );
      }

      console.log("✅ Ticket Created", response?.data);

      const userRole = localStorage.getItem("role");
      navigate(userRole === "USER" ? "/dashboard" : "/tickets");
    } catch (err) {
      console.error("❌ Error creating ticket:", err?.response || err);
      alert(err?.response?.data?.message || "Failed to create ticket. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-semibold mb-1">Raise a Ticket</h1>
        <p className="text-gray-500 mb-6">
          Submit your concern and it will be sent to the support team
        </p>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow p-8 space-y-6"
        >
          {/* Issue Title */}
          <div>
            <label className="block mb-2 font-medium">Issue Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Brief description of the issue"
              className="w-full border rounded-lg p-3 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={isSubmitting}
            />
          </div>

          {/* Category + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 font-medium">Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full border rounded-lg p-3 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={isSubmitting}
              >
                <option value="">Select category</option>
                <option>Hardware</option>
                <option>Software</option>
                <option>Network</option>
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium">Priority</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full border rounded-lg p-3 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={isSubmitting}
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
            <label className="block mb-2 font-medium">Department</label>
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
              className="w-full border rounded-lg p-3 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={isSubmitting}
            >
              <option value="">Select your department</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block mb-2 font-medium">Detailed Description</label>
            <textarea
              rows="5"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the issue in detail. Include any troubleshooting steps you've already taken."
              className="w-full border rounded-lg p-3 bg-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={isSubmitting}
            />
          </div>

          {/* Attachment (optional) */}
          <div>
            <label className="block mb-2 font-medium">
              Attachments{" "}
              <span className="text-gray-400 font-normal text-sm">(Screenshots / Videos — optional)</span>
            </label>
            <label
              className={`block border-2 border-dashed rounded-xl p-6 text-center text-gray-500 ${
                isSubmitting
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer hover:border-blue-400 transition"
              }`}
            >
              <input
                type="file"
                name="attachment"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
                accept="image/*,video/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={isSubmitting}
              />
              <p className="text-sm">
                {file ? (
                  <span className="text-blue-600 font-medium">📎 {file.name}</span>
                ) : (
                  "Click to upload a screenshot, video or document"
                )}
              </p>
              <p className="text-xs text-gray-400 mt-1">Max file size 50MB</p>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3 rounded-lg font-medium transition flex items-center justify-center gap-3 ${
              isSubmitting
                ? "bg-blue-400 cursor-not-allowed text-white"
                : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            }`}
          >
            {isSubmitting ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10"
                    stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Submitting ticket...
              </>
            ) : (
              "Raise Ticket"
            )}
          </button>
        </form>
      </div>
    </MainLayout>
  );
}