import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Send } from "lucide-react";
import { io } from "socket.io-client";
import PageHeader from "../components/common/PageHeader";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function Chat() {
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUserId = useSelector((state) => state.auth.user?.id);
  const listRef = useRef(null);
  const activeIdRef = useRef("");
  const newUserId = searchParams.get("userId");
  const newConversationId = searchParams.get("conversationId");
  const activeId = newConversationId || selectedId;
  const [liveStatus, setLiveStatus] = useState("Connecting");

  async function loadConversations() {
    const { data } = await api.get("/conversations");
    setConversations(data.conversations);
    return data.conversations;
  }

  useEffect(() => {
    let active = true;
    api.get("/conversations")
      .then(({ data }) => {
        if (!active) return;
        setConversations(data.conversations);
        if (data.conversations.length) setSelectedId((current) => current || data.conversations[0]._id);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load conversations.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    if (!newUserId) return;
    api.post("/conversations", { userId: newUserId })
      .then(async ({ data }) => {
        setSelectedId(data.conversation._id);
        await loadConversations();
        setSearchParams({}, { replace: true });
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not start this conversation."));
  }, [newUserId, setSearchParams]);

  useEffect(() => {
    let active = true;
    let socket;

    api.get("/auth/me")
      .then(() => {
        if (!active) return;
        const apiUrl = new URL(api.defaults.baseURL, window.location.origin);
        socket = io(apiUrl.origin, { withCredentials: true });
        socket.on("connect", () => {
          if (active) setLiveStatus("Real-time connected");
        });
        socket.on("disconnect", () => {
          if (active) setLiveStatus("Reconnecting");
        });
        socket.on("connect_error", () => {
          if (active) setLiveStatus("Using periodic refresh");
        });
        socket.on("message:new", ({ conversationId }) => {
          if (!active) return;
          loadConversations().catch((requestError) => {
            if (active) setError(requestError.response?.data?.message || "Could not refresh conversations.");
          });
          if (conversationId === activeIdRef.current) {
            api.get(`/conversations/${conversationId}/messages`)
              .then(({ data }) => {
                if (active) setMessages(data.messages);
              })
              .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || "Could not refresh messages.");
              });
          }
        });
      })
      .catch(() => {
        if (active) setLiveStatus("Using periodic refresh");
      });

    return () => {
      active = false;
      socket?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!activeId) return undefined;
    let active = true;
    const loadMessages = () => api.get(`/conversations/${activeId}/messages`)
      .then(({ data }) => {
        if (active) {
          setMessages(data.messages);
          loadConversations().catch((requestError) => {
            if (active) setError(requestError.response?.data?.message || "Could not refresh conversations.");
          });
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load messages.");
      });

    loadMessages();
    const interval = window.setInterval(loadMessages, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [activeId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!body.trim() || !activeId) return;
    setError("");
    try {
      await api.post(`/conversations/${activeId}/messages`, { body });
      setBody("");
      const { data } = await api.get(`/conversations/${activeId}/messages`);
      setMessages(data.messages);
      await loadConversations();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not send this message.");
    }
  }

  const activeConversation = conversations.find((conversation) => conversation._id === activeId);

  return (
    <>
      <PageHeader eyebrow="Keep in touch" title="Messages" description="Coordinate your skill exchanges and learning sessions with real-time updates." />
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="grid min-h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-white md:min-h-[560px] md:grid-cols-[300px_1fr]">
        <aside className="border-b border-slate-200 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
            <h2 className="font-semibold">Conversations</h2>
            <span className="text-xs text-slate-500">{liveStatus}</span>
          </div>
          <div className="max-h-56 overflow-y-auto overscroll-contain md:max-h-[500px]">
            {conversations.map((conversation) => {
              const displayPerson = conversation.members.find((member) => String(member._id) !== currentUserId) || conversation.members[0];
              return (
                <button key={conversation._id} type="button" onClick={() => { setSelectedId(conversation._id); setSearchParams({}, { replace: true }); }} className={`flex w-full items-center gap-3 border-b border-slate-100 p-4 text-left hover:bg-slate-50 ${activeId === conversation._id ? "bg-indigo-50/70" : ""}`}>
                  <UserAvatar user={displayPerson} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{displayPerson?.name || "Conversation"}</span>
                    <span className="block truncate text-xs text-slate-500">{conversation.lastMessage || "Start a conversation"}</span>
                  </span>
                  {conversation.unreadCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-indigo-600 px-1 text-xs text-white">{conversation.unreadCount}</span>}
                </button>
              );
            })}
            {conversations.length === 0 && <p className="p-5 text-sm text-slate-500">Start a conversation from a member’s profile.</p>}
          </div>
        </aside>
        <div className="flex min-h-[360px] min-w-0 flex-col md:min-h-[480px]">
          {activeConversation ? (
            <>
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <UserAvatar user={activeConversation.members.find((member) => String(member._id) !== currentUserId)} size="sm" />
                <h2 className="font-semibold">{activeConversation.members.find((member) => String(member._id) !== currentUserId)?.name}</h2>
              </div>
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4">
                {messages.map((message) => (
                  <article key={message._id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${String(message.sender?._id) === currentUserId ? "ml-auto bg-indigo-600 text-white" : "bg-white text-slate-800 shadow-sm"}`}>
                    <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
                    <time className={`mt-1 block text-right text-[11px] ${String(message.sender?._id) === currentUserId ? "text-indigo-100" : "text-slate-400"}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                  </article>
                ))}
                {messages.length === 0 && <p className="py-12 text-center text-sm text-slate-400">Send the first message to get started.</p>}
              </div>
              <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-100 p-3">
                <input value={body} onChange={(event) => setBody(event.target.value)} maxLength={4000} placeholder="Write a message..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500" />
                <button type="submit" disabled={!body.trim()} aria-label="Send message" className="grid w-12 place-items-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"><Send size={18} /></button>
              </form>
            </>
          ) : <p className="m-auto p-6 text-center text-sm text-slate-500">Choose a conversation to view messages.</p>}
        </div>
      </section>
    </>
  );
}

export default Chat;
