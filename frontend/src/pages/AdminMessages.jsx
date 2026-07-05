import { useEffect, useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader } from '../components/ui.jsx';
import { MessageCircle, Search, Trash2 } from 'lucide-react';

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

function initials(value = "U") {
  return value.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "U";
}

export default function AdminMessages() {
  const { getAuthHeader } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyingId, setReplyingId] = useState(null);

  useEffect(() => {
    loadMessages();
  }, []);

  async function loadMessages() {
    try {
      const res = await fetch(`${API}/api/admin/messages`, {
        headers: getAuthHeader(),
      });
      if (!res.ok) throw new Error('Failed to load messages');
      const data = await res.json();
      setMessages(data.items || []);
    } catch (err) {
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  }

  const groupedConversations = useMemo(() => {
    let result = messages;
    if (filterStatus === 'unread') result = result.filter(m => !m.isRead);
    else if (filterStatus === 'replied') result = result.filter(m => m.hasReply);

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(m =>
        m.senderName?.toLowerCase().includes(search) ||
        m.subject?.toLowerCase().includes(search) ||
        m.message?.toLowerCase().includes(search)
      );
    }

    const groups = {};
    result.forEach(m => {
      // Group by senderWallet or senderEmail or _id if neither exists
      const key = m.senderWallet || m.senderEmail || m._id;
      if (!groups[key]) {
        groups[key] = {
          id: key,
          senderName: m.senderName || 'Anonymous',
          senderEmail: m.senderEmail,
          senderWallet: m.senderWallet,
          messages: [],
          isRead: true,
          hasReply: false,
          latestDate: new Date(0),
        };
      }
      groups[key].messages.push(m);
      if (!m.isRead) groups[key].isRead = false;
      if (m.hasReply) groups[key].hasReply = true;
      
      const mDate = new Date(m.createdAt);
      if (mDate > groups[key].latestDate) {
        groups[key].latestDate = mDate;
        groups[key].latestSubject = m.subject;
        groups[key].latestMessageText = m.message;
      }
    });

    return Object.values(groups).sort((a, b) => b.latestDate - a.latestDate);
  }, [messages, filterStatus, searchTerm]);

  const activeConv = useMemo(() => {
    return groupedConversations.find(g => g.id === selectedConvId) || null;
  }, [groupedConversations, selectedConvId]);

  async function handleReply() {
    if (!replyText.trim()) return toast.error('Type a reply');
    if (!activeConv) return;

    // Send reply to the most recent message in the thread
    const latestMsg = [...activeConv.messages].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

    setReplyingId(latestMsg._id);
    try {
      const res = await fetch(`${API}/api/admin/messages/${latestMsg._id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ reply: replyText }),
      });
      if (!res.ok) throw new Error('Reply failed');
      toast.success('Reply sent');
      setReplyText('');
      loadMessages();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReplyingId(null);
    }
  }

  async function handleMarkAsRead(conv) {
    const unreadMsgs = conv.messages.filter(m => !m.isRead);
    if (unreadMsgs.length === 0) return;
    
    try {
      await Promise.all(
        unreadMsgs.map(m =>
          fetch(`${API}/api/admin/messages/${m._id}/read`, {
            method: 'PATCH',
            headers: getAuthHeader(),
          })
        )
      );
      loadMessages();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(conv) {
    if (!confirm('Delete this entire conversation?')) return;
    try {
      await Promise.all(
        conv.messages.map(m =>
          fetch(`${API}/api/admin/messages/${m._id}`, {
            method: 'DELETE',
            headers: getAuthHeader(),
          })
        )
      );
      toast.success('Conversation deleted');
      if (selectedConvId === conv.id) setSelectedConvId(null);
      loadMessages();
    } catch (err) {
      toast.error('Failed to delete conversation');
    }
  }

  if (loading) {
    return (
      <div className="flex-1 p-6 bg-[#060d12]">
        <PageHeader eyebrow="Support" title="Admin Inbox" />
        <p className="text-[#8db5a8] text-center mt-10">Loading messages...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#060d12] overflow-hidden p-6 min-h-0">
      <PageHeader
        eyebrow="Support"
        title="Admin Inbox"
        description="Manage user inquiries in continuous conversational threads."
      />

      <div className="surface flex-1 flex min-h-0 overflow-hidden mt-6 rounded-2xl border border-white/10">
        
        {/* Left Sidebar - Inbox List */}
        <aside className="w-full lg:w-[360px] flex flex-col border-r border-white/10 bg-black/20 flex-shrink-0">
          <div className="p-4 border-b border-white/10 bg-white/[0.02]">
            <div className="flex items-center gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
                <input
                  placeholder="Search users or messages..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-lg py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#22d3ee]/50 transition"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/10 rounded-lg py-2 px-3 text-sm text-white outline-none cursor-pointer"
              >
                <option value="all">All Conversations</option>
                <option value="unread">Unread</option>
                <option value="replied">Replied</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {groupedConversations.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-sm">No conversations found.</div>
            ) : (
              groupedConversations.map((conv) => {
                const isActive = selectedConvId === conv.id;
                return (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      handleMarkAsRead(conv);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition ${isActive ? 'bg-[#22d3ee]/10 border-[#22d3ee]/30' : conv.isRead ? 'bg-transparent border-transparent hover:bg-white/[0.03]' : 'bg-white/[0.04] border-white/5 hover:bg-white/[0.06]'}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-sm text-white truncate pr-2">{conv.senderName}</span>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap font-mono">{conv.latestDate.toLocaleDateString()}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#67e8f9] truncate mb-1">{conv.latestSubject}</div>
                    <div className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{conv.latestMessageText}</div>
                    
                    <div className="flex items-center gap-2 mt-3">
                      {!conv.isRead && <span className="px-2 py-0.5 rounded-full bg-[#f4b942]/20 text-[#f4b942] text-[9px] font-bold tracking-wider">NEW</span>}
                      {conv.hasReply && <span className="px-2 py-0.5 rounded-full bg-[#00ff88]/20 text-[#00ff88] text-[9px] font-bold tracking-wider">REPLIED</span>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Side - Chat Area */}
        <section className="flex-1 flex flex-col h-full overflow-hidden bg-black/10">
          {activeConv ? (
            <>
              <header className="flex-shrink-0 flex items-center justify-between p-5 border-b border-white/10 bg-white/[0.02]">
                <div className="flex items-center gap-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/5 border border-white/10 text-[#67e8f9] font-black text-lg">
                    {initials(activeConv.senderName)}
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-white flex items-center gap-2">
                      {activeConv.senderName}
                      <span className="text-xs font-normal text-slate-500 font-mono">{activeConv.senderEmail || 'No email'}</span>
                    </h2>
                    <p className="text-xs text-slate-500 truncate max-w-md mt-1">{activeConv.senderWallet || 'No wallet connected'}</p>
                  </div>
                </div>
                <button onClick={() => handleDelete(activeConv)} className="p-2 text-slate-500 hover:text-[#ff5d6c] hover:bg-[#ff5d6c]/10 rounded-xl transition" title="Delete conversation">
                  <Trash2 size={18} />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {activeConv.messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map(msg => (
                  <div key={msg._id} className="space-y-6">
                    {/* User's Original Message */}
                    <div className="flex flex-col items-start gap-1.5">
                      <span className="text-[10px] text-slate-500 ml-3 font-mono">{new Date(msg.createdAt).toLocaleString()}</span>
                      <div className="max-w-[80%] rounded-3xl rounded-tl-sm border border-white/10 bg-white/[0.04] p-5 shadow-lg shadow-black/20">
                        <div className="text-[10px] font-bold text-[#67e8f9] uppercase tracking-wider mb-2">{msg.subject}</div>
                        <div className="text-sm leading-relaxed text-slate-200">{msg.message}</div>
                      </div>
                    </div>

                    {/* Admin Replies for this specific message ticket */}
                    {msg.adminReply && (
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="text-[10px] text-slate-500 mr-3 font-mono">Admin Reply</span>
                        <div className="max-w-[80%] rounded-3xl rounded-tr-sm bg-[#22d3ee]/10 border border-[#22d3ee]/20 p-5 shadow-lg shadow-[#22d3ee]/5 text-sm leading-relaxed text-white">
                          {msg.adminReply}
                        </div>
                      </div>
                    )}
                    
                    {msg.replies?.map((reply, idx) => (
                      <div key={idx} className="flex flex-col items-end gap-1.5">
                        <span className="text-[10px] text-slate-500 mr-3 font-mono">{new Date(reply.createdAt).toLocaleString()}</span>
                        <div className="max-w-[80%] rounded-3xl rounded-tr-sm bg-[#22d3ee]/10 border border-[#22d3ee]/20 p-5 shadow-lg shadow-[#22d3ee]/5 text-sm leading-relaxed text-white">
                          {reply.message}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <footer className="flex-shrink-0 p-5 border-t border-white/10 bg-[#05070d]/90 backdrop-blur-xl">
                <div className="flex items-end gap-3 rounded-3xl border border-white/10 bg-white/[0.02] p-2 focus-within:border-[#22d3ee]/50 transition">
                  <textarea
                    className="flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none resize-none placeholder:text-slate-500 min-h-[48px] max-h-[140px]"
                    placeholder="Type your reply to the user..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={1}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleReply();
                      }
                    }}
                  />
                  <button 
                    onClick={handleReply} 
                    disabled={!replyText.trim() || replyingId}
                    className="premium-button py-3 px-6 rounded-2xl text-sm font-bold whitespace-nowrap mb-0.5"
                  >
                    {replyingId ? 'Sending...' : 'Send Reply'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-3 text-center font-mono">Press Enter to send, Shift+Enter for new line.</p>
              </footer>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
              <MessageCircle size={64} className="opacity-10 mb-6" />
              <p className="font-semibold text-slate-400">Select a conversation</p>
              <p className="text-xs mt-2 text-slate-500">Choose a user from the sidebar to view their full thread and reply.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
