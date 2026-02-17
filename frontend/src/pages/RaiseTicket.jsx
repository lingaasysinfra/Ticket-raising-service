import { useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function RaiseTicket() {
  const [form, setForm] = useState({});
  const [file, setFile] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const data = new FormData();

    Object.keys(form).forEach((key) =>
      data.append(key, form[key])
    );

    if (file) data.append("attachment", file);

    await api.post("/tickets", data);
    alert("Ticket raised successfully");
  };

  return (
    <Layout title="Raise a Ticket">
      <form
        onSubmit={submit}
        className="bg-white p-8 rounded-xl shadow-sm space-y-6 max-w-3xl"
      >

        <div>
          <label className="block text-sm font-medium mb-2">
            Issue Title
          </label>
          <input
            className="w-full border rounded-lg p-3"
            placeholder="Brief description of the issue"
            onChange={(e) =>
              setForm({ ...form, title: e.target.value })
            }
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Detailed Description
          </label>
          <textarea
            className="w-full border rounded-lg p-3 h-32"
            placeholder="Describe the issue in detail"
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Priority
          </label>
          <select
            className="w-full border rounded-lg p-3"
            onChange={(e) =>
              setForm({ ...form, priority: e.target.value })
            }
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </div>

        <div>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0])}
          />
        </div>

        <button className="w-full bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
          Raise Ticket
        </button>

      </form>
    </Layout>
  );
}
