import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

const FAQS = [
  "How do I connect MetaMask?",
  "How does similarity checking work?",
  "How do I verify a certificate?",
  "How do I request a license?",
  "When can I access a gene file?",
  "Why is my submission pending admin review?",
];

function initials(value = "GC") {
  return value.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "GC";
}

export default function AdminContact() {
  const { walletAddress, email, username } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [mode, setMode] = useState("assistant");
  const [text, setText] = useState("");
  const [history, setHistory] = useState({
    assistant: [{ role: "assistant", text: "Hi. Choose a FAQ below for an instant answer, or switch to Admin Chat to send a message to the platform admin." }],
    admin: [{ role: "assistant", text: "Welcome to Admin Chat. Messages here are sent directly to the GeneChain admin team." }]
  });

  useEffect(() => {
    if (!walletAddress) return;
    fetch(`${API}/api/support/history?wallet=${walletAddress}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.items) return;
        const newAssistant = [{ role: "assistant", text: "Hi. Choose a FAQ below for an instant answer, or switch to Admin Chat to send a message to the platform admin." }];
        const newAdmin = [{ role: "assistant", text: "Welcome to Admin Chat. Messages here are sent directly to the GeneChain admin team." }];
        data.items.forEach((msg) => {
          if (msg.type === "ai_question") {
            newAssistant.push({ role: "user", text: msg.message });
            if (msg.ruleResponse) newAssistant.push({ role: "assistant", text: msg.ruleResponse });
          } else if (msg.type === "admin_contact" || !msg.type) {
            newAdmin.push({ role: "user", text: msg.message });
            if (msg.hasReply) {
              if (msg.replies && msg.replies.length > 0) {
                msg.replies.forEach((r) => newAdmin.push({ role: "admin", text: r.message }));
              } else if (msg.adminReply) {
                newAdmin.push({ role: "admin", text: msg.adminReply });
              }
            }
          }
        });
        setHistory({ assistant: newAssistant, admin: newAdmin });
      })
      .catch((err) => console.error(err));
  }, [walletAddress]);

  useEffect(() => {
    fetch(`${API}/api/support/admins`)
      .then((r) => r.json())
      .then((data) => setAdmins(data.items || []));
  }, []);

  const activeAdmin = useMemo(() => admins[0] || { name: "GeneChain Admin", email: "admin@genechain.local", role: "Platform Admin" }, [admins]);

  async function askAssistant(value = text) {
    const current = value.trim();
    if (!current) return;
    setHistory((prev) => ({ ...prev, assistant: [...prev.assistant, { role: "user", text: current }] }));
    setText("");
    const res = await fetch(`${API}/api/support/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: current,
        senderWallet: walletAddress,
        senderName: username,
        senderEmail: email,
      }),
    });
    const data = await res.json();
    setHistory((prev) => ({ ...prev, assistant: [...prev.assistant, { role: "assistant", text: data.answer || "No answer available." }] }));
  }

  async function contactAdmin() {
    const current = text.trim();
    if (!current) return toast.error("Type a message first.");
    setHistory((prev) => ({ ...prev, admin: [...prev.admin, { role: "user", text: current }] }));
    setText("");
    const res = await fetch(`${API}/api/support/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderWallet: walletAddress,
        senderName: username || walletAddress || "Guest",
        senderEmail: email || "",
        subject: "Admin chat message",
        message: current,
      }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Message failed.");
  }

  function send() {
    return mode === "assistant" ? askAssistant() : contactAdmin();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <PageHeader eyebrow="Messages" title="GeneChain Support Chat" description="Fast FAQ answers and direct admin messages in one chat-style workspace." />

      <div className="surface grid min-h-[720px] overflow-hidden lg:grid-cols-[320px_1fr]">
        <aside className="border-b border-white/10 bg-black/20 p-4 lg:border-b-0 lg:border-r">
          <div className="mb-4 text-xs font-black uppercase tracking-[0.24em] text-slate-500">Conversations</div>
          <div className="space-y-2">
            <button onClick={() => setMode("assistant")} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${mode === "assistant" ? "border-[#00ff88]/40 bg-[#00ff88]/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 font-black text-[#00ff88]">AI</div>
              <div className="min-w-0">
                <p className="font-black text-white">FAQ Assistant</p>
                <p className="truncate text-xs text-slate-400">Instant GeneChain answers</p>
              </div>
            </button>
            <button onClick={() => setMode("admin")} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${mode === "admin" ? "border-[#22d3ee]/40 bg-[#22d3ee]/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-[#22d3ee]/25 bg-[#22d3ee]/10 font-black text-[#67e8f9]">{initials(activeAdmin.name)}</div>
              <div className="min-w-0">
                <p className="font-black text-white">{activeAdmin.name}</p>
                <p className="truncate text-xs text-slate-400">{activeAdmin.role || "Platform Admin"}</p>
              </div>
            </button>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Status</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{mode === "assistant" ? "FAQ assistant replies immediately from GeneChain rules." : "Messages are saved to the admin inbox for personal follow-up."}</p>
          </div>
        </aside>

        <section className="flex min-h-[720px] flex-col">
          <header className="flex items-center justify-between border-b border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center gap-3">
              <div className={`grid h-12 w-12 place-items-center rounded-2xl border font-black ${mode === "assistant" ? "border-[#00ff88]/25 bg-[#00ff88]/10 text-[#00ff88]" : "border-[#22d3ee]/25 bg-[#22d3ee]/10 text-[#67e8f9]"}`}>{mode === "assistant" ? "AI" : initials(activeAdmin.name)}</div>
              <div>
                <h2 className="font-black text-white">{mode === "assistant" ? "FAQ Assistant" : activeAdmin.name}</h2>
                <p className="text-xs text-slate-400">{mode === "assistant" ? "Online | instant answers" : `${activeAdmin.email || "Admin inbox"} | personal messages`}</p>
              </div>
            </div>
            <span className="rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-3 py-1 text-xs font-bold text-[#00ff88]">Online</span>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto bg-black/10 p-5">
            {history[mode].map((item, index) => (
              <div key={index} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[78%] rounded-3xl px-4 py-3 text-sm leading-6 shadow-lg ${item.role === "user" ? "rounded-br-md bg-[#00ff88] text-black shadow-[#00ff88]/10" : "rounded-bl-md border border-white/10 bg-white/[0.06] text-slate-100 shadow-black/20"}`}>
                  {item.text}
                </div>
              </div>
            ))}

            {mode === "assistant" && (
              <div className="flex justify-start">
                <div className="max-w-[86%] rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.06] p-4">
                  <p className="mb-3 text-sm font-bold text-white">Frequently asked questions</p>
                  <div className="flex flex-wrap gap-2">
                    {FAQS.map((faq) => (
                      <button key={faq} onClick={() => askAssistant(faq)} className="rounded-full border border-[#22d3ee]/30 bg-[#22d3ee]/10 px-3 py-2 text-xs font-bold text-[#67e8f9] transition hover:bg-[#22d3ee]/20">{faq}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="border-t border-white/10 bg-[#05070d]/80 p-4">
            <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-white/[0.03] p-2">
              <input
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                placeholder={mode === "assistant" ? "Ask a question or tap a FAQ..." : "Message admin..."}
              />
              <button onClick={send} className="premium-button rounded-3xl px-5 py-3 text-sm">Send</button>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}
