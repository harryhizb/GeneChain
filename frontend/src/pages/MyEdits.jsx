import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import NFTCard from "../components/NFTCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function MyEdits() {
  const { getAuthHeader } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const data = await fetch(`${API}/api/gene-edits/my`, { headers: getAuthHeader() }).then((r) => r.json());
    setItems(data.items || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function submit(id) {
    const res = await fetch(`${API}/api/gene-edits/${id}/submit`, { method: "PATCH", headers: getAuthHeader() });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Submit failed");
    toast.success("Submitted for admin review.");
    load();
  }

  async function remove(id) {
    const res = await fetch(`${API}/api/gene-edits/${id}`, { method: "DELETE", headers: getAuthHeader() });
    if (!res.ok) return toast.error("Delete failed");
    toast.success("Draft deleted.");
    load();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-black text-white">My Edits</h1><Link to="/register" className="rounded-lg bg-[#00ff88] px-4 py-2 font-bold text-black">New Draft</Link></div>
      {loading ? <div className="p-12 text-center text-[#00ff88]">Loading submissions...</div> : items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((edit) => <div key={edit._id} className="space-y-3"><NFTCard {...edit} showActions={false} />{edit.status === "draft" && <div className="grid grid-cols-2 gap-2"><Link to={`/register?id=${edit._id}`} className="rounded-lg border border-[#1e1e2e] px-3 py-2 text-center text-sm text-white">Edit</Link><button onClick={() => submit(edit._id)} className="rounded-lg bg-[#00ff88] px-3 py-2 text-sm font-bold text-black">Submit</button><button onClick={() => remove(edit._id)} className="col-span-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-300">Delete</button></div>}{edit.status === "pending_review" && <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">Under Admin Review</div>}{edit.status === "rejected" && <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{edit.adminReviewNote || "Rejected by admin."}</div>}</div>)}</div> : <div className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-10 text-center text-[#9ca3af]">No edits yet.</div>}
    </div>
  );
}
