import SignatureCanvas from "react-signature-canvas";
import { useRef } from "react";
import api from "../services/api";

export default function SignaturePad({ ticketId }) {
  const ref = useRef();

  const submit = async () => {
    const sign = ref.current.toDataURL();
    await api.post(`/tickets/${ticketId}/sign`, { sign });
    alert("Ticket signed successfully");
  };

  return (
    <div>
      <SignatureCanvas
        ref={ref}
        canvasProps={{ className: "border w-full h-40" }}
      />
      <button onClick={submit} className="bg-green-600 text-white px-4 py-2 mt-2">
        Sign & Close
      </button>
    </div>
  );
}
