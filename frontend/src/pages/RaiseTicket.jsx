import { useState } from "react";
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
    <form onSubmit={submit} className="p-6 space-y-4">
      <h2 className="text-xl font-bold">Raise Ticket</h2>

      <input
        placeholder="Title"
        className="border p-2 w-full"
        onChange={(e) =>
          setForm({ ...form, title: e.target.value })
        }
      />

      <textarea
        placeholder="Description"
        className="border p-2 w-full"
        onChange={(e) =>
          setForm({ ...form, description: e.target.value })
        }
      />

      <select
        className="border p-2 w-full"
        onChange={(e) =>
          setForm({ ...form, priority: e.target.value })
        }
      >
        <option>Low</option>
        <option>Medium</option>
        <option>High</option>
      </select>

      <input
        type="file"
        onChange={(e) => setFile(e.target.files[0])}
      />

      <button className="bg-blue-600 text-white px-4 py-2 rounded">
        Submit
      </button>
    </form>
  );
}
